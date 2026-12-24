import Link from "next/link";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  MessageSquareText,
  Video,
} from "lucide-react";
import { getForumThreads, getLiveClasses, getPublishedCourses } from "@/lib/data";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { TeacherConsoleClient } from "@/components/TeacherConsoleClient";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { Course, ProjectSubmission } from "@/lib/types";

interface LessonOption {
  id: string;
  title: string;
  courseTitle: string;
}

interface GradingItem extends ProjectSubmission {
  project_title?: string;
  course_title?: string;
}

export default async function TeacherPortalPage() {
  const [{ courses: publicCourses }, { sessions }, { threads }, { supabase, profile }] =
    await Promise.all([
      getPublishedCourses(),
      getLiveClasses(),
      getForumThreads(),
      getSessionUser(),
    ]);

  const allowed = hasRole(profile, ["teacher", "admin"]);

  // Load drafts + real lessons + project grading queue from Supabase when authorized
  let courses: Course[] = publicCourses;
  let lessonOptions: LessonOption[] = [];
  let submissions: GradingItem[] = [];

  if (supabase) {
    const [allCoursesRes, lessonsRes] = await Promise.all([
      allowed
        ? supabase.from("courses").select("*").order("created_at", { ascending: false })
        : Promise.resolve({ data: null }),
      supabase.from("lessons").select("id, title, courses(title)").order("position", { ascending: true }).limit(40),
    ]);

    if (allCoursesRes.data && allCoursesRes.data.length > 0) {
      courses = allCoursesRes.data as Course[];
    }
    lessonOptions = (lessonsRes.data ?? []).map((row) => ({
      id: row.id as string,
      title: row.title as string,
      courseTitle:
        (row.courses as unknown as { title?: string } | null)?.title || "Course",
    }));

    if (allowed) {
      const { data: subRows } = await supabase
        .from("project_submissions")
        .select(
          "*, profiles!project_submissions_user_id_fkey(full_name), projects(title), courses(title)"
        )
        .order("submitted_at", { ascending: false })
        .limit(20);
      submissions = (subRows ?? []).map((row) => ({
        ...(row as ProjectSubmission),
        student_name:
          (row.profiles as unknown as { full_name?: string } | null)?.full_name ||
          "Cohort Learner",
        project_title:
          (row.projects as unknown as { title?: string } | null)?.title || "Capstone",
        course_title:
          (row.courses as unknown as { title?: string } | null)?.title || "Course",
      }));
    }
  }

  const upcomingSessions = sessions.filter((s) => s.status !== "replay_ready");
  const pendingGrades = submissions.filter(
    (s) => s.status === "submitted" || s.status === "in_review"
  ).length;
  const openThreads = threads.filter((t) => !t.is_resolved).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Teacher &amp; Assistant Portal
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C211E]">
            Draft courses, grade capstones &amp; teach live
          </h1>
          <p className="mt-1 text-sm text-[#4E5650]">
            Manage Bunny Stream video uploads, Zoom Pro batches, Gemini AI knowledge indexing, and forum answer approvals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/live-classes" className="btn-outline px-4 py-2 text-xs">
            View Live Schedule
          </Link>
          <Link href="/forum" className="btn-forest px-4 py-2 text-xs">
            Approve Forum Answers
          </Link>
        </div>
      </div>

      {!allowed && (
        <div className="rounded-xl border border-[#E8D7BC] bg-[#F6EFE2] px-4 py-3 text-xs text-[#7A511D]">
          Role check active: mutation APIs require a signed-in <strong>teacher</strong> or{" "}
          <strong>admin</strong> profile in Supabase. Sign up at{" "}
          <Link href="/signup" className="font-semibold underline">
            /signup
          </Link>{" "}
          and elevate your role in Supabase SQL to test live saves.
        </div>
      )}

      {/* Faculty KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <BookOpen className="h-4 w-4 text-[#1B4332]" />
            Courses in Catalog
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {courses.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            {courses.filter((c) => c.status === "draft").length} draft ·{" "}
            {courses.filter((c) => c.status === "published").length} published
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Video className="h-4 w-4 text-[#1B4332]" />
            Upcoming Live Batches
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {upcomingSessions.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            {sessions.length - upcomingSessions.length} replays archived in Bunny
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <ClipboardCheck className="h-4 w-4 text-[#82561F]" />
            Pending Grading
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {pendingGrades}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">100-pt rubric + auto email</div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <MessageSquareText className="h-4 w-4 text-[#82561F]" />
            Forum Threads
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {threads.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            {openThreads} awaiting faculty approval
          </div>
        </div>
      </div>

      {/* Interactive Tools, Course Drafting, Directory & Grading Queue */}
      <TeacherConsoleClient
        courses={courses}
        lessons={lessonOptions}
        submissions={submissions}
      />

      {/* Upcoming Live Classes & Forum Moderation */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="academic-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
              <Calendar className="h-4 w-4 text-[#1B4332]" />
              Live Zoom Batches &amp; Replays
            </div>
            <Link href="/live-classes" className="text-xs font-semibold text-[#1B4332] hover:underline">
              Full schedule &rarr;
            </Link>
          </div>
          <ul className="divide-y divide-[#E4DDD0] text-xs">
            {sessions.slice(0, 6).map((s) => (
              <li key={s.id} className="flex items-start justify-between gap-3 px-6 py-3.5">
                <div>
                  <div className="font-semibold text-[#1C211E]">{s.title}</div>
                  <div className="mt-0.5 text-[#5A625C]">
                    {s.batch_name} · {formatDateTime(s.starts_at)} · {s.registered_count}/{s.capacity} seats
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    s.status === "replay_ready"
                      ? "bg-[#E7EFEA] text-[#1B4332]"
                      : "bg-[#F6EFE2] text-[#82561F]"
                  }`}
                >
                  {s.status === "replay_ready" ? "Replay Ready" : "Scheduled"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="academic-card overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
              <MessageSquareText className="h-4 w-4 text-[#1B4332]" />
              Forum Answer Approval Queue
            </div>
            <Link href="/forum" className="text-xs font-semibold text-[#1B4332] hover:underline">
              All threads &rarr;
            </Link>
          </div>
          <ul className="divide-y divide-[#E4DDD0] text-xs">
            {threads.slice(0, 5).map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-3 px-6 py-3.5">
                <div>
                  <Link
                    href={`/forum/${t.id}`}
                    className="font-semibold text-[#1C211E] hover:text-[#1B4332] hover:underline"
                  >
                    {t.title}
                  </Link>
                  <div className="mt-0.5 text-[#5A625C]">
                    {t.course_title} · Asked by {t.author_name} · {formatDate(t.created_at)}
                  </div>
                </div>
                {t.is_resolved ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E7EFEA] px-2 py-0.5 text-[10px] font-semibold text-[#1B4332]">
                    <CheckCircle2 className="h-3 w-3" />
                    Approved
                  </span>
                ) : (
                  <Link
                    href={`/forum/${t.id}`}
                    className="shrink-0 rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-[10px] font-semibold text-[#82561F] hover:underline"
                  >
                    Review
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
