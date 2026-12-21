"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  Lock,
  MessageSquareText,
  PlayCircle,
  Subtitles,
} from "lucide-react";
import type { CourseDetail, Lesson, ProjectBrief, Quiz } from "@/lib/types";
import { formatDuration, formatTimestamp } from "@/lib/utils";
import { AiTutorPanel } from "./AiTutorPanel";
import { CheckoutButton } from "./CheckoutButton";

interface SignedVideoState {
  bunnyConfigured: boolean;
  embedUrl: string | null;
  positionSeconds: number;
  completed: boolean;
  error?: string;
}

export function CourseStudioClient({
  course,
  activeLesson,
  quizzes,
  projects,
  isSignedIn,
  hasPaidAccess,
}: {
  course: CourseDetail;
  activeLesson: Lesson;
  quizzes: Quiz[];
  projects: ProjectBrief[];
  isSignedIn: boolean;
  hasPaidAccess: boolean;
}) {
  const [rightTab, setRightTab] = useState<"notes" | "ai" | "qa">("ai");
  const [captionsOn, setCaptionsOn] = useState(true);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [videoState, setVideoState] = useState<SignedVideoState | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);

  const canWatchLesson = activeLesson.is_free_preview || hasPaidAccess;
  const isCompleted =
    completedIds.includes(activeLesson.id) || Boolean(videoState?.completed);

  useEffect(() => {
    let active = true;
    if (!isSignedIn || !canWatchLesson) return;
    fetch(`/api/lessons/${activeLesson.id}/video`)
      .then(async (res) => {
        const data = (await res.json()) as SignedVideoState;
        if (!active) return;
        if (res.ok) {
          setVideoState(data);
        } else {
          setVideoState({
            bunnyConfigured: false,
            embedUrl: null,
            positionSeconds: 0,
            completed: false,
            error: data.error,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeLesson.id, isSignedIn, canWatchLesson]);

  async function toggleComplete() {
    if (!isSignedIn) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    const nextCompleted = !isCompleted;
    setCompletedIds((prev) =>
      nextCompleted
        ? Array.from(new Set([...prev, activeLesson.id]))
        : prev.filter((id) => id !== activeLesson.id)
    );
    const res = await fetch(`/api/lessons/${activeLesson.id}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        positionSeconds: nextCompleted ? activeLesson.duration_seconds : 0,
        durationSeconds: activeLesson.duration_seconds,
        completed: nextCompleted,
      }),
    });
    if (res.ok) {
      setSaveNote(nextCompleted ? "Marked complete & saved to Supabase." : "Marked incomplete.");
      window.setTimeout(() => setSaveNote(null), 2500);
    } else {
      setSaveNote("Connect Supabase to persist progress ticks across sessions.");
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/courses/${course.slug}`}
            className="text-xs font-semibold text-[#406B58] hover:text-[#1B4332]"
          >
            &larr; Back to {course.title}
          </Link>
          <h1 className="font-display mt-0.5 text-2xl font-semibold text-[#1C211E]">
            {activeLesson.title}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCaptionsOn((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              captionsOn
                ? "border-[#1B4332] bg-[#E7EFEA] text-[#1B4332]"
                : "border-[#D3C9B7] bg-white text-[#4E5650]"
            }`}
          >
            <Subtitles className="h-3.5 w-3.5" />
            CC {captionsOn ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={toggleComplete}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
              isCompleted
                ? "border-[#1B4332] bg-[#1B4332] text-[#FAF8F3]"
                : "border-[#D3C9B7] bg-white text-[#1C211E] hover:border-[#1B4332]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isCompleted ? "Completed" : "Mark Complete"}
          </button>
        </div>
      </div>

      {saveNote && (
        <div className="mb-4 rounded-lg border border-[#B7D4C3] bg-[#E7EFEA] px-3 py-2 text-xs text-[#1B4332]">
          {saveNote}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Curriculum */}
        <aside className="order-3 space-y-4 lg:order-1 lg:col-span-3">
          <div className="academic-card overflow-hidden rounded-2xl">
            <div className="border-b border-[#E4DDD0] bg-[#F3EDE2] px-4 py-3 text-xs font-semibold tracking-[0.12em] text-[#1B4332] uppercase">
              Curriculum
            </div>
            <div className="max-h-[540px] divide-y divide-[#E4DDD0] overflow-y-auto">
              {course.modules.map((mod) => (
                <div key={mod.id} className="p-3">
                  <div className="mb-2 flex items-center justify-between gap-2 px-1">
                    <span className="text-[11px] font-bold text-[#1C211E] leading-snug">
                      {mod.title}
                    </span>
                    {mod.is_free_preview && (
                      <span className="shrink-0 rounded bg-[#E7EFEA] px-1.5 py-0.5 text-[9px] font-semibold text-[#1B4332] uppercase">
                        Free
                      </span>
                    )}
                  </div>
                  <ul className="space-y-1">
                    {mod.lessons.map((l) => {
                      const active = l.id === activeLesson.id;
                      const unlocked = l.is_free_preview || hasPaidAccess;
                      const done = completedIds.includes(l.id);
                      return (
                        <li key={l.id}>
                          <Link
                            href={`/learn/${course.slug}/${l.id}`}
                            className={`flex items-start justify-between gap-2 rounded-lg px-2 py-2 text-xs transition ${
                              active
                                ? "bg-[#1B4332] text-[#FAF8F3]"
                                : "text-[#4E5650] hover:bg-[#F3EDE2] hover:text-[#1C211E]"
                            }`}
                          >
                            <span className="flex items-start gap-2">
                              {done ? (
                                <CheckCircle2
                                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                    active ? "text-[#A7D3BA]" : "text-[#1B4332]"
                                  }`}
                                />
                              ) : unlocked ? (
                                <PlayCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              )}
                              <span className="leading-snug">{l.title}</span>
                            </span>
                            <span className="font-mono-code shrink-0 text-[10px] opacity-80">
                              {formatDuration(l.duration_seconds)}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {(quizzes.length > 0 || projects.length > 0) && (
            <div className="academic-card rounded-2xl p-4 space-y-2">
              <div className="text-[11px] font-bold tracking-[0.12em] text-[#82561F] uppercase">
                Assessments
              </div>
              {quizzes.map((q) => (
                <Link
                  key={q.id}
                  href={`/learn/${course.slug}/quiz/${q.id}`}
                  className="flex items-center gap-2 rounded-lg border border-[#E4DDD0] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1C211E] hover:border-[#1B4332]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span className="truncate">{q.title}</span>
                </Link>
              ))}
              {projects.map((p) => (
                <Link
                  key={p.id}
                  href={`/learn/${course.slug}/project/${p.id}`}
                  className="flex items-center gap-2 rounded-lg border border-[#E4DDD0] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1C211E] hover:border-[#1B4332]"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-[#82561F]" />
                  <span className="truncate">{p.title}</span>
                </Link>
              ))}
            </div>
          )}
        </aside>

        {/* Center: Video Player & Lesson Notes */}
        <section className="order-1 space-y-4 lg:order-2 lg:col-span-5 xl:col-span-6">
          <div className="academic-card overflow-hidden rounded-2xl">
            <div className="relative aspect-video w-full bg-[#162720] text-[#FAF8F3]">
              {!isSignedIn ? (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <Lock className="h-10 w-10 text-[#F6EFE2]" />
                  <h2 className="font-display mt-3 text-2xl font-semibold">
                    Sign up free to watch Module 1
                  </h2>
                  <p className="mt-2 max-w-md text-xs text-[#C8E0D4]">
                    Module 1 is completely free after sign-up, with captions, progress ticks, and resume timestamps.
                  </p>
                  <div className="mt-5 flex gap-3">
                    <Link href="/signup" className="rounded-lg bg-[#FAF8F3] px-5 py-2.5 text-xs font-semibold text-[#1B4332]">
                      Create Free Account
                    </Link>
                    <Link href="/login" className="rounded-lg border border-[#FAF8F3]/40 px-5 py-2.5 text-xs font-semibold text-[#FAF8F3]">
                      Sign In
                    </Link>
                  </div>
                </div>
              ) : !canWatchLesson ? (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <Lock className="h-10 w-10 text-[#F4C97A]" />
                  <h2 className="font-display mt-3 text-2xl font-semibold">
                    Unlock full course access
                  </h2>
                  <p className="mt-2 max-w-md text-xs text-[#C8E0D4]">
                    Modules 2+ require single-course enrolment, a 3–5 course bundle, or an All-Access Pass.
                  </p>
                  <div className="mt-5 w-64">
                    <CheckoutButton
                      purchaseType="single_course"
                      courseIds={[course.id]}
                      label="Pay with Razorpay"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FAF8F3] px-4 py-2.5 text-xs font-semibold text-[#1B4332] hover:bg-[#F3EDE2]"
                    />
                  </div>
                </div>
              ) : videoState?.embedUrl ? (
                <iframe
                  src={`${videoState.embedUrl}${captionsOn ? "&captions=en" : ""}`}
                  loading="lazy"
                  className="h-full w-full border-0"
                  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  title={activeLesson.title}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <PlayCircle className="h-12 w-12 text-[#C8E0D4]" />
                  <h2 className="font-display mt-3 text-xl font-semibold">
                    Bunny Stream Signed Player Ready
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#C8E0D4]">
                    Attach a <code className="font-mono-code">bunny_video_id</code> in the Teacher portal and configure Bunny Stream secrets to play private, expiring token-signed HD video here.
                  </p>
                  {videoState && videoState.positionSeconds > 0 && (
                    <span className="font-mono-code mt-3 rounded-full bg-[#FAF8F3]/15 px-3 py-1 text-[11px]">
                      Resume from {formatTimestamp(videoState.positionSeconds)}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4DDD0] bg-[#FAF8F3] px-4 py-2.5 text-xs text-[#4E5650]">
              <span>
                {activeLesson.is_free_preview ? "Free preview lesson" : "Enrolled lesson"} ·{" "}
                {formatDuration(activeLesson.duration_seconds)}
              </span>
              <span className="font-mono-code text-[11px] text-[#5A625C]">
                Signed URL TTL: 60 min · Captions: {captionsOn ? "EN (CC)" : "Hidden"}
              </span>
            </div>
          </div>

          <div className="academic-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#1C211E]">
              Lesson Summary &amp; Notes
            </h2>
            <p className="mt-1 text-sm text-[#4E5650]">{activeLesson.summary}</p>
            <div className="mt-4 whitespace-pre-wrap rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-4 font-mono-code text-xs leading-relaxed text-[#1C211E]">
              {activeLesson.notes_markdown}
            </div>
          </div>
        </section>

        {/* Right: AI Tutor / Notes / Q&A */}
        <aside className="order-2 lg:order-3 lg:col-span-4 xl:col-span-3 flex flex-col gap-3">
          <div className="grid grid-cols-3 rounded-xl border border-[#D3C9B7] bg-[#F3EDE2] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRightTab("ai")}
              className={`rounded-lg py-1.5 transition ${
                rightTab === "ai" ? "bg-[#1B4332] text-white" : "text-[#4E5650]"
              }`}
            >
              AI Tutor
            </button>
            <button
              type="button"
              onClick={() => setRightTab("notes")}
              className={`rounded-lg py-1.5 transition ${
                rightTab === "notes" ? "bg-[#1B4332] text-white" : "text-[#4E5650]"
              }`}
            >
              Resources
            </button>
            <button
              type="button"
              onClick={() => setRightTab("qa")}
              className={`rounded-lg py-1.5 transition ${
                rightTab === "qa" ? "bg-[#1B4332] text-white" : "text-[#4E5650]"
              }`}
            >
              Q&amp;A
            </button>
          </div>

          {rightTab === "ai" ? (
            <AiTutorPanel
              courseId={course.id}
              courseTitle={course.title}
              lessonId={activeLesson.id}
              mode="study"
            />
          ) : rightTab === "notes" ? (
            <div className="academic-card rounded-2xl p-5 text-xs space-y-3 text-[#4E5650]">
              <h3 className="font-display text-base font-semibold text-[#1C211E]">
                Attached References
              </h3>
              {activeLesson.resource_links.length === 0 ? (
                <p>No external files linked to this lesson yet.</p>
              ) : (
                <ul className="space-y-2">
                  {activeLesson.resource_links.map((r) => (
                    <li key={r.url}>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[#1B4332] underline"
                      >
                        {r.label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="academic-card rounded-2xl p-5 text-xs space-y-3 text-[#4E5650]">
              <div className="flex items-center gap-2 font-semibold text-[#1C211E]">
                <MessageSquareText className="h-4 w-4 text-[#1B4332]" />
                Course Q&amp;A Forum
              </div>
              <p>
                Ask peers and faculty for deeper clarification. Verified solutions earn a teacher-approved badge.
              </p>
              <Link href="/forum" className="btn-forest w-full py-2 text-xs">
                Open Question Forum
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
