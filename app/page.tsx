import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bot,
  ClipboardCheck,
  CreditCard,
  Layers,
  MessageSquareText,
  PlayCircle,
  QrCode,
  ShieldCheck,
  UserPlus,
  Video,
} from "lucide-react";
import { getPricingCatalog, getPublishedCourses } from "@/lib/data";
import { CourseCard } from "@/components/CourseCard";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import { formatMoney } from "@/lib/utils";

const STUDENT_JOURNEY = [
  { step: "01", title: "Visit website", note: "Browse curriculum & check certificates", icon: Layers },
  { step: "02", title: "Sign up free", note: "One-minute email or magic link", icon: UserPlus },
  { step: "03", title: "Watch Module 1", note: "Free preview with captions", icon: PlayCircle },
  { step: "04", title: "Pay with Razorpay", note: "UPI, cards, netbanking + GST", icon: CreditCard },
  { step: "05", title: "Videos & live labs", note: "Resume playback & Zoom batches", icon: Video },
  { step: "06", title: "Quizzes & project", note: "Auto-graded + teacher & peer review", icon: ClipboardCheck },
  { step: "07", title: "Certificate + QR", note: "Employer-verified PDF & LinkedIn", icon: Award },
];

export default async function HomePage() {
  const [{ courses }, { plans }] = await Promise.all([
    getPublishedCourses(),
    getPricingCatalog(),
  ]);
  const featured = courses.slice(0, 3);
  const monthly = plans.find((p) => p.code === "monthly");
  const yearly = plans.find((p) => p.code === "yearly");

  return (
    <div className="bg-[#FAF8F3]">
      {/* Hero */}
      <section className="paper-grid border-b border-[#E4DDD0]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <div className="lg:col-span-7">
            <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-[#1C211E] sm:text-5xl lg:text-[3.5rem]">
              Deep software &amp; AI systems courses,{" "}
              <span className="text-[#1B4332]">taught directly by builders.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#4E5650] sm:text-lg">
              Master RAG engineering, edge-native Next.js, distributed reliability, and
              system design through captioned lessons, live Zoom cohorts, a course-grounded
              Gemini 3.5 Flash-Lite tutor, and QR-verified PDF certificates.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn-forest px-6 py-3.5 text-sm">
                Start Module 1 Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/courses" className="btn-outline px-6 py-3.5 text-sm">
                Explore {courses.length} Courses
              </Link>
            </div>
          </div>

          {/* Academic Studio Preview Card */}
          <div className="lg:col-span-5">
            <div className="academic-card overflow-hidden rounded-2xl">
              <div className="relative flex h-40 flex-col justify-between overflow-hidden border-b border-[#E4DDD0] bg-[#1B4332] px-5 py-4 text-[#FAF8F3]">
                <img
                  src="/images/cat-ai-engineering.jpg"
                  alt="AI Systems and RAG Engineering course studio visual"
                  className="absolute inset-0 h-full w-full object-cover object-right"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-tr from-[#0F241B]/92 via-[#1B4332]/65 to-[#1B4332]/20"
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="text-[10px] font-semibold tracking-[0.14em] text-[#DCEBE3] uppercase">
                    Inside the Course Studio
                  </div>
                  <span className="rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#82561F]">
                    CC · 1080p
                  </span>
                </div>
                <div className="relative z-10">
                  <div className="font-display text-xl font-semibold text-[#FAF8F3]">
                    AI Systems &amp; RAG Engineering
                  </div>
                  <div className="mt-0.5 text-xs text-[#C8E0D4]">
                    Module 1 Free Preview · Captioned 1080p + Gemini Tutor
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="rounded-xl border border-[#E4DDD0] bg-[#F3EDE2] p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1B4332]">
                    <span className="inline-flex items-center gap-1.5">
                      <PlayCircle className="h-4 w-4" />
                      Lesson 1.2 · Semantic Chunking
                    </span>
                    <span className="font-mono-code text-[11px] text-[#4E5650]">08:42 / 17:00</span>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#E4DDD0]">
                    <div className="h-full w-1/2 rounded-full bg-[#1B4332]" />
                  </div>
                  <p className="mt-2 text-xs text-[#4E5650]">
                    Resumes automatically where you stopped on Bunny Stream with private signed links.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E4DDD0] bg-[#FFFFFF] p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C211E]">
                      <Bot className="h-4 w-4 text-[#1B4332]" />
                      Gemini 3.5 Flash-Lite Tutor
                    </span>
                    <span className="font-mono-code rounded-md bg-[#E7EFEA] px-2 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                      21 / 25 left today
                    </span>
                  </div>
                  <p className="mt-2 rounded-lg bg-[#FAF8F3] px-3 py-2 text-xs leading-relaxed text-[#4E5650]">
                    &ldquo;Why prefix chunks with module metadata?&rdquo; &mdash; Grounded in{" "}
                    <strong className="text-[#1B4332]">[Lesson 1.2]</strong>. Switches to{" "}
                    <strong className="text-[#82561F]">Hints-Only</strong> during quizzes.
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-[#1C211E]">
                    <Award className="h-4 w-4 text-[#82561F]" />
                    <span className="font-semibold">QR Certificate ready after capstone</span>
                  </div>
                  <Link href="/verify/MAG-2026-8F4A2C91" className="font-semibold text-[#1B4332] hover:underline">
                    Sample &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7-Step Student Journey (directly from MAGTAN Plan PDF) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
              Student Journey
            </div>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C211E]">
              From free preview to verified credential
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#4E5650]">
            Every quiz supports automatic marking and unlimited retries (&ldquo;Pass? If not, retry&rdquo;), paired with teacher-graded projects and peer review.
          </p>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {STUDENT_JOURNEY.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="academic-card group flex cursor-default flex-col rounded-xl p-4 transition-all duration-200 ease-out hover:-translate-y-1 hover:border-[#1B4332] hover:bg-[#F7FAF8] hover:shadow-[0_12px_28px_-14px_rgba(27,67,50,0.3)]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[11px] font-semibold text-[#82561F] transition-colors duration-200 group-hover:text-[#1B4332]">
                    {item.step}
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E7EFEA] text-[#1B4332] transition-all duration-200 group-hover:scale-105 group-hover:bg-[#1B4332] group-hover:text-[#FAF8F3]">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                </div>
                <div className="mt-3 text-sm font-semibold text-[#1C211E] transition-colors duration-200 group-hover:text-[#1B4332]">
                  {item.title}
                </div>
                <div className="mt-1 text-xs leading-snug text-[#4E5650]">{item.note}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="border-y border-[#E4DDD0] bg-[#F3EDE2]/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-semibold tracking-[0.14em] text-[#1B4332] uppercase">
                Curated Curriculum
              </div>
              <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C211E]">
                Software, AI &amp; Systems Engineering
              </h2>
            </div>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
            >
              Browse all {courses.length} courses
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* Three Ways to Pay */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Flexible Enrolment
          </div>
          <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C211E] sm:text-4xl">
            Three straightforward ways to pay
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4E5650]">
            All prices in INR (₹) with automated 18% GST invoices. Try Module 1 free before paying.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="academic-card flex flex-col rounded-2xl p-6">
            <div className="text-xs font-semibold tracking-[0.12em] text-[#406B58] uppercase">
              Option 1
            </div>
            <h3 className="font-display mt-2 text-2xl font-semibold text-[#1C211E]">
              Single Course
            </h3>
            <p className="mt-2 text-sm text-[#4E5650]">
              Lifetime access to one focused engineering course, live batch recordings, and QR certificate.
            </p>
            <div className="mt-5 font-display text-3xl font-semibold text-[#1B4332]">
              From ₹3,999
            </div>
            <ul className="mt-5 space-y-2 text-sm text-[#4E5650]">
              <li>• Module 1 free after sign-up</li>
              <li>• 25 daily AI Tutor questions</li>
              <li>• Auto-marked quizzes &amp; capstone review</li>
            </ul>
            <Link href="/courses" className="btn-outline mt-auto pt-3 pb-3 text-sm">
              Pick a Course
            </Link>
          </div>

          <div className="academic-card flex flex-col rounded-2xl border-2 border-[#1B4332] bg-[#FFFFFF] p-6 relative">
            <span className="absolute -top-3 right-6 rounded-full bg-[#1B4332] px-3 py-0.5 text-[11px] font-semibold text-[#FAF8F3]">
              Best for Tracks
            </span>
            <div className="text-xs font-semibold tracking-[0.12em] text-[#82561F] uppercase">
              Option 2
            </div>
            <h3 className="font-display mt-2 text-2xl font-semibold text-[#1C211E]">
              Bundle of 3–5 Courses
            </h3>
            <p className="mt-2 text-sm text-[#4E5650]">
              Combine 3, 4, or all 5 courses and automatically unlock 20%, 25%, or 30% off individual fees.
            </p>
            <div className="mt-5 font-display text-3xl font-semibold text-[#1B4332]">
              Save 20–30%
              <span className="ml-2 font-sans text-xs font-medium text-[#5A625C]">Build your own</span>
            </div>
            <ul className="mt-5 space-y-2 text-sm text-[#4E5650]">
              <li>• 3 courses: 20% bundle discount</li>
              <li>• 4 courses: 25% bundle discount</li>
              <li>• 5 courses: 30% Fellowship discount</li>
            </ul>
            <Link href="/pricing#bundle-builder" className="btn-forest mt-6 py-3 text-sm">
              Build a Bundle
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="academic-card flex flex-col rounded-2xl p-6">
            <div className="text-xs font-semibold tracking-[0.12em] text-[#406B58] uppercase">
              Option 3
            </div>
            <h3 className="font-display mt-2 text-2xl font-semibold text-[#1C211E]">
              All-Access Pass
            </h3>
            <p className="mt-2 text-sm text-[#4E5650]">
              Every published course, live Zoom Pro cohort, and 100 daily Gemini AI Tutor questions.
            </p>
            <div className="mt-5 font-display text-3xl font-semibold text-[#1B4332]">
              {monthly ? formatMoney(monthly.price_inr, "INR") : "₹1,499"}
              <span className="ml-1 font-sans text-xs font-medium text-[#5A625C]">/mo</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-[#82561F]">
              Or {yearly ? formatMoney(yearly.price_inr, "INR") : "₹11,999"}/year (save 33%)
            </div>
            <ul className="mt-4 space-y-2 text-sm text-[#4E5650]">
              <li>• 100 daily AI Tutor questions</li>
              <li>• Priority live Zoom seats &amp; replays</li>
              <li>• GST invoice for employer L&amp;D</li>
            </ul>
            <Link href="/pricing" className="btn-outline mt-6 py-3 text-sm">
              Compare All Plans
            </Link>
          </div>
        </div>
      </section>

      {/* AI Helper + Live Classes + Q&A */}
      <section className="border-y border-[#E4DDD0] bg-[#FFFFFF] py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="rounded-2xl border border-[#E4DDD0] bg-[#FAF8F3] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-[#FAF8F3]">
              <Bot className="h-5 w-5" />
            </div>
            <h3 className="font-display mt-4 text-xl font-semibold text-[#1C211E]">
              Course-Grounded AI Tutor
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5650]">
              Powered by <code className="font-mono-code text-xs">gemini-3.5-flash-lite</code> + Supabase pgvector search over our lessons. Gives <strong>hints only</strong> during tests, with strict daily caps (25 or 100 questions/day).
            </p>
          </div>

          <div className="rounded-2xl border border-[#E4DDD0] bg-[#FAF8F3] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#406B58] text-[#FAF8F3]">
              <Video className="h-5 w-5" />
            </div>
            <h3 className="font-display mt-4 text-xl font-semibold text-[#1C211E]">
              Zoom Pro Batches &amp; Replays
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5650]">
              Scheduled live cohorts for up to 100 learners (500-seat add-on ready) with automatic 24h &amp; 1h email reminders via Inngest and automatic replay transfer to Bunny Stream.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E4DDD0] bg-[#FAF8F3] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9A6B2F] text-[#FAF8F3]">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <h3 className="font-display mt-4 text-xl font-semibold text-[#1C211E]">
              Forum &amp; Peer Reviews
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4E5650]">
              Every course includes a searchable Q&amp;A forum with teacher-approved answers, plus rubric-driven project grading and classmate peer reviews before graduation.
            </p>
          </div>
        </div>
      </section>

      {/* Employer QR Certificate Verification Callout */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl border border-[#143225] bg-[#1B4332] p-8 text-[#FAF8F3] shadow-lg lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FAF8F3]/15 px-3 py-1 text-xs font-semibold text-[#F6EFE2]">
              <QrCode className="h-3.5 w-3.5" />
              Public Employer Verification
            </div>
            <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Every certificate carries a scannable QR code &amp; LinkedIn link
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#D7E6DD]">
              Hiring managers can instantly verify student name, course completed, grade standing, and issuance date right on MAGTAN — no account required. PDFs are archived in Cloudflare R2.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/verify/MAG-2026-8F4A2C91"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FAF8F3] px-5 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#F3EDE2]"
              >
                <ShieldCheck className="h-4 w-4" />
                Inspect Sample Credential
              </Link>
              <Link
                href="/verify"
                className="inline-flex items-center gap-2 rounded-lg border border-[#FAF8F3]/30 px-5 py-2.5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#FAF8F3]/10"
              >
                Verify a Code
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center lg:col-span-4">
            <div className="rounded-2xl bg-[#FAF8F3] p-4 text-center text-[#1C211E] shadow-lg">
              <QrCodeSvg value="https://magtan.in/verify/MAG-2026-8F4A2C91" size={140} />
              <div className="font-mono-code mt-2 text-xs font-semibold text-[#1B4332]">
                MAG-2026-8F4A2C91
              </div>
              <div className="text-[11px] text-[#4E5650]">Scan or click to verify</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
