"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, MessageSquareText, Plus, Search, X } from "lucide-react";
import type { Course, ForumThread } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function ForumClient({
  initialThreads,
  courses,
}: {
  initialThreads: ForumThread[];
  courses: Pick<Course, "id" | "title">[];
}) {
  const [threads, setThreads] = useState(initialThreads);
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = threads.filter((thread) =>
    [thread.title, thread.body, thread.course_title, ...thread.tags]
      .some((value) => value?.toLowerCase().includes(query))
  );
  const [showForm, setShowForm] = useState(false);
  const [courseId, setCourseId] = useState(courses[0]?.id || "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function createThread(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, title, body }),
      });
      if (res.status === 401) {
        window.location.href = "/login?next=/forum";
        return;
      }
      const data = (await res.json()) as { thread?: ForumThread; error?: string };
      if (!res.ok || !data.thread) {
        setMsg(data.error || "Unable to post question.");
        return;
      }
      setThreads((prev) => [
        {
          ...data.thread!,
          author_name: "You",
          author_role: "student",
          course_title: courses.find((c) => c.id === courseId)?.title,
        },
        ...prev,
      ]);
      setTitle("");
      setSearch("");
      setBody("");
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="relative w-full sm:max-w-md">
          <span className="sr-only">Search questions</span>
          <Search size={18} className="absolute top-3 left-4 text-sage" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Search questions or courses…"
            className="h-11 w-full rounded-lg border border-rule-strong bg-white pr-4 pl-11" />
        </label>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          aria-expanded={showForm}
          className="btn-forest px-5 py-3 text-sm"
        >
          {showForm ? <><X size={16} /> Close form</> : <><Plus size={16} /> Ask a question</>}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createThread} className="academic-card rounded-2xl p-6 space-y-3">
          <select
            aria-label="Course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-sm"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            aria-label="Question title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summarize your technical question…"
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3.5 py-2.5 text-sm"
          />
          <textarea
            aria-label="Question details"
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Include error messages, SQL snippets, or lesson timestamp…"
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3.5 py-2.5 text-sm"
          />
          <div className="flex items-center gap-2">
            <button type="submit" disabled={busy} className="btn-forest px-4 py-2 text-xs">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Post Question
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline px-4 py-2 text-xs">
              Cancel
            </button>
          </div>
          {msg && <p className="text-xs text-[#7A271A]">{msg}</p>}
        </form>
      )}

      <div className="space-y-3">
        {matches.length === 0 && (
          <p role="status" className="academic-card rounded-2xl p-8 text-center text-ink-muted">
            {query ? "No matching questions. Try another search." : "There are no questions yet."}
          </p>
        )}
        {matches.map((t) => (
          <Link
            key={t.id}
            href={`/forum/${t.id}`}
            className="academic-card academic-card-hover block rounded-2xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#406B58]">
                {t.course_title || "General Course"}
              </span>
              <div className="flex items-center gap-2">
                {t.is_resolved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E7EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                    <CheckCircle2 className="h-3 w-3" />
                    Teacher Approved
                  </span>
                )}
                <span className="text-[#5A625C]">{formatDate(t.created_at)}</span>
              </div>
            </div>
            <h2 className="font-display mt-2 text-xl font-semibold text-[#1C211E]">
              {t.title}
            </h2>
            <p className="mt-1 line-clamp-2 text-sm text-[#4E5650]">{t.body}</p>
            <div className="mt-3 flex items-center gap-4 text-xs text-[#5A625C]">
              <span>By {t.author_name}</span>
              <span className="inline-flex items-center gap-1">
                <MessageSquareText className="h-3.5 w-3.5" />
                {t.reply_count} replies
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
