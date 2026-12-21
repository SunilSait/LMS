import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpaySubscriptionSignature,
} from "@/lib/integrations/razorpay";
import { inngest } from "@/lib/inngest/client";
import { logError, logInfo } from "@/lib/logger";

const VerifySchema = z.object({
  orderId: z.string().uuid(),
  razorpay_payment_id: z.string().min(5),
  razorpay_order_id: z.string().optional(),
  razorpay_subscription_id: z.string().optional(),
  razorpay_signature: z.string().min(10),
});

export async function POST(request: Request) {
  try {
    const { user, profile } = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    const admin = await createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database service unavailable." }, { status: 503 });
    }

    const parsed = VerifySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification payload." }, { status: 400 });
    }
    const payload = parsed.data;

    const { data: order } = await admin
      .from("orders")
      .select("*")
      .eq("id", payload.orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.status === "paid") {
      return NextResponse.json({
        verified: true,
        alreadyProcessed: true,
        invoiceNumber: order.invoice_number,
        orderId: order.id,
      });
    }

    let valid = false;
    if (payload.razorpay_subscription_id) {
      valid = await verifyRazorpaySubscriptionSignature({
        subscriptionId: payload.razorpay_subscription_id,
        paymentId: payload.razorpay_payment_id,
        signature: payload.razorpay_signature,
      });
    } else if (payload.razorpay_order_id && payload.razorpay_order_id === order.razorpay_order_id) {
      valid = await verifyRazorpayPaymentSignature({
        orderId: payload.razorpay_order_id,
        paymentId: payload.razorpay_payment_id,
        signature: payload.razorpay_signature,
      });
    }

    if (!valid) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const { data: invoiceNum } = await admin.rpc("next_gst_invoice_number");
    const invoiceNumber = typeof invoiceNum === "string" ? invoiceNum : `MAG-${Date.now()}`;
    const paidAt = new Date().toISOString();

    await admin
      .from("orders")
      .update({
        status: "paid",
        razorpay_payment_id: payload.razorpay_payment_id,
        invoice_number: invoiceNumber,
        paid_at: paidAt,
      })
      .eq("id", order.id);

    // Grant access entitlements
    if (
      order.purchase_type === "subscription_monthly" ||
      order.purchase_type === "subscription_yearly"
    ) {
      const planCode = order.purchase_type === "subscription_monthly" ? "monthly" : "yearly";
      const days = planCode === "monthly" ? 31 : 366;
      const periodEnd = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      await admin.from("subscriptions").upsert(
        {
          user_id: user.id,
          plan_code: planCode,
          razorpay_subscription_id: order.razorpay_subscription_id || `order_${order.id}`,
          status: "active",
          current_period_start: paidAt,
          current_period_end: periodEnd,
        },
        { onConflict: "razorpay_subscription_id" }
      );
    } else {
      const courseIds = (order.course_ids ?? []) as string[];
      if (courseIds.length > 0) {
        const rows = courseIds.map((courseId) => ({
          user_id: user.id,
          course_id: courseId,
          order_id: order.id,
          source: order.purchase_type === "bundle" ? "bundle" : "purchase",
        }));
        await admin.from("enrollments").upsert(rows, { onConflict: "user_id,course_id" });
      }
    }

    // Trigger durable GST invoice email via Inngest (best-effort if Inngest configured)
    try {
      await inngest.send({
        name: "magtan/order.paid",
        data: {
          orderId: order.id,
          email: user.email || "",
          studentName: profile?.full_name || user.email || "Learner",
          invoiceNumber,
          itemLabel:
            (order.metadata as { item_label?: string } | null)?.item_label ||
            "MAGTAN Course Enrolment",
          currency: order.currency,
          subtotalMinor: order.subtotal_minor,
          gstMinor: order.gst_minor,
          totalMinor: order.total_minor,
        },
      });
    } catch (inngestErr) {
      logError("razorpay.inngest_dispatch_failed", inngestErr, { orderId: order.id });
    }

    logInfo("razorpay.payment_verified", { orderId: order.id, invoiceNumber });
    return NextResponse.json({
      verified: true,
      orderId: order.id,
      invoiceNumber,
    });
  } catch (err) {
    logError("razorpay.verify_failed", err);
    return NextResponse.json(
      { error: "Unable to verify payment right now." },
      { status: 500 }
    );
  }
}
