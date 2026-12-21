"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Sparkles, UploadCloud, Video } from "lucide-react";
import type { Course } from "@/lib/types";

export function TeacherConsoleClient({ courses }: { courses: Course[] }) {
  const [bunnyTitle, setBunnyTitle] = useState("");
  const [bunnyResult, setBunnyResult] = useState<string | null>(null);

  const [classCourseId, setClassCourseId] = useState(courses[0]?.id || "");
  const [classTitle, setClassTitle] = useState("");
  const [classBatch, setClassBatch] = useState("Cohort 12 · Sat Batch");
  const [classStart, setClassStart] = useState("");
  const [classMsg, setClassMsg] = useState<string | null>(null);

  const [lessonIdToIndex, setLessonIdToIndex] = useState("");
  const [indexMsg, setIndexMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function initBunnyUpload(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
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
          ? `Created Bunny Stream video GUID: ${data.guid}. Use signed TUS upload credentials to push MP4.`
          : data.error || "Bunny creation failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function scheduleZoomClass(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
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
          durationMinutes: 90,
          capacity: 100,
        }),
      });
      const data = (await res.json()) as { zoomCreated?: boolean; error?: string };
      setClassMsg(
        res.ok
          ? data.zoomCreated
            ? "Scheduled in Supabase & created Zoom Pro meeting!"
            : "Scheduled in Supabase (add Zoom S2S OAuth keys to auto-create Zoom rooms)."
          : data.error || "Scheduling failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function indexLessonForAi(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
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
          ? `Embedded ${data.chunkCount} chunks into Supabase pgvector!`
          : data.error || "Indexing failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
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
        <button type="submit" disabled={busy} className="btn-forest w-full py-2.5 text-xs">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Create Signed Video Slot
        </button>
        {bunnyResult && <p className="text-xs text-[#1B4332]">{bunnyResult}</p>}
      </form>

      <form onSubmit={scheduleZoomClass} className="academic-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
          <Video className="h-4 w-4 text-[#1B4332]" />
          Schedule Zoom Pro Batch
        </div>
        <select
          value={classCourseId}
          onChange={(e) => setClassCourseId(e.target.value)}
          className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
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
        <button type="submit" disabled={busy} className="btn-forest w-full py-2.5 text-xs">
          Create Live Batch
        </button>
        {classMsg && <p className="text-xs text-[#1B4332]">{classMsg}</p>}
      </form>

      <form onSubmit={indexLessonForAi} className="academic-card rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
          <Sparkles className="h-4 w-4 text-[#82561F]" />
          Index Lesson into AI Tutor
        </div>
        <p className="text-xs text-[#4E5650]">
          Chunks lesson notes &amp; stores 768-dim <code className="font-mono-code">gemini-embedding-001</code> vectors in Supabase pgvector.
        </p>
        <input
          type="text"
          required
          value={lessonIdToIndex}
          onChange={(e) => setLessonIdToIndex(e.target.value)}
          placeholder="Lesson UUID (e.g. 44444444-...)"
          className="font-mono-code w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs"
        />
        <button type="submit" disabled={busy} className="btn-outline w-full py-2.5 text-xs">
          Chunk &amp; Embed Lesson
        </button>
        {indexMsg && <p className="text-xs text-[#1B4332]">{indexMsg}</p>}
      </form>
    </div>
  );
}
