import Link from "next/link";
import {
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  MessageSquareText,
  PlayCircle,
  Receipt,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getSessionUser } from "@/lib/supabase/server";
import { getForumThreads, getLiveClasses, getPublishedCourses } from "@/lib/data";
import {
  buildLinkedInCertificationUrl,
  formatDate,
  formatDateTime,
  formatMoney,
  formatTimestamp,
  getSiteUrl,
} from "@/lib/utils";
import type {
  CertificateRecord,
  LessonProgress,
  OrderRecord,
  ProjectSubmission,
  QuizAttempt,
} from "@/lib/types";

interface QuizAttemptRow extends QuizAttempt {
  quizzes?: { title?: string; course_id?: string; pass_score_percent?: number } | null;
}

interface SubmissionRow extends ProjectSubmission {
  projects?: { title?: string; pass_score_points?: number } | null;
  courses?: { slug?: string; title?: string } | null;
}

export default async function DashboardPage() {
  const [{ supabase, user, profile }, { courses }, { sessions }, { threads }] =
    await Promise.all([
      getSessionUser(),
      getPublishedCourses(),
      getLiveClasses(),
      getForumThreads(),
    ]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="academic-card rounded-3xl p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#1B4332]" />
          <h1 className="font-display mt-4 text-3xl font-semibold text-[#1C211E]">
            Your Student Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#4E5650]">
            Sign in to resume your video lessons, track quiz scores, submit capstones, view GST invoices, download QR certificates, and monitor your daily AI Tutor quota.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className="btn-forest px-5 py-2.5 text-sm">
              Sign In
            </Link>
            <Link href="/signup" className="btn-outline px-5 py-2.5 text-sm">
              Try Module 1 Free
            </Link>
          </div>
        </div>
      </div>
    );
  }

  let enrolledIds: string[] = [];
  let orders: OrderRecord[] = [];
  let certificates: CertificateRecord[] = [];
  let progressRows: LessonProgress[] = [];
  let quizAttempts: QuizAttemptRow[] = [];
  let submissions: SubmissionRow[] = [];
  let aiUsedToday = 0;
  let activePlan: string | null = null;

  if (supabase) {
    const today = new Date().toISOString().slice(0, 10);
    const [enrRes, ordRes, certRes, aiRes, subRes, progRes, quizRes, projRes] =
      await Promise.all([
        supabase.from("enrollments").select("course_id").eq("user_id", user.id),
        supabase
          .from("orders")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase.from("certificates").select("*").eq("user_id", user.id),
        supabase
          .from("ai_usage_daily")
          .select("question_count")
          .eq("user_id", user.id)
          .eq("usage_date", today)
          .maybeSingle(),
        supabase
          .from("subscriptions")
          .select("plan_code")
          .eq("user_id", user.id)
          .eq("status", "active")
          .gt("current_period_end", new Date().toISOString())
          .maybeSingle(),
        supabase
          .from("lesson_progress")
          .select("*")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(30),
        supabase
          .from("quiz_attempts")
          .select("*, quizzes(title, course_id, pass_score_percent)")
          .eq("user_id", user.id)
          .order("submitted_at", { ascending: false })
          .limit(8),
        supabase
          .from("project_submissions")
          .select("*, projects(title, pass_score_points), courses(slug, title)")
          .eq("user_id", user.id)
          .order("submitted_at", { ascending: false })
          .limit(8),
      ]);

    enrolledIds = (enrRes.data ?? []).map((e) => e.course_id as string);
    orders = (ordRes.data ?? []) as OrderRecord[];
    certificates = (certRes.data ?? []) as CertificateRecord[];
    aiUsedToday = (aiRes.data?.question_count as number) ?? 0;
    activePlan = (subRes.data?.plan_code as string) ?? null;
    progressRows = (progRes.data ?? []) as LessonProgress[];
    quizAttempts = (quizRes.data ?? []) as QuizAttemptRow[];
    submissions = (projRes.data ?? []) as SubmissionRow[];
  }

  const dailyLimit =
    profile?.ai_daily_limit_override || (activePlan ? 100 : 25);
  const myCourses = activePlan
    ? courses
    : courses.filter((c) => enrolledIds.includes(c.id));
  const lessonsCompleted = progressRows.filter((p) => p.completed).length;
  const lastProgressByCourse = new Map<string, LessonProgress>();
  for (const p of progressRows) {
    if (!lastProgressByCourse.has(p.course_id)) {
      lastProgressByCourse.set(p.course_id, p);
    }
  }

  const upcomingSessions = sessions.filter((s) => s.status !== "replay_ready");
  const myThreads = threads.filter((t) => t.author_id === user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Student Portal ·{" "}
            {activePlan
              ? `All-Access Pass (${activePlan})`
              : myCourses.length > 0
                ? "Paid Learner"
                : "Free Module 1 Preview"}
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C211E]">
            Welcome back, {profile?.full_name || user.email}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/courses" className="btn-outline px-4 py-2 text-xs">
            Browse Courses
          </Link>
          {(profile?.role === "teacher" || profile?.role === "admin") && (
            <Link href="/teacher" className="btn-outline px-4 py-2 text-xs">
              Faculty Workbench
            </Link>
          )}
          {profile?.role === "admin" && (
            <Link href="/admin" className="btn-forest px-4 py-2 text-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Console
            </Link>
          )}
        </div>
      </div>

      {/* 4-Card KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <BookOpen className="h-4 w-4 text-[#1B4332]" />
            Enrolled Courses
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {myCourses.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            Free Module 1 open on all {courses.length} courses
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <CheckCircle2 className="h-4 w-4 text-[#1B4332]" />
            Lessons Completed
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {lessonsCompleted}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            {progressRows.length} lessons tracked with resume
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Bot className="h-4 w-4 text-[#1B4332]" />
            Daily AI Tutor Quota
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {aiUsedToday} / {dailyLimit}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E4DDD0]">
            <div
              className="h-full rounded-full bg-[#1B4332]"
              style={{ width: `${Math.min(100, (aiUsedToday / dailyLimit) * 100)}%` }}
            />
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Award className="h-4 w-4 text-[#82561F]" />
            Certificates Issued
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {certificates.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">QR-verified PDF + LinkedIn</div>
        </div>
      </div>

      {/* Continue Learning + Plan Summary */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
              Continue learning
            </h2>
            <Link href="/courses" className="text-xs font-semibold text-[#1B4332] hover:underline">
              All {courses.length} courses &rarr;
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(myCourses.length > 0 ? myCourses : courses.slice(0, 4)).map((c) => {
              const lastProg = lastProgressByCourse.get(c.id);
              const pct =
                lastProg && lastProg.duration_seconds > 0
                  ? Math.min(
                      100,
                      Math.round((lastProg.position_seconds / lastProg.duration_seconds) * 100)
                    )
                  : 0;
              return (
                <Link
                  key={c.id}
                  href={
                    lastProg ? `/learn/${c.slug}/${lastProg.lesson_id}` : `/learn/${c.slug}`
                  }
                  className="academic-card academic-card-hover flex flex-col rounded-2xl p-5"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#82561F]">
                      {myCourses.includes(c) ? "Enrolled" : "Module 1 Free Preview"}
                    </span>
                    {lastProg && (
                      <span className="font-mono-code text-[#5A625C]">
                        Resume {formatTimestamp(lastProg.position_seconds)}
                      </span>
                    )}
                  </div>
                  <div className="font-display mt-1.5 text-lg font-semibold text-[#1C211E]">
                    {c.title}
                  </div>
                  <p className="mt-1 text-xs text-[#4E5650] line-clamp-2">{c.subtitle}</p>
                  <div className="mt-4 pt-2 border-t border-[#E4DDD0]">
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#E4DDD0]">
                      <div
                        className="h-full rounded-full bg-[#1B4332]"
                        style={{ width: `${lastProg?.completed ? 100 : pct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#1B4332]">
                      <span className="inline-flex items-center gap-1">
                        <PlayCircle className="h-3.5 w-3.5" />
                        {lastProg ? "Resume Lesson" : "Start Module 1"}
                      </span>
                      <span className="font-mono-code">{lastProg?.completed ? "100%" : `${pct}%`}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <aside className="academic-card flex flex-col rounded-2xl p-6 lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#82561F] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Membership &amp; AI Allowance
          </div>
          <div>
            <div className="font-display text-2xl font-semibold text-[#1B4332]">
              {activePlan ? `All-Access (${activePlan})` : myCourses.length > 0 ? "Single / Bundle" : "Free Preview Tier"}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#4E5650]">
              {activePlan
                ? "Unlimited access to all published courses, live Zoom batches, and 100 daily Gemini AI Tutor questions."
                : "Upgrade to a 3–5 course bundle (save 20–30%) or the All-Access Pass for 100 daily AI questions and live labs."}
            </p>
          </div>
          <ul className="space-y-2 border-y border-[#E4DDD0] py-3 text-xs text-[#4E5650]">
            <li>• AI Daily Limit: <strong className="text-[#1C211E]">{dailyLimit} questions / day</strong></li>
            <li>• Quiz mode: <strong className="text-[#1C211E]">Hints-Only AI Guardrails</strong></li>
            <li>• Billing: <strong className="text-[#1C211E]">INR (₹) + 18% GST Invoice</strong></li>
          </ul>
          <Link href="/pricing" className="btn-forest w-full py-2.5 text-xs">
            {activePlan ? "Manage Membership" : "Upgrade / Build a Bundle"}
          </Link>
          <div className="pt-2 text-[11px] text-[#5A625C]">
            DPDP consent:{" "}
            {profile?.dpdp_consent_at ? formatDate(profile.dpdp_consent_at) : "Recorded at signup"} ·{" "}
            <Link href="/privacy" className="underline hover:text-[#1B4332]">
              Privacy
            </Link>{" "}
            ·{" "}
            <Link href="/refund-policy" className="underline hover:text-[#1B4332]">
              Refunds
            </Link>
          </div>
        </aside>
      </section>

      {/* Quizzes & Capstone Projects */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="academic-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
              <ClipboardCheck className="h-4 w-4 text-[#1B4332]" />
              Quizzes &amp; Capstone Projects
            </div>
            <Link
              href="/learn/ai-systems-engineering/quiz/55555555-5555-4555-8555-555555555101"
              className="text-xs font-semibold text-[#1B4332] hover:underline"
            >
              Take Checkpoint Quiz &rarr;
            </Link>
          </div>
          {quizAttempts.length === 0 && submissions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D3C9B7] bg-[#FAF8F3] p-4 text-xs text-[#4E5650] space-y-2">
              <p>
                No quiz attempts or capstone submissions recorded yet. Quizzes auto-grade instantly with unlimited retries and locked <strong>Hints-Only</strong> AI tutoring.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/learn/ai-systems-engineering/quiz/55555555-5555-4555-8555-555555555101"
                  className="btn-outline px-3 py-1.5 text-[11px]"
                >
                  Open Module 1 Quiz
                </Link>
                <Link
                  href="/learn/ai-systems-engineering/project/66666666-6666-4666-8666-666666666101"
                  className="btn-outline px-3 py-1.5 text-[11px]"
                >
                  Open Capstone Brief
                </Link>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4DDD0] text-xs">
              {quizAttempts.map((qa) => (
                <li key={qa.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-semibold text-[#1C211E]">
                      {qa.quizzes?.title || "Checkpoint Quiz"}
                    </div>
                    <div className="text-[#5A625C]">
                      {qa.correct_count}/{qa.total_questions} correct · {formatDate(qa.submitted_at)}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      qa.passed
                        ? "bg-[#E7EFEA] text-[#1B4332]"
                        : "bg-[#F6EFE2] text-[#82561F]"
                    }`}
                  >
                    {qa.passed ? `Passed ${qa.score_percent}%` : `Retry ${qa.score_percent}%`}
                  </span>
                </li>
              ))}
              {submissions.map((sub) => (
                <li key={sub.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-semibold text-[#1C211E]">
                      {sub.projects?.title || "Capstone Project"}
                    </div>
                    <div className="text-[#5A625C]">
                      {sub.courses?.title} · {formatDate(sub.submitted_at)}
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#82561F]">
                    {sub.score_points !== null ? `${sub.score_points}/100` : sub.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Certificates & LinkedIn */}
        <div className="academic-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
              <Award className="h-4 w-4 text-[#82561F]" />
              My Certificates &amp; LinkedIn
            </div>
            <Link href="/verify" className="text-xs font-semibold text-[#1B4332] hover:underline">
              Verify Portal &rarr;
            </Link>
          </div>
          {certificates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D3C9B7] bg-[#FAF8F3] p-4 text-xs text-[#4E5650] space-y-2">
              <p>
                Pass your module quizzes and faculty-graded capstone to unlock a QR-verified PDF certificate ready to share on LinkedIn.
              </p>
              <Link
                href="/verify/MAG-2026-8F4A2C91"
                className="btn-outline inline-flex px-3 py-1.5 text-[11px]"
              >
                Preview Sample QR Diploma &rarr;
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {certificates.map((cert) => {
                const verifyUrl = `${getSiteUrl()}/verify/${encodeURIComponent(
                  cert.certificate_code
                )}`;
                const liUrl = buildLinkedInCertificationUrl({
                  courseTitle: cert.course_title,
                  certificateCode: cert.certificate_code,
                  issuedAt: cert.issued_at,
                  verifyUrl,
                });
                return (
                  <li
                    key={cert.id}
                    className="rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1C211E]">{cert.course_title}</span>
                      <span className="font-mono-code text-[11px] font-semibold text-[#1B4332]">
                        {cert.certificate_code}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-semibold">
                      <a
                        href={`/api/certificates/${encodeURIComponent(cert.certificate_code)}/pdf`}
                        className="text-[#1B4332] hover:underline"
                      >
                        Download PDF
                      </a>
                      <Link
                        href={`/verify/${encodeURIComponent(cert.certificate_code)}`}
                        className="text-[#1B4332] hover:underline"
                      >
                        Verify Online
                      </Link>
                      <a
                        href={liUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#82561F] hover:underline"
                      >
                        Add to LinkedIn
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Invoices, Live Classes & Forum */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="academic-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <Receipt className="h-4 w-4 text-[#1B4332]" />
            Orders &amp; GST Invoices
          </div>
          {orders.length === 0 ? (
            <p className="mt-3 text-xs text-[#4E5650]">
              No paid orders yet.{" "}
              <Link href="/pricing" className="font-semibold text-[#1B4332] underline">
                Browse pricing &amp; bundles
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E4DDD0] text-xs">
              {orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-mono-code font-semibold text-[#1C211E]">
                      {o.invoice_number || "Pending"}
                    </div>
                    <div className="text-[#5A625C]">
                      {formatDate(o.created_at)} · {o.status}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-[#1B4332]">
                      {formatMoney(o.total_minor, o.currency, { decimals: true })}
                    </div>
                    {o.status === "paid" && (
                      <Link
                        href={`/dashboard/invoices/${o.id}`}
                        className="text-[#1B4332] underline"
                      >
                        View Invoice
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="academic-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <Calendar className="h-4 w-4 text-[#1B4332]" />
            Upcoming Live Classes
          </div>
          <ul className="mt-3 divide-y divide-[#E4DDD0] text-xs">
            {upcomingSessions.slice(0, 3).map((s) => (
              <li key={s.id} className="py-2.5">
                <div className="font-semibold text-[#1C211E]">{s.title}</div>
                <div className="mt-0.5 text-[#5A625C]">
                  {formatDateTime(s.starts_at)} · {s.batch_name}
                </div>
              </li>
            ))}
          </ul>
          <Link
            href="/live-classes"
            className="mt-3 inline-block text-xs font-semibold text-[#1B4332] underline"
          >
            Manage reservations &rarr;
          </Link>
        </section>

        <section className="academic-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <MessageSquareText className="h-4 w-4 text-[#1B4332]" />
            Q&amp;A Forum Activity
          </div>
          <ul className="mt-3 divide-y divide-[#E4DDD0] text-xs">
            {(myThreads.length > 0 ? myThreads : threads).slice(0, 3).map((t) => (
              <li key={t.id} className="py-2.5">
                <Link
                  href={`/forum/${t.id}`}
                  className="font-semibold text-[#1C211E] hover:text-[#1B4332] hover:underline"
                >
                  {t.title}
                </Link>
                <div className="mt-0.5 text-[#5A625C]">
                  {t.course_title} · {t.is_resolved ? "Teacher Approved" : "Open"}
                </div>
              </li>
            ))}
          </ul>
          <Link
            href="/forum"
            className="mt-3 inline-block text-xs font-semibold text-[#1B4332] underline"
          >
            Open Q&amp;A Forum &rarr;
          </Link>
        </section>
      </div>
    </div>
  );
}
