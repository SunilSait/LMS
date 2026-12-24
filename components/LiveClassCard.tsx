"use client";

import { useState } from "react";
import { Calendar, Clock, Loader2, PlayCircle, Users, Video } from "lucide-react";
import type { LiveClassSession } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";

export function LiveClassCard({ session }: { session: LiveClassSession }) {
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [joinUrl, setJoinUrl] = useState<string | null>(session.zoom_join_url);

  const isReplay = session.status === "replay_ready";
  const isMeet = Boolean(joinUrl?.includes("meet.google.com")) || !session.zoom_meeting_id;

  async function reserveSeat() {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/live-classes/${session.id}/register`, {
        method: "POST",
      });
      if (res.status === 401) {
        window.location.href = `/login?next=/live-classes`;
        return;
      }
      const data = (await res.json()) as {
        registered?: boolean;
        joinUrl?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setStatusMsg({ kind: "err", text: data.error || "Could not reserve seat." });
        return;
      }
      setJoinUrl(data.joinUrl ?? null);
      setStatusMsg({
        kind: "ok",
        text: isMeet
          ? "Seat reserved! Automatic 24h & 1h Google Meet reminders queued via Inngest & Resend."
          : "Seat reserved! Automatic 24h & 1h Zoom reminders queued via Inngest & Resend.",
      });
    } catch {
      setStatusMsg({ kind: "err", text: "Network error while registering." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="academic-card flex flex-col rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#82561F]">
          {session.batch_name}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            isReplay
              ? "bg-[#E7EFEA] text-[#1B4332]"
              : "bg-[#1B4332] text-[#FAF8F3]"
          }`}
        >
          {isReplay ? "Replay Ready" : isMeet ? "Scheduled · Google Meet" : "Scheduled · Zoom Pro"}
        </span>
      </div>

      <h3 className="font-display mt-3 text-xl font-semibold text-[#1C211E]">
        {session.title}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[#4E5650]">
        {session.description}
      </p>

      <div className="mt-4 space-y-1.5 border-y border-[#E4DDD0] py-3 text-xs text-[#4E5650]">
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-[#1B4332]" />
          <span>{formatDateTime(session.starts_at)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#1B4332]" />
          <span>{session.duration_minutes} minutes · {session.instructor_name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-[#1B4332]" />
          <span>
            {session.registered_count} / {session.capacity} seats filled
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {isReplay ? (
          <Link
            href={session.course_slug ? `/learn/${session.course_slug}` : "/courses"}
            className="btn-outline w-full py-2.5 text-sm"
          >
            <PlayCircle className="h-4 w-4 text-[#1B4332]" />
            Watch Recorded Replay
          </Link>
        ) : (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={reserveSeat}
              className="btn-forest w-full py-2.5 text-sm"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4" />
              )}
              <span>{busy ? "Reserving…" : "Reserve Seat & Reminders"}</span>
            </button>
            {joinUrl && (
              <a
                href={joinUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-outline w-full py-2 text-xs"
              >
                {isMeet ? "Join Google Meet" : "Open Zoom Meeting Link"}
              </a>
            )}
          </>
        )}

        {statusMsg && (
          <p
            className={`rounded-lg border px-3 py-2 text-xs ${
              statusMsg.kind === "ok"
                ? "border-[#B7D4C3] bg-[#E7EFEA] text-[#1B4332]"
                : "border-[#E6C7C2] bg-[#FBF2F0] text-[#7A271A]"
            }`}
          >
            {statusMsg.text}
          </p>
        )}
      </div>
    </div>
  );
}
