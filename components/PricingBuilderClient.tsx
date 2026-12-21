"use client";

import { useMemo, useState } from "react";
import { Check, CheckCircle2, Layers, Sparkles } from "lucide-react";
import type { BundleOffer, Course, SubscriptionPlan } from "@/lib/types";
import { calculateOrderQuote, getBundleDiscountPercent } from "@/lib/pricing";
import { formatMoney } from "@/lib/utils";
import { useCurrency } from "./CurrencyProvider";
import { CheckoutButton } from "./CheckoutButton";

export function PricingBuilderClient({
  courses,
  bundles,
  plans,
}: {
  courses: Course[];
  bundles: BundleOffer[];
  plans: SubscriptionPlan[];
}) {
  const { currency } = useCurrency();
  const [selectedIds, setSelectedIds] = useState<string[]>(
    courses.slice(0, 3).map((c) => c.id)
  );

  function toggleCourse(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  }

  const customQuote = useMemo(() => {
    const selected = courses.filter((c) => selectedIds.includes(c.id));
    return calculateOrderQuote({
      purchaseType: "bundle",
      currency,
      coursePricesMinor: selected.map((c) =>
        currency === "USD" ? c.price_usd : c.price_inr
      ),
    });
  }, [courses, selectedIds, currency]);

  const validBundle = selectedIds.length >= 3 && selectedIds.length <= 5;
  const discountPct = getBundleDiscountPercent(selectedIds.length);

  return (
    <div className="space-y-16">
      {/* All-Access Pass */}
      <section>
        <div className="mb-6 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          All-Access Pass (Monthly &amp; Yearly)
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {plans.map((plan) => {
            const priceMinor = currency === "USD" ? plan.price_usd : plan.price_inr;
            const quote = calculateOrderQuote({
              purchaseType:
                plan.code === "yearly" ? "subscription_yearly" : "subscription_monthly",
              currency,
              coursePricesMinor: [priceMinor],
            });
            const isYearly = plan.code === "yearly";
            return (
              <div
                key={plan.id}
                className="academic-card flex flex-col rounded-2xl border-2 border-[#1B4332] p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
                      {plan.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#5A625C]">
                      Includes {plan.ai_daily_limit} daily Gemini AI Tutor questions
                    </p>
                  </div>
                  {isYearly && (
                    <span className="rounded-full bg-[#1B4332] px-3 py-0.5 text-[11px] font-semibold text-[#FAF8F3]">
                      Best Value
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-semibold text-[#1B4332]">
                    {formatMoney(priceMinor, currency)}
                  </span>
                  <span className="text-sm text-[#5A625C]">/ {plan.interval}</span>
                </div>
                <div className="mt-1 text-xs text-[#5A625C]">
                  {currency === "INR"
                    ? `Total with 18% GST: ${formatMoney(quote.totalMinor, "INR", { decimals: true })} (GST Invoice included)`
                    : "International zero-rated export pricing"}
                </div>

                <ul className="mt-6 space-y-2.5 text-sm text-[#4E5650]">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7 pt-2">
                  <CheckoutButton
                    purchaseType={
                      isYearly ? "subscription_yearly" : "subscription_monthly"
                    }
                    label={`Subscribe (${formatMoney(quote.totalMinor, currency)})`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive 3–5 Course Bundle Builder */}
      <section id="bundle-builder" className="scroll-mt-24">
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#1B4332] uppercase">
            <Layers className="h-3.5 w-3.5" />
            Custom Bundle Builder (3–5 Courses)
          </div>
          <h2 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            Build your own track &amp; save up to 30%
          </h2>
          <p className="mt-1 text-sm text-[#4E5650]">
            Select 3 courses (20% off), 4 courses (25% off), or 5 courses (30% off).
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {courses.map((course) => {
              const checked = selectedIds.includes(course.id);
              const disabled = !checked && selectedIds.length >= 5;
              const price = currency === "USD" ? course.price_usd : course.price_inr;
              return (
                <button
                  key={course.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleCourse(course.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition ${
                    checked
                      ? "border-[#1B4332] bg-[#E7EFEA]/65"
                      : "border-[#E4DDD0] bg-[#FFFFFF] hover:border-[#C8BEAC]"
                  } ${disabled ? "opacity-50" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? "border-[#1B4332] bg-[#1B4332] text-white"
                          : "border-[#C8BEAC] bg-white"
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#1C211E]">{course.title}</div>
                      <div className="text-xs text-[#4E5650]">
                        {course.category} · {course.estimated_hours}h · {course.level}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-code shrink-0 text-sm font-semibold text-[#1B4332]">
                    {formatMoney(price, currency)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <div className="academic-card sticky top-24 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold text-[#1C211E]">
                  Your Bundle Summary
                </h3>
                <span className="rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-xs font-semibold text-[#82561F]">
                  {selectedIds.length} / 5 picked
                </span>
              </div>

              <div className="mt-5 space-y-2.5 border-y border-[#E4DDD0] py-4 text-sm">
                <div className="flex justify-between text-[#4E5650]">
                  <span>Course subtotal</span>
                  <span>{formatMoney(customQuote.subtotalMinor, currency, { decimals: true })}</span>
                </div>
                <div className="flex justify-between text-[#1B4332] font-medium">
                  <span>Bundle discount ({discountPct}%)</span>
                  <span>−{formatMoney(customQuote.discountMinor, currency, { decimals: true })}</span>
                </div>
                <div className="flex justify-between text-[#4E5650]">
                  <span>
                    GST ({currency === "INR" ? "18% SAC 999293" : "0% export"})
                  </span>
                  <span>{formatMoney(customQuote.gstMinor, currency, { decimals: true })}</span>
                </div>
                <div className="flex justify-between border-t border-[#E4DDD0] pt-2.5 text-base font-bold text-[#1C211E]">
                  <span>Total Payable</span>
                  <span className="text-[#1B4332]">
                    {formatMoney(customQuote.totalMinor, currency, { decimals: true })}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                {validBundle ? (
                  <CheckoutButton
                    purchaseType="bundle"
                    courseIds={selectedIds}
                    label={`Buy ${selectedIds.length}-Course Bundle`}
                  />
                ) : (
                  <p className="rounded-lg border border-[#E4DDD0] bg-[#FAF8F3] px-3 py-2.5 text-center text-xs text-[#4E5650]">
                    Select between <strong>3 and 5 courses</strong> to unlock bundle pricing.
                  </p>
                )}
              </div>
              <p className="mt-3 text-[11px] text-[#5A625C]">
                Paid securely via Razorpay (UPI, cards, netbanking). Server recomputes totals authoritatively before opening checkout.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pre-curated Bundles */}
      {bundles.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
            Faculty-curated tracks
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {bundles.map((bundle) => {
              const priceMinor = currency === "USD" ? bundle.price_usd : bundle.price_inr;
              return (
                <div key={bundle.id} className="academic-card rounded-2xl p-6">
                  <span className="rounded-full bg-[#E7EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                    Save {bundle.discount_percent}%
                  </span>
                  <h3 className="font-display mt-3 text-xl font-semibold text-[#1C211E]">
                    {bundle.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#4E5650]">{bundle.description}</p>
                  <div className="mt-4 flex items-center justify-between gap-4">
                    <span className="font-display text-2xl font-semibold text-[#1B4332]">
                      {formatMoney(priceMinor, currency)}
                    </span>
                    <div className="w-48">
                      <CheckoutButton
                        purchaseType="bundle"
                        bundleId={bundle.id}
                        courseIds={bundle.course_ids}
                        label="Enrol Track"
                        className="btn-forest w-full py-2.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
