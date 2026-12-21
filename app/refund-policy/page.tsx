export default function RefundPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="academic-card rounded-3xl p-8 sm:p-10 space-y-6 text-sm leading-relaxed text-[#4E5650]">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Billing &amp; GST
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-1 text-xs text-[#5A625C]">Last updated: December 2026</p>
        </div>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">1. Try Module 1 Free</h2>
          <p>Every course unlocks Module 1 free after sign-up so you can evaluate teaching quality, captions, and pacing before paying.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">2. 7-Day Single Course &amp; Bundle Guarantee</h2>
          <p>Full refunds are honored within 7 days of Razorpay payment if fewer than 25% of paid lessons have been watched and no certificate has been issued. Approved refunds are processed back to the original UPI/card source within 5–7 business days with a GST credit note.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">3. All-Access Pass Cancellations</h2>
          <p>Monthly and yearly subscriptions may be cancelled anytime before the next renewal date to stop future billing. Existing paid periods remain active until expiry.</p>
        </section>
      </div>
    </article>
  );
}
