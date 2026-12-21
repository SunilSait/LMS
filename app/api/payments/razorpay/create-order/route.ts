import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  createRazorpayOrder,
  createRazorpaySubscription,
  getRazorpayConfig,
} from "@/lib/integrations/razorpay";
import { calculateOrderQuote } from "@/lib/pricing";
import { logError, logInfo } from "@/lib/logger";

const BodySchema = z.object({
  purchaseType: z.enum([
    "single_course",
    "bundle",
    "subscription_monthly",
    "subscription_yearly",
  ]),
  currency: z.enum(["INR", "USD"]).default("INR"),
  courseIds: z.array(z.string().uuid()).optional(),
  bundleId: z.string().uuid().optional(),
  billingName: z.string().max(120).optional(),
  billingState: z.string().max(80).optional(),
  billingGstin: z.string().max(20).optional(),
});

export async function POST(request: Request) {
  try {
    const { user, profile } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in before checking out." },
        { status: 401 }
      );
    }

    const rzpCfg = await getRazorpayConfig();
    if (!rzpCfg) {
      return NextResponse.json(
        {
          error: "Razorpay keys are not configured yet. Add them in .env.local or Cloudflare secrets.",
          missingEnv: ["NEXT_PUBLIC_RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"],
        },
        { status: 503 }
      );
    }

    const admin = await createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        {
          error: "Supabase service role key is not configured.",
          missingEnv: ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
        },
        { status: 503 }
      );
    }

    const parsed = BodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const input = parsed.data;

    // Handle recurring All-Access Pass if Razorpay plan IDs are provided
    if (
      input.purchaseType === "subscription_monthly" ||
      input.purchaseType === "subscription_yearly"
    ) {
      const planCode = input.purchaseType === "subscription_monthly" ? "monthly" : "yearly";
      const { data: plan, error: planErr } = await admin
        .from("subscription_plans")
        .select("*")
        .eq("code", planCode)
        .single();
      if (planErr || !plan) {
        return NextResponse.json({ error: "Subscription plan not found." }, { status: 404 });
      }

      const priceMinor = input.currency === "USD" ? plan.price_usd : plan.price_inr;
      const quote = calculateOrderQuote({
        purchaseType: input.purchaseType,
        currency: input.currency,
        coursePricesMinor: [priceMinor],
      });

      const rzpPlanId =
        plan.razorpay_plan_id ||
        (planCode === "monthly" ? rzpCfg.planMonthlyId : rzpCfg.planYearlyId);

      const { data: orderRow, error: orderErr } = await admin
        .from("orders")
        .insert({
          user_id: user.id,
          purchase_type: input.purchaseType,
          course_ids: [],
          currency: input.currency,
          subtotal_minor: quote.taxableMinor,
          gst_minor: quote.gstMinor,
          total_minor: quote.totalMinor,
          gst_rate_percent: quote.gstRatePercent,
          status: "pending",
          billing_name: input.billingName || profile?.full_name || user.email,
          billing_state: input.billingState || profile?.billing_state || null,
          billing_gstin: input.billingGstin || profile?.gst_number || null,
          metadata: { plan_code: planCode, item_label: plan.name },
        })
        .select("*")
        .single();

      if (orderErr || !orderRow) {
        throw orderErr || new Error("Failed to persist pending order.");
      }

      // If Razorpay Plan ID is set and INR, create recurring subscription; else single term order
      if (rzpPlanId && input.currency === "INR") {
        const sub = await createRazorpaySubscription({
          planId: rzpPlanId,
          totalCount: planCode === "monthly" ? 12 : 3,
          notes: { order_id: orderRow.id, user_id: user.id, plan_code: planCode },
        });
        await admin
          .from("orders")
          .update({ razorpay_subscription_id: sub.id })
          .eq("id", orderRow.id);

        return NextResponse.json({
          orderId: orderRow.id,
          razorpayKeyId: rzpCfg.keyId,
          razorpaySubscriptionId: sub.id,
          amountMinor: quote.totalMinor,
          currency: quote.currency,
          quote,
          itemLabel: plan.name,
        });
      }

      const rzpOrder = await createRazorpayOrder({
        amountMinor: quote.totalMinor,
        currency: input.currency,
        receipt: orderRow.id,
        notes: { order_id: orderRow.id, user_id: user.id, purchase_type: input.purchaseType },
      });

      await admin
        .from("orders")
        .update({ razorpay_order_id: rzpOrder.id })
        .eq("id", orderRow.id);

      return NextResponse.json({
        orderId: orderRow.id,
        razorpayKeyId: rzpCfg.keyId,
        razorpayOrderId: rzpOrder.id,
        amountMinor: quote.totalMinor,
        currency: quote.currency,
        quote,
        itemLabel: plan.name,
      });
    }

    // Single course or 3-5 course bundle
    let targetCourseIds = input.courseIds ?? [];
    let bundleDiscountOverride: number | undefined;
    let itemLabel = "MAGTAN Course Enrolment";

    if (input.purchaseType === "bundle" && input.bundleId) {
      const { data: bundle } = await admin
        .from("bundles")
        .select("*")
        .eq("id", input.bundleId)
        .single();
      if (!bundle) {
        return NextResponse.json({ error: "Bundle not found." }, { status: 404 });
      }
      targetCourseIds = bundle.course_ids as string[];
      bundleDiscountOverride = bundle.discount_percent as number;
      itemLabel = bundle.title as string;
    }

    if (input.purchaseType === "single_course" && targetCourseIds.length !== 1) {
      return NextResponse.json(
        { error: "Single course checkout requires exactly one courseId." },
        { status: 400 }
      );
    }
    if (
      input.purchaseType === "bundle" &&
      (targetCourseIds.length < 3 || targetCourseIds.length > 5)
    ) {
      return NextResponse.json(
        { error: "Custom bundles must contain between 3 and 5 courses." },
        { status: 400 }
      );
    }

    const { data: courses, error: cErr } = await admin
      .from("courses")
      .select("id, title, price_inr, price_usd, status")
      .in("id", targetCourseIds)
      .eq("status", "published");

    if (cErr || !courses || courses.length !== targetCourseIds.length) {
      return NextResponse.json(
        { error: "One or more selected courses are unavailable." },
        { status: 404 }
      );
    }

    if (input.purchaseType === "single_course") {
      itemLabel = courses[0].title as string;
    } else if (!input.bundleId) {
      itemLabel = `Custom Bundle (${courses.length} courses)`;
    }

    const coursePricesMinor = courses.map((c) =>
      input.currency === "USD" ? (c.price_usd as number) : (c.price_inr as number)
    );
    const quote = calculateOrderQuote({
      purchaseType: input.purchaseType,
      currency: input.currency,
      coursePricesMinor,
      overrideDiscountPercent: bundleDiscountOverride,
    });

    const { data: orderRow, error: orderErr } = await admin
      .from("orders")
      .insert({
        user_id: user.id,
        purchase_type: input.purchaseType,
        course_ids: targetCourseIds,
        bundle_id: input.bundleId ?? null,
        currency: input.currency,
        subtotal_minor: quote.taxableMinor,
        gst_minor: quote.gstMinor,
        total_minor: quote.totalMinor,
        gst_rate_percent: quote.gstRatePercent,
        status: "pending",
        billing_name: input.billingName || profile?.full_name || user.email,
        billing_state: input.billingState || profile?.billing_state || null,
        billing_gstin: input.billingGstin || profile?.gst_number || null,
        metadata: { item_label: itemLabel, discount_percent: quote.discountPercent },
      })
      .select("*")
      .single();

    if (orderErr || !orderRow) {
      throw orderErr || new Error("Failed to save pending order.");
    }

    const rzpOrder = await createRazorpayOrder({
      amountMinor: quote.totalMinor,
      currency: input.currency,
      receipt: orderRow.id,
      notes: {
        order_id: orderRow.id,
        user_id: user.id,
        purchase_type: input.purchaseType,
      },
    });

    await admin
      .from("orders")
      .update({ razorpay_order_id: rzpOrder.id })
      .eq("id", orderRow.id);

    logInfo("razorpay.order_created", {
      orderId: orderRow.id,
      razorpayOrderId: rzpOrder.id,
      purchaseType: input.purchaseType,
      totalMinor: quote.totalMinor,
      currency: input.currency,
    });

    return NextResponse.json({
      orderId: orderRow.id,
      razorpayKeyId: rzpCfg.keyId,
      razorpayOrderId: rzpOrder.id,
      amountMinor: quote.totalMinor,
      currency: quote.currency,
      quote,
      itemLabel,
    });
  } catch (err) {
    logError("razorpay.create_order_failed", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout creation failed." },
      { status: 500 }
    );
  }
}
