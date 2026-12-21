import { getConfiguredSecret } from "../env";
import { constantTimeEqual, hmacSha256Hex } from "../utils";
import type { CurrencyCode } from "../types";

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
  planMonthlyId?: string;
  planYearlyId?: string;
}

export async function getRazorpayConfig(): Promise<RazorpayConfig | null> {
  const keyId = await getConfiguredSecret("NEXT_PUBLIC_RAZORPAY_KEY_ID");
  const keySecret = await getConfiguredSecret("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return null;
  const webhookSecret = await getConfiguredSecret("RAZORPAY_WEBHOOK_SECRET");
  const planMonthlyId = await getConfiguredSecret("RAZORPAY_PLAN_MONTHLY_ID");
  const planYearlyId = await getConfiguredSecret("RAZORPAY_PLAN_YEARLY_ID");
  return { keyId, keySecret, webhookSecret, planMonthlyId, planYearlyId };
}

function basicAuthHeader(keyId: string, keySecret: string): string {
  const token = btoa(`${keyId}:${keySecret}`);
  return `Basic ${token}`;
}

export interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export async function createRazorpayOrder(params: {
  amountMinor: number;
  currency: CurrencyCode;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  const cfg = await getRazorpayConfig();
  if (!cfg) {
    throw new Error("Razorpay is not configured (missing NEXT_PUBLIC_RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).");
  }
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: basicAuthHeader(cfg.keyId, cfg.keySecret),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountMinor,
      currency: params.currency,
      receipt: params.receipt.slice(0, 40),
      notes: params.notes,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as RazorpayOrderResponse;
}

export async function createRazorpaySubscription(params: {
  planId: string;
  totalCount: number;
  notes: Record<string, string>;
}): Promise<{ id: string; status: string; short_url?: string }> {
  const cfg = await getRazorpayConfig();
  if (!cfg) {
    throw new Error("Razorpay is not configured.");
  }
  const res = await fetch("https://api.razorpay.com/v1/subscriptions", {
    method: "POST",
    headers: {
      Authorization: basicAuthHeader(cfg.keyId, cfg.keySecret),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      plan_id: params.planId,
      total_count: params.totalCount,
      customer_notify: 1,
      notes: params.notes,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay subscription creation failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as { id: string; status: string; short_url?: string };
}

export async function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<boolean> {
  const cfg = await getRazorpayConfig();
  if (!cfg) return false;
  const expected = await hmacSha256Hex(
    cfg.keySecret,
    `${params.orderId}|${params.paymentId}`
  );
  return constantTimeEqual(expected, params.signature);
}

export async function verifyRazorpaySubscriptionSignature(params: {
  subscriptionId: string;
  paymentId: string;
  signature: string;
}): Promise<boolean> {
  const cfg = await getRazorpayConfig();
  if (!cfg) return false;
  const expected = await hmacSha256Hex(
    cfg.keySecret,
    `${params.paymentId}|${params.subscriptionId}`
  );
  return constantTimeEqual(expected, params.signature);
}

export async function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): Promise<boolean> {
  if (!signatureHeader) return false;
  const secret = await getConfiguredSecret("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) return false;
  const expected = await hmacSha256Hex(secret, rawBody);
  return constantTimeEqual(expected, signatureHeader);
}
