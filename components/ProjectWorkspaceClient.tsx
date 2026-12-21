"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CheckCircle2, FileUp, Loader2, Users } from "lucide-react";
import type { ProjectBrief, ProjectSubmission } from "@/lib/types";

export function ProjectWorkspaceClient({
  courseId,
  courseSlug,
  courseTitle,
  project,
  peerSubmissions,
}: {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  project: ProjectBrief;
  peerSubmissions: ProjectSubmission[];
}) {
  const [repoUrl, setRepoUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Peer review state
  const [activePeerId, setActivePeerId] = useState<string>(peerSubmissions[0]?.id || "");
  const [rating, setRating] = useState(4);
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [peerMsg, setPeerMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.set("courseId", courseId);
      fd.set("repoUrl", repoUrl);
      fd.set("summary", summary);
      if (file) fd.set("file", file);
      const res = await fetch(`/api/projects/${project.id}/submit`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMsg({ kind: "err", text: data.error || "Could not submit project." });
        return;
      }
      setMsg({
        kind: "ok",
        text: "Project submitted to faculty grading queue and peer review pool!",
      });
      setRepoUrl("");
      setSummary("");
      setFile(null);
    } catch {
      setMsg({ kind: "err", text: "Network error uploading project." });
    } finally {
      setBusy(false);
    }
  }

  async function handlePeerReview(e: FormEvent) {
    e.preventDefault();
    if (!activePeerId) return;
    setPeerMsg(null);
    const res = await fetch(`/api/projects/submissions/${activePeerId}/peer-review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, strengths, improvements }),
    });
    const data = (await res.json()) as { error?: string };
    setPeerMsg(res.ok ? "Peer review recorded!" : data.error || "Unable to save peer review.");
    if (res.ok) {
      setStrengths("");
      setImprovements("");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <Link
          href={`/learn/${courseSlug}`}
          className="text-xs font-semibold text-[#406B58] hover:text-[#1B4332]"
        >
          &larr; Back to {courseTitle} Studio
        </Link>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
          {project.title}
        </h1>
        <p className="mt-1 text-xs text-[#5A625C]">
          Pass mark: {project.pass_score_points}/100 · Max upload: {project.max_file_mb} MB (Cloudflare R2) · {project.peer_reviews_required} peer reviews
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="academic-card rounded-2xl p-6">
            <h2 className="font-display text-xl font-semibold text-[#1C211E]">Project Brief</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#4E5650]">
              {project.brief_markdown}
            </p>
            <h3 className="mt-5 text-xs font-bold tracking-[0.12em] text-[#1B4332] uppercase">
              Deliverables
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-[#4E5650]">
              {project.deliverables.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={handleSubmit} className="academic-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1C211E]">
              Submit Your Capstone
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#1C211E]">
                Git Repository URL (optional)
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/magtan-rag-tutor"
                className="mt-1.5 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C211E]">
                Implementation Summary
              </label>
              <textarea
                required
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe your chunking window, quiz_hint guardrails, and cost table…"
                className="mt-1.5 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1C211E]">
                Report PDF / Archive (stored in Cloudflare R2, max {project.max_file_mb} MB)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C8BEAC] bg-[#FAF8F3] p-4 text-xs font-medium text-[#4E5650] hover:border-[#1B4332]">
                <FileUp className="h-4 w-4 text-[#1B4332]" />
                <span>{file ? `${file.name} (${Math.round(file.size / 1024)} KB)` : "Choose PDF, ZIP, MD, TXT, PNG, or JPG"}</span>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.zip,.md,.txt,.png,.jpg"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>

            <button type="submit" disabled={busy} className="btn-forest px-5 py-2.5 text-sm">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Submit for Grading</span>
            </button>

            {msg && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  msg.kind === "ok"
                    ? "border-[#B7D4C3] bg-[#E7EFEA] text-[#1B4332]"
                    : "border-[#E6C7C2] bg-[#FBF2F0] text-[#7A271A]"
                }`}
              >
                {msg.text}
              </p>
            )}
          </form>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <div className="academic-card rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#1C211E]">
              Faculty Grading Rubric (100 pts)
            </h2>
            <ul className="mt-4 space-y-3">
              {project.rubric.map((r) => (
                <li key={r.id} className="rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1C211E]">
                    <span>{r.label}</span>
                    <span className="font-mono-code text-[#1B4332]">{r.max_points} pts</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4E5650]">{r.description}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="academic-card rounded-2xl p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
              <Users className="h-4 w-4 text-[#1B4332]" />
              Peer Review Queue
            </div>
            {peerSubmissions.length === 0 ? (
              <p className="mt-2 text-xs text-[#4E5650]">
                Once fellow cohort learners submit projects in Supabase, their submissions appear here for constructive peer review.
              </p>
            ) : (
              <form onSubmit={handlePeerReview} className="mt-4 space-y-3 text-xs">
                <select
                  value={activePeerId}
                  onChange={(e) => setActivePeerId(e.target.value)}
                  className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2"
                >
                  {peerSubmissions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.student_name || "Classmate"} — {s.summary.slice(0, 40)}…
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Rating (1–5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-16 rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2 py-1 text-center"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  placeholder="What stood out positively?"
                  className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2"
                />
                <textarea
                  required
                  rows={2}
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                  placeholder="Concrete suggestions to improve"
                  className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2"
                />
                <button type="submit" className="btn-outline w-full py-2 text-xs">
                  Post Peer Review
                </button>
                {peerMsg && <p className="text-[#1B4332]">{peerMsg}</p>}
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
