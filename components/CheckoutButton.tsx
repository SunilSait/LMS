"use client";

import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { useCurrency } from "./CurrencyProvider";
import type { PurchaseType } from "@/lib/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open(): void;
      on(event: string, cb: (res: { error?: { description?: string } }) => void): void;
    };
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutButton({
  purchaseType,
  courseIds,
  bundleId,
  label,
  className = "btn-forest w-full py-3 text-sm",
}: {
  purchaseType: PurchaseType;
  courseIds?: string[];
  bundleId?: string;
  label: string;
  className?: string;
}) {
  const { currency } = useCurrency();
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "ok"; text: string } | null>(
    null
  );

  async function handleCheckout() {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purchaseType,
          currency,
          courseIds,
          bundleId,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        orderId?: string;
        razorpayKeyId?: string;
        razorpayOrderId?: string;
        razorpaySubscriptionId?: string;
        amountMinor?: number;
        currency?: string;
        itemLabel?: string;
      };

      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }

      if (!res.ok) {
        setFeedback({ kind: "error", text: data.error || "Unable to start checkout." });
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setFeedback({
          kind: "error",
          text: "Could not load Razorpay Checkout script. Check your network connection.",
        });
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.amountMinor,
        currency: data.currency,
        name: "MAGTAN Academy",
        description: data.itemLabel || "Course Enrolment",
        order_id: data.razorpayOrderId,
        subscription_id: data.razorpaySubscriptionId,
        theme: { color: "#1B4332" },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id?: string;
          razorpay_subscription_id?: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              ...response,
            }),
          });
          const verifyData = (await verifyRes.json()) as {
            verified?: boolean;
            invoiceNumber?: string;
            error?: string;
          };
          if (verifyRes.ok && verifyData.verified) {
            setFeedback({
              kind: "ok",
              text: `Payment confirmed! GST Invoice ${verifyData.invoiceNumber || ""} issued.`,
            });
            window.setTimeout(() => {
              window.location.href = `/dashboard/invoices/${data.orderId}`;
            }, 900);
          } else {
            setFeedback({
              kind: "error",
              text: verifyData.error || "Verification failed — contact support with your payment ID.",
            });
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        setFeedback({
          kind: "error",
          text: resp.error?.description || "Payment was cancelled or failed.",
        });
      });
      rzp.open();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Network error during checkout.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={loading}
        onClick={handleCheckout}
        className={className}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Lock className="h-3.5 w-3.5" />
        )}
        <span>{loading ? "Preparing Razorpay…" : label}</span>
      </button>
      {feedback && (
        <p
          className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
            feedback.kind === "ok"
              ? "border-[#B7D4C3] bg-[#E7EFEA] text-[#1B4332]"
              : "border-[#E6C7C2] bg-[#FBF2F0] text-[#7A271A]"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
