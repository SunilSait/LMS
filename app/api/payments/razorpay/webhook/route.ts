import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/integrations/razorpay";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logError, logInfo } from "@/lib/logger";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id") || crypto.randomUUID();

  const valid = await verifyRazorpayWebhookSignature(rawBody, signature);
  if (!valid) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  try {
    const body = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        subscription?: { entity?: { id?: string; current_end?: number; status?: string } };
        refund?: { entity?: { payment_id?: string } };
      };
    };

    // Idempotency guard
    const { error: dupErr } = await admin.from("webhook_events").insert({
      provider: "razorpay",
      event_id: eventId,
      payload: body,
    });
    if (dupErr && dupErr.code === "23505") {
      return NextResponse.json({ received: true, duplicate: true });
    }

    const eventType = body.event;
    if (eventType === "payment.captured") {
      const rzpOrderId = body.payload?.payment?.entity?.order_id;
      const rzpPaymentId = body.payload?.payment?.entity?.id;
      if (rzpOrderId && rzpPaymentId) {
        const { data: order } = await admin
          .from("orders")
          .select("*")
          .eq("razorpay_order_id", rzpOrderId)
          .maybeSingle();
        if (order && order.status !== "paid") {
          const { data: invoiceNum } = await admin.rpc("next_gst_invoice_number");
          await admin
            .from("orders")
            .update({
              status: "paid",
              razorpay_payment_id: rzpPaymentId,
              invoice_number: typeof invoiceNum === "string" ? invoiceNum : `MAG-${Date.now()}`,
              paid_at: new Date().toISOString(),
            })
            .eq("id", order.id);

          const courseIds = (order.course_ids ?? []) as string[];
          if (courseIds.length > 0) {
            await admin.from("enrollments").upsert(
              courseIds.map((courseId) => ({
                user_id: order.user_id,
                course_id: courseId,
                order_id: order.id,
                source: order.purchase_type === "bundle" ? "bundle" : "purchase",
              })),
              { onConflict: "user_id,course_id" }
            );
          }
        }
      }
    } else if (eventType === "subscription.charged") {
      const sub = body.payload?.subscription?.entity;
      if (sub?.id && sub.current_end) {
        await admin
          .from("subscriptions")
          .update({
            status: "active",
            current_period_end: new Date(sub.current_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("razorpay_subscription_id", sub.id);
      }
    } else if (eventType === "subscription.cancelled" || eventType === "subscription.halted") {
      const sub = body.payload?.subscription?.entity;
      if (sub?.id) {
        await admin
          .from("subscriptions")
          .update({
            status: eventType === "subscription.cancelled" ? "cancelled" : "past_due",
            updated_at: new Date().toISOString(),
          })
          .eq("razorpay_subscription_id", sub.id);
      }
    } else if (eventType === "refund.processed") {
      const paymentId = body.payload?.refund?.entity?.payment_id;
      if (paymentId) {
        await admin
          .from("orders")
          .update({ status: "refunded" })
          .eq("razorpay_payment_id", paymentId);
      }
    }

    logInfo("razorpay.webhook_processed", { eventType, eventId });
    return NextResponse.json({ received: true });
  } catch (err) {
    logError("razorpay.webhook_error", err, { eventId });
    return NextResponse.json({ error: "Webhook handler error." }, { status: 500 });
  }
}
