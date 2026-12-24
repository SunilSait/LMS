"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Loader2,
  PlusCircle,
  Sparkles,
  UploadCloud,
  Video,
} from "lucide-react";
import type { Course, ProjectSubmission } from "@/lib/types";
import { formatMoney } from "@/lib/utils";

interface LessonOption {
  id: string;
  title: string;
  courseTitle: string;
}

interface GradingItem extends ProjectSubmission {
  project_title?: string;
  course_title?: string;
  pass_score_points?: number;
}

export function TeacherConsoleClient({
  courses,
  lessons,
  submissions,
}: {
  courses: Course[];
  lessons: LessonOption[];
  submissions: GradingItem[];
}) {
  // Draft course state
  const [courseTitle, setCourseTitle] = useState("");
  const [courseSlug, setCourseSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [courseSubtitle, setCourseSubtitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("AI Engineering");
  const [courseLevel, setCourseLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [coursePriceInr, setCoursePriceInr] = useState("4999");
  const [courseHours, setCourseHours] = useState("20");
  const [draftMsg, setDraftMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Bunny video state
  const [bunnyTitle, setBunnyTitle] = useState("");
  const [bunnyResult, setBunnyResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Live class state (Google Meet free default, optional Zoom Pro)
  const [classCourseId, setClassCourseId] = useState(courses[0]?.id || "");
  const [classProvider, setClassProvider] = useState<"google_meet" | "zoom">("google_meet");
  const [classMeetUrl, setClassMeetUrl] = useState("");
  const [classTitle, setClassTitle] = useState("");
  const [classBatch, setClassBatch] = useState("Cohort 12 · Sat Batch");
  const [classStart, setClassStart] = useState("");
  const [classMsg, setClassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // AI Indexing state
  const [lessonIdToIndex, setLessonIdToIndex] = useState(lessons[0]?.id || "");
  const [indexMsg, setIndexMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Grading state
  const [gradeScores, setGradeScores] = useState<Record<string, number>>({});
  const [gradeFeedback, setGradeFeedback] = useState<Record<string, string>>({});
  const [gradeStatus, setGradeStatus] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function draftNewCourse(e: FormEvent) {
    e.preventDefault();
    setBusyKey("draft");
    setDraftMsg(null);
    try {
      const priceInrPaise = Math.max(0, Math.round(Number(coursePriceInr) * 100));
      const priceUsdCents = Math.max(100, Math.round(Number(coursePriceInr) / 84) * 100);
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle.trim(),
          slug: courseSlug.trim().toLowerCase(),
          subtitle: courseSubtitle.trim(),
          category: courseCategory,
          level: courseLevel,
          priceInr: priceInrPaise,
          priceUsd: priceUsdCents,
          estimatedHours: Number(courseHours) || 20,
        }),
      });
      const data = (await res.json()) as { course?: Course; error?: string };
      if (!res.ok) {
        setDraftMsg({ ok: false, text: data.error || "Failed to save draft course." });
        return;
      }
      setDraftMsg({
        ok: true,
        text: `Saved draft "${data.course?.title}". Admin can publish it from /admin.`,
      });
      setCourseTitle("");
      setCourseSlug("");
      setSlugEdited(false);
      setCourseSubtitle("");
    } finally {
      setBusyKey(null);
    }
  }

  async function initBunnyUpload(e: FormEvent) {
    e.preventDefault();
    setBusyKey("bunny");
    setBunnyResult(null);
    try {
      const res = await fetch("/api/admin/bunny/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: bunnyTitle }),
      });
      const data = (await res.json()) as { guid?: string; error?: string };
      setBunnyResult(
        res.ok
          ? {
              ok: true,
              text: `Created Bunny Stream video GUID: ${data.guid}. Use signed TUS upload credentials to push MP4.`,
            }
          : { ok: false, text: data.error || "Bunny creation failed." }
      );
    } finally {
      setBusyKey(null);
    }
  }

  async function scheduleLiveClass(e: FormEvent) {
    e.preventDefault();
    setBusyKey("zoom");
    setClassMsg(null);
    try {
      const iso = new Date(classStart).toISOString();
      const res = await fetch("/api/live-classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: classCourseId,
          title: classTitle,
          batchName: classBatch,
          startsAt: iso,
          durationMinutes: classProvider === "google_meet" ? 60 : 90,
          capacity: 100,
          provider: classProvider,
          joinUrl: classProvider === "google_meet" ? classMeetUrl.trim() : undefined,
        }),
      });
      const data = (await res.json()) as {
        meetSaved?: boolean;
        zoomCreated?: boolean;
        error?: string;
      };
      setClassMsg(
        res.ok
          ? {
              ok: true,
              text: data.meetSaved
                ? "Scheduled with Google Meet link in Supabase!"
                : data.zoomCreated
                  ? "Scheduled in Supabase & created Zoom Pro meeting!"
                  : "Scheduled in Supabase (add a Meet link or Zoom keys to attach a join room).",
            }
          : { ok: false, text: data.error || "Scheduling failed." }
      );
      if (res.ok) {
        setClassTitle("");
        setClassMeetUrl("");
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function indexLessonForAi(e: FormEvent) {
    e.preventDefault();
    setBusyKey("ai");
    setIndexMsg(null);
    try {
      const res = await fetch("/api/admin/ai/index-lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lessonIdToIndex.trim() }),
      });
      const data = (await res.json()) as { chunkCount?: number; error?: string };
      setIndexMsg(
        res.ok
          ? { ok: true, text: `Embedded ${data.chunkCount} chunks into Supabase pgvector!` }
          : { ok: false, text: data.error || "Indexing failed." }
      );
    } finally {
      setBusyKey(null);
    }
  }

  async function gradeSubmission(sub: GradingItem, nextStatus: "graded" | "revision_requested") {
    setBusyKey(`grade-${sub.id}`);
    setGradeStatus((prev) => ({ ...prev, [sub.id]: "" }));
    const score = gradeScores[sub.id] ?? sub.score_points ?? 85;
    const feedback = (gradeFeedback[sub.id] ?? sub.teacher_feedback ?? "").trim();
    if (feedback.length < 5) {
      setGradeStatus((prev) => ({
        ...prev,
        [sub.id]: "Enter at least 5 characters of feedback first.",
      }));
      setBusyKey(null);
      return;
    }
    try {
      const res = await fetch(`/api/projects/submissions/${sub.id}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rubricScores: { overall: score },
          feedback,
          status: nextStatus,
        }),
      });
      const data = (await res.json()) as { error?: string };
      setGradeStatus((prev) => ({
        ...prev,
        [sub.id]: res.ok
          ? nextStatus === "graded"
            ? `Graded (${score}/100) — student email queued via Inngest.`
            : "Revision requested — student notified."
          : data.error || "Unable to save grade.",
      }));
    } finally {
      setBusyKey(null);
    }
  }

  function slugify(val: string) {
    return val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
  }

  function handleTitleChange(val: string) {
    setCourseTitle(val);
    if (!slugEdited) {
      setCourseSlug(slugify(val));
    }
  }

  function handleSlugChange(val: string) {
    setSlugEdited(val.length > 0);
    setCourseSlug(val.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+/, "").slice(0, 60));
  }

  return (
    <div className="space-y-8">
      {/* Studio Tools Row */}
      <section className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={initBunnyUpload} className="academic-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <UploadCloud className="h-4 w-4 text-[#1B4332]" />
            Create Bunny Stream Video
          </div>
          <p className="text-xs text-[#4E5650]">
            Provisions a private video container &amp; returns TUS upload signature.
          </p>
          <input
            type="text"
            required
            value={bunnyTitle}
            onChange={(e) => setBunnyTitle(e.target.value)}
            placeholder="e.g. Lesson 2.2 · Reranking Lab"
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={busyKey === "bunny"}
            className="btn-forest w-full py-2.5 text-xs"
          >
            {busyKey === "bunny" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Create Signed Video Slot
          </button>
          {bunnyResult && (
            <p className={`text-xs ${bunnyResult.ok ? "text-[#1B4332]" : "text-[#7A271A]"}`}>
              {bunnyResult.text}
            </p>
          )}
        </form>

        <form onSubmit={scheduleLiveClass} className="academic-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
              <Video className="h-4 w-4 text-[#1B4332]" />
              Schedule Live Batch
            </div>
            <span className="rounded-full bg-[#E7EFEA] px-2 py-0.5 text-[10px] font-semibold text-[#1B4332]">
              {classProvider === "google_meet" ? "Meet · Free" : "Zoom Pro"}
            </span>
          </div>
          <div className="grid grid-cols-2 rounded-lg border border-[#D3C9B7] bg-[#F3EDE2] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setClassProvider("google_meet")}
              className={`rounded-md py-1 transition ${
                classProvider === "google_meet"
                  ? "bg-[#1B4332] text-[#FAF8F3]"
                  : "text-[#4E5650]"
              }`}
            >
              Google Meet
            </button>
            <button
              type="button"
              onClick={() => setClassProvider("zoom")}
              className={`rounded-md py-1 transition ${
                classProvider === "zoom"
                  ? "bg-[#1B4332] text-[#FAF8F3]"
                  : "text-[#4E5650]"
              }`}
            >
              Zoom Pro
            </button>
          </div>
          <select
            value={classCourseId}
            onChange={(e) => setClassCourseId(e.target.value)}
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={classTitle}
            onChange={(e) => setClassTitle(e.target.value)}
            placeholder="Session title"
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
          />
          {classProvider === "google_meet" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#5A625C]">Google Meet Link</span>
                <a
                  href="https://meet.google.com/new"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#1B4332] hover:underline"
                >
                  Create free link &rarr;
                </a>
              </div>
              <input
                type="url"
                required
                value={classMeetUrl}
                onChange={(e) => setClassMeetUrl(e.target.value)}
                placeholder="https://meet.google.com/abc-defg-hij"
                className="font-mono-code w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
              />
            </div>
          )}
          <input
            type="text"
            required
            value={classBatch}
            onChange={(e) => setClassBatch(e.target.value)}
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
          />
          <input
            type="datetime-local"
            required
            value={classStart}
            onChange={(e) => setClassStart(e.target.value)}
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busyKey === "zoom"}
            className="btn-forest w-full py-2.5 text-xs"
          >
            {busyKey === "zoom" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {classProvider === "google_meet" ? "Schedule Google Meet Batch" : "Create Zoom Batch"}
          </button>
          {classMsg && (
            <p className={`text-xs ${classMsg.ok ? "text-[#1B4332]" : "text-[#7A271A]"}`}>
              {classMsg.text}
            </p>
          )}
        </form>

        <form onSubmit={indexLessonForAi} className="academic-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <Sparkles className="h-4 w-4 text-[#82561F]" />
            Index Lesson into AI Tutor
          </div>
          <p className="text-xs text-[#4E5650]">
            Chunks lesson notes &amp; stores 768-dim{" "}
            <code className="font-mono-code">gemini-embedding-001</code> vectors in Supabase pgvector.
          </p>
          {lessons.length > 0 ? (
            <select
              value={lessonIdToIndex}
              onChange={(e) => setLessonIdToIndex(e.target.value)}
              className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.courseTitle} — {l.title}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required
              value={lessonIdToIndex}
              onChange={(e) => setLessonIdToIndex(e.target.value)}
              placeholder="Lesson UUID (e.g. 44444444-...)"
              className="font-mono-code w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
            />
          )}
          <button
            type="submit"
            disabled={busyKey === "ai" || !lessonIdToIndex}
            className="btn-outline w-full py-2.5 text-xs"
          >
            {busyKey === "ai" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Chunk &amp; Embed Lesson
          </button>
          {indexMsg && (
            <p className={`text-xs ${indexMsg.ok ? "text-[#1B4332]" : "text-[#7A271A]"}`}>
              {indexMsg.text}
            </p>
          )}
        </form>
      </section>

      {/* Draft New Course + Course Directory */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={draftNewCourse}
          className="academic-card rounded-2xl p-6 space-y-3 lg:col-span-5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <PlusCircle className="h-4 w-4 text-[#1B4332]" />
            Draft a New Course
          </div>
          <p className="text-xs text-[#4E5650]">
            Teachers save courses as <strong>draft</strong>. Owner / Admin reviews and publishes in{" "}
            <Link href="/admin" className="font-semibold text-[#1B4332] underline">
              /admin
            </Link>
            .
          </p>
          <div>
            <label className="text-[11px] font-medium text-[#5A625C]">Course Title</label>
            <input
              type="text"
              required
              minLength={4}
              value={courseTitle}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Edge Observability Lab"
              className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-[#5A625C]">
              URL Slug <span className="font-normal">(auto-filled, lowercase &amp; hyphens)</span>
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={courseSlug}
              onChange={(e) => handleSlugChange(e.target.value)}
              placeholder="e.g. edge-observability-lab"
              className="font-mono-code mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-[#5A625C]">
              Short Subtitle <span className="font-normal">(min 6 characters)</span>
            </label>
            <textarea
              required
              minLength={6}
              rows={2}
              value={courseSubtitle}
              onChange={(e) => setCourseSubtitle(e.target.value)}
              placeholder="One-line course promise for catalog cards"
              className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-medium text-[#5A625C]">Category</label>
              <select
                value={courseCategory}
                onChange={(e) => setCourseCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2.5 py-2 text-xs"
              >
                <option value="AI Engineering">AI Engineering</option>
                <option value="Full-Stack & Edge">Full-Stack &amp; Edge</option>
                <option value="Backend & Systems">Backend &amp; Systems</option>
                <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-[#5A625C]">Level</label>
              <select
                value={courseLevel}
                onChange={(e) =>
                  setCourseLevel(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                }
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2.5 py-2 text-xs"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-medium text-[#5A625C]">Price (INR ₹)</label>
              <input
                type="number"
                min={0}
                required
                value={coursePriceInr}
                onChange={(e) => setCoursePriceInr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[#5A625C]">Est. Hours</label>
              <input
                type="number"
                min={1}
                required
                value={courseHours}
                onChange={(e) => setCourseHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-1.5 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busyKey === "draft"}
            className="btn-forest w-full py-2.5 text-xs"
          >
            {busyKey === "draft" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Draft Course
          </button>
          {draftMsg && (
            <p className={`text-xs ${draftMsg.ok ? "text-[#1B4332]" : "text-[#7A271A]"}`}>
              {draftMsg.text}
            </p>
          )}
        </form>

        <div className="academic-card overflow-hidden rounded-2xl lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#F3EDE2] px-5 py-3.5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#1C211E]">
                Faculty Course Directory
              </h2>
              <p className="text-[11px] text-[#5A625C]">
                {courses.length} courses · Module 1 free preview active on all published tracks
              </p>
            </div>
            <Link href="/courses" className="text-xs font-semibold text-[#1B4332] hover:underline">
              Public catalog &rarr;
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4DDD0] text-left text-[#5A625C]">
                  <th className="px-5 py-2.5">Course</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Price</th>
                  <th className="px-3 py-2.5">Learners</th>
                  <th className="px-5 py-2.5 text-right">Studio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD0]">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8F3]">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-[#1C211E]">{c.title}</div>
                      <div className="text-[11px] text-[#5A625C]">
                        {c.category} · {c.estimated_hours}h · {c.instructor_name}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          c.status === "published"
                            ? "bg-[#E7EFEA] text-[#1B4332]"
                            : "bg-[#F6EFE2] text-[#82561F]"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="font-mono-code px-3 py-3 text-[#1C211E]">
                      {formatMoney(c.price_inr, "INR")}
                    </td>
                    <td className="px-3 py-3 text-[#4E5650]">{c.enrolled_count}</td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/learn/${c.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Project Grading Queue */}
      <section className="academic-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-[#1B4332]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                Project Grading Queue
              </h2>
              <p className="text-xs text-[#4E5650]">
                Grade student capstones out of 100 pts — approved grades dispatch Resend emails automatically via Inngest.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#1B4332] border border-[#D3C9B7]">
            {submissions.length} submissions
          </span>
        </div>

        {submissions.length === 0 ? (
          <div className="p-6 grid gap-4 md:grid-cols-2 items-center">
            <div>
              <p className="text-sm font-semibold text-[#1C211E]">
                No pending student capstones yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4E5650]">
                When learners upload their report PDF/ZIP (to Cloudflare R2) or Git repository from a course&rsquo;s capstone page, it appears right here with rubric scoring, revision requests, and email notifications.
              </p>
              <Link
                href="/learn/ai-systems-engineering/project/66666666-6666-4666-8666-666666666101"
                className="btn-outline mt-3 px-4 py-2 text-xs"
              >
                Preview Capstone Brief &rarr;
              </Link>
            </div>
            <div className="rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-4 space-y-2 text-xs">
              <div className="font-semibold text-[#1B4332] flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5" />
                Active Grading Rubric (100 pts)
              </div>
              <div className="flex justify-between"><span>Retrieval &amp; Grounding</span><span className="font-mono-code font-semibold">30 pts</span></div>
              <div className="flex justify-between"><span>Hint-Only Guardrails</span><span className="font-mono-code font-semibold">25 pts</span></div>
              <div className="flex justify-between"><span>Atomic Quotas &amp; Cost Model</span><span className="font-mono-code font-semibold">25 pts</span></div>
              <div className="flex justify-between"><span>Code &amp; Documentation Quality</span><span className="font-mono-code font-semibold">20 pts</span></div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#E4DDD0]">
            {submissions.map((sub) => (
              <div key={sub.id} className="grid gap-4 p-5 lg:grid-cols-12">
                <div className="lg:col-span-6 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[#1C211E]">
                      {sub.student_name || "Cohort Learner"}
                    </span>
                    <span className="rounded-full bg-[#F6EFE2] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#82561F]">
                      {sub.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-[#406B58] font-medium">
                    {sub.course_title} · {sub.project_title}
                  </div>
                  <p className="text-[#4E5650] leading-relaxed">{sub.summary}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    {sub.repo_url && (
                      <a
                        href={sub.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#1B4332] underline"
                      >
                        Git Repository
                      </a>
                    )}
                    {sub.file_name && (
                      <span className="font-mono-code text-[#5A625C]">R2: {sub.file_name}</span>
                    )}
                  </div>
                </div>
                <div className="lg:col-span-6 space-y-2">
                  <div className="flex items-center gap-3 text-xs">
                    <label className="font-semibold text-[#1C211E]">Score (/100)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={gradeScores[sub.id] ?? sub.score_points ?? 85}
                      onChange={(e) =>
                        setGradeScores((prev) => ({
                          ...prev,
                          [sub.id]: Number(e.target.value),
                        }))
                      }
                      className="font-mono-code w-20 rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2 py-1 text-center"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Write constructive rubric feedback…"
                    value={gradeFeedback[sub.id] ?? sub.teacher_feedback ?? ""}
                    onChange={(e) =>
                      setGradeFeedback((prev) => ({ ...prev, [sub.id]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `grade-${sub.id}`}
                      onClick={() => gradeSubmission(sub, "graded")}
                      className="btn-forest px-3.5 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve &amp; Grade
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `grade-${sub.id}`}
                      onClick={() => gradeSubmission(sub, "revision_requested")}
                      className="btn-outline px-3.5 py-1.5 text-xs"
                    >
                      Request Revision
                    </button>
                  </div>
                  {gradeStatus[sub.id] && (
                    <p className="text-xs text-[#1B4332]">{gradeStatus[sub.id]}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
