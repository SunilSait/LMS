import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  PlayCircle,
  Star,
  Users,
  Video,
} from "lucide-react";
import { getCourseDetailBySlug } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";
import { formatDateTime, formatDuration, formatMoney } from "@/lib/utils";
import { CheckoutButton } from "@/components/CheckoutButton";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ course }, { user }] = await Promise.all([
    getCourseDetailBySlug(slug),
    getSessionUser(),
  ]);

  if (!course) {
    notFound();
  }

  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const mastheadImage =
    (
      {
        "AI Engineering": "/images/cat-ai-engineering.jpg",
        "Full-Stack & Edge": "/images/cat-fullstack-edge.jpg",
        "Backend & Systems": "/images/cat-backend-systems.jpg",
        "Cloud & DevOps": "/images/cat-cloud-devops.jpg",
      } as Record<string, string>
    )[course.category] || "/images/cat-ai-engineering.jpg";

  return (
    <div>
      {/* Course Masthead */}
      <section className="relative overflow-hidden border-b border-[#E4DDD0] bg-[#1B4332] text-[#FAF8F3]">
        <img
          src={mastheadImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1B4332] via-[#1B4332]/85 to-[#1B4332]/45"
        />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-8">
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8E0D4] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Courses
            </Link>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FAF8F3]/15 px-3 py-0.5 text-xs font-semibold">
                {course.category}
              </span>
              <span className="rounded-full bg-[#FAF8F3]/15 px-3 py-0.5 text-xs font-semibold">
                {course.level}
              </span>
              <span className="rounded-full bg-[#F6EFE2] px-3 py-0.5 text-xs font-semibold text-[#82561F]">
                Module 1 Free After Sign-Up
              </span>
            </div>

            <h1 className="font-display mt-4 text-3xl leading-tight font-semibold sm:text-5xl">
              {course.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#D7E6DD]">
              {course.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-6 text-sm text-[#DCEAE1]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#C8E0D4]" />
                {course.estimated_hours} hours · {totalLessons} lessons
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#C8E0D4]" />
                {course.enrolled_count} learners enrolled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[#F4C97A] text-[#F4C97A]" />
                {Number(course.rating).toFixed(1)} rating
              </span>
            </div>

            <div className="mt-6 text-xs text-[#C8E0D4]">
              Taught by <strong className="text-[#FAF8F3]">{course.instructor_name}</strong> —{" "}
              {course.instructor_title}
            </div>
          </div>

          {/* Enrolment Card */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#D3C9B7] bg-[#FAF8F3] p-6 text-[#1C211E] shadow-xl">
              <div className="text-xs font-semibold tracking-[0.12em] text-[#82561F] uppercase">
                Single Course Enrolment
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-3xl font-semibold text-[#1B4332]">
                  {formatMoney(course.price_inr, "INR")}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#5A625C]">
                +18% GST on INR orders · Tax invoice issued automatically
              </p>

              <div className="mt-5 space-y-2.5">
                {totalLessons > 0 ? (
                  <Link
                    href={`/learn/${course.slug}`}
                    className="btn-outline w-full py-2.5 text-sm"
                  >
                    <PlayCircle className="h-4 w-4 text-[#1B4332]" />
                    {user ? "Open Course Studio (Module 1 Free)" : "Try Module 1 Free"}
                  </Link>
                ) : (
                  <div className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D3C9B7] bg-[#F3EDE2] px-4 py-2.5 text-sm font-medium text-[#5A625C]">
                    <PlayCircle className="h-4 w-4" />
                    Module 1 Coming Soon
                  </div>
                )}
                <CheckoutButton
                  purchaseType="single_course"
                  courseIds={[course.id]}
                  label="Enrol with Razorpay"
                />
              </div>

              <div className="mt-5 border-t border-[#E4DDD0] pt-4 text-xs text-[#4E5650] space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>UPI, Cards &amp; Netbanking supported</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>Save 20–30% in a <Link href="/pricing#bundle-builder" className="font-semibold text-[#1B4332] underline">3–5 course bundle</Link></span>
                </div>
                <div className="flex items-center gap-2">
                  <Award className="h-3.5 w-3.5 text-[#82561F]" />
                  <span>QR-verified PDF certificate included</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Body */}
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-10 lg:col-span-8">
          {/* Outcomes */}
          <div className="academic-card rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
              What you will build &amp; master
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {course.outcomes.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#4E5650]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Syllabus */}
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
              Course syllabus
            </h2>
            <p className="mt-1 text-sm text-[#4E5650]">
              Module 1 is unlocked free after sign-up. Modules 2+ unlock upon enrolment or All-Access Pass.
            </p>

            <div className="mt-5 space-y-4">
              {course.modules.map((mod) => (
                <div key={mod.id} className="academic-card overflow-hidden rounded-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] bg-[#F3EDE2]/70 px-5 py-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#1C211E]">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-[#4E5650]">{mod.description}</p>
                    </div>
                    {mod.is_free_preview ? (
                      <span className="rounded-full bg-[#E7EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                        Free Preview
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#82561F]">
                        <Lock className="h-3 w-3" />
                        Paid Module
                      </span>
                    )}
                  </div>
                  <ul className="divide-y divide-[#E4DDD0]">
                    {mod.lessons.map((lesson) => (
                      <li key={lesson.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                        <div className="flex items-start gap-3">
                          {lesson.is_free_preview ? (
                            <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                          ) : (
                            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#5A625C]" />
                          )}
                          <div>
                            <Link
                              href={`/learn/${course.slug}/${lesson.id}`}
                              className="text-sm font-medium text-[#1C211E] hover:text-[#1B4332] hover:underline"
                            >
                              {lesson.title}
                            </Link>
                            <p className="text-xs text-[#5A625C]">{lesson.summary}</p>
                          </div>
                        </div>
                        <span className="font-mono-code shrink-0 text-xs text-[#5A625C]">
                          {formatDuration(lesson.duration_seconds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="academic-card rounded-2xl p-6">
            <h3 className="font-display text-lg font-semibold text-[#1C211E]">
              Prerequisites
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#4E5650]">
              {course.prerequisites.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
          </div>

          <div className="academic-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-[#406B58] uppercase">
              <Video className="h-3.5 w-3.5" />
              Upcoming Live Batches
            </div>
            {course.upcoming_classes.length === 0 ? (
              <p className="mt-3 text-sm text-[#4E5650]">
                New Zoom Pro cohorts are announced monthly.{" "}
                <Link href="/live-classes" className="font-semibold text-[#1B4332] underline">
                  View all batches
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {course.upcoming_classes.map((lc) => (
                  <li key={lc.id} className="rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-3">
                    <div className="text-xs font-semibold text-[#82561F]">{lc.batch_name}</div>
                    <div className="mt-0.5 text-sm font-medium text-[#1C211E]">{lc.title}</div>
                    <div className="mt-1 text-xs text-[#5A625C]">{formatDateTime(lc.starts_at)}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
