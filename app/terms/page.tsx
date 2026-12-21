export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="academic-card rounded-3xl p-8 sm:p-10 space-y-6 text-sm leading-relaxed text-[#4E5650]">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Terms of Use
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            Terms of Service
          </h1>
          <p className="mt-1 text-xs text-[#5A625C]">Last updated: December 2026</p>
        </div>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">1. Single-Publisher Content License</h2>
          <p>All video lessons, captions, notes, quizzes, and live replays are copyrighted by MAGTAN Academy. Access is granted to one individual learner per account. Private signed video links expire automatically and must not be redistributed or screen-recorded for resale.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">2. Fair Use &amp; AI Tutor Limits</h2>
          <p>To keep AI tuition affordable and responsive, daily question caps apply (25/day free &amp; single-course, 100/day All-Access Pass). Attempting to bypass quiz hint-only guardrails or sharing account credentials may result in suspension.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-[#1C211E]">3. Certificates &amp; Revocation</h2>
          <p>QR-verified certificates reflect genuine completion of required quizzes and graded projects. MAGTAN reserves the right to revoke certificates issued through plagiarism or fraudulent payment disputes.</p>
        </section>
      </div>
    </article>
  );
}
