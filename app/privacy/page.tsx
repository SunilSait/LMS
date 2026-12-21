export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="academic-card rounded-3xl p-8 sm:p-10 space-y-6 text-sm leading-relaxed text-[#4E5650]">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Legal &amp; DPDP Act 2023
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            Privacy Policy
          </h1>
          <p className="mt-1 text-xs text-[#5A625C]">Last updated: December 2026</p>
        </div>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">1. Data Fiduciary &amp; Scope</h2>
          <p>MAGTAN Academy Pvt. Ltd. acts as the Data Fiduciary under India&rsquo;s Digital Personal Data Protection (DPDP) Act, 2023. We collect only the personal data strictly necessary to deliver courses, issue GST invoices, host live Zoom cohorts, and verify certificates.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">2. Data Processors</h2>
          <p>We process data through Supabase (database &amp; authentication), Cloudflare Workers &amp; R2 (hosting, certificates &amp; project uploads), Razorpay (payments — card/UPI details never touch our servers), Bunny Stream (signed lesson video playback), Zoom Pro (live classes), Google Gemini API (AI Tutor with <code>store: false</code>), Resend (transactional emails), and Inngest (reminders).</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">3. Your Rights &amp; Grievance Redressal</h2>
          <p>You may request access, correction, consent withdrawal, or erasure of your personal data at any time by writing to our Data Protection Officer at <strong>privacy@magtan.in</strong>. GST invoice records are retained as mandated by Indian tax law.</p>
        </section>
      </div>
    </article>
  );
}
