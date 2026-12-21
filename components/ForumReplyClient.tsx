"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import type { ForumReply } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function ForumReplyClient({
  threadId,
  initialReplies,
  canApprove,
}: {
  threadId: string;
  initialReplies: ForumReply[];
  canApprove: boolean;
}) {
  const [replies, setReplies] = useState(initialReplies);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function postReply(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/forum/${threadId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (res.status === 401) {
        window.location.href = `/login?next=/forum/${threadId}`;
        return;
      }
      const data = (await res.json()) as { reply?: ForumReply; error?: string };
      if (!res.ok || !data.reply) {
        setMsg(data.error || "Could not post reply.");
        return;
      }
      setReplies((prev) => [
        ...prev,
        {
          ...data.reply!,
          author_name: "You",
          author_role: canApprove ? "teacher" : "student",
        },
      ]);
      setBody("");
    } finally {
      setBusy(false);
    }
  }

  async function toggleApprove(replyId: string, approved: boolean) {
    const res = await fetch(`/api/forum/${threadId}/reply`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ replyId, approved }),
    });
    if (res.ok) {
      setReplies((prev) =>
        prev.map((r) => (r.id === replyId ? { ...r, is_teacher_approved: approved } : r))
      );
    }
  }

  return (
    <div className="space-y-4">
      {replies.map((r) => (
        <div
          key={r.id}
          className={`rounded-2xl border p-5 ${
            r.is_teacher_approved
              ? "border-[#1B4332] bg-[#E7EFEA]/55"
              : "border-[#E4DDD0] bg-[#FFFFFF]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <strong className="text-[#1C211E]">{r.author_name}</strong>
              <span className="rounded bg-[#F3EDE2] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#4E5650]">
                {r.author_role}
              </span>
              {r.is_teacher_approved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1B4332] px-2 py-0.5 text-[10px] font-semibold text-white">
                  <CheckCircle2 className="h-3 w-3" />
                  Approved Answer
                </span>
              )}
            </div>
            <span className="text-[#5A625C]">{formatDate(r.created_at)}</span>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#2D3430]">
            {r.body}
          </p>
          {canApprove && (
            <button
              type="button"
              onClick={() => toggleApprove(r.id, !r.is_teacher_approved)}
              className="mt-3 text-xs font-semibold text-[#1B4332] hover:underline"
            >
              {r.is_teacher_approved ? "Remove approval" : "Mark as Approved Answer"}
            </button>
          )}
        </div>
      ))}

      <form onSubmit={postReply} className="academic-card rounded-2xl p-5 space-y-3">
        <label className="block text-xs font-semibold text-[#1C211E]">Add a reply</label>
        <textarea
          required
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share a solution, example query, or clarification…"
          className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
        />
        <button type="submit" disabled={busy} className="btn-forest px-4 py-2 text-xs">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Post Reply
        </button>
        {msg && <p className="text-xs text-[#7A271A]">{msg}</p>}
      </form>
    </div>
  );
}
