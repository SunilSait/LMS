import { BellRing, PlayCircle, Users, Video } from "lucide-react";
import { getLiveClasses } from "@/lib/data";
import { LiveClassCard } from "@/components/LiveClassCard";

export default async function LiveClassesPage() {
  const { sessions } = await getLiveClasses();
  const upcoming = sessions.filter((s) => s.status !== "replay_ready");
  const replays = sessions.filter((s) => s.status === "replay_ready");

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 grid items-end gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Live Cohorts · Google Meet
          </div>
          <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight text-[#1C211E]">
            Scheduled batches, reminders &amp; replays
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4E5650]">
            Free browser-based Google Meet live batches for up to 100 learners (60-min sessions, zero install), with optional Zoom Pro upgrade for longer classes and automated cloud recording transfers.
          </p>
        </div>

        <div className="academic-card grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4 lg:col-span-5">
          <div className="rounded-xl bg-[#FAF8F3] p-3">
            <Video className="h-4 w-4 text-[#1B4332]" />
            <div className="font-display mt-1.5 text-xl font-semibold text-[#1C211E]">
              {upcoming.length}
            </div>
            <div className="text-[11px] font-medium text-[#5A625C]">Upcoming</div>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] p-3">
            <PlayCircle className="h-4 w-4 text-[#1B4332]" />
            <div className="font-display mt-1.5 text-xl font-semibold text-[#1C211E]">
              {replays.length}
            </div>
            <div className="text-[11px] font-medium text-[#5A625C]">Replays</div>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] p-3">
            <Users className="h-4 w-4 text-[#82561F]" />
            <div className="font-display mt-1.5 text-xl font-semibold text-[#1C211E]">
              100
            </div>
            <div className="text-[11px] font-medium text-[#5A625C]">Seats/Room</div>
          </div>
          <div className="rounded-xl bg-[#FAF8F3] p-3">
            <BellRing className="h-4 w-4 text-[#82561F]" />
            <div className="font-display mt-1.5 text-xl font-semibold text-[#1C211E]">
              24h/1h
            </div>
            <div className="text-[11px] font-medium text-[#5A625C]">Reminders</div>
          </div>
        </div>
      </div>

      <div className="academic-card relative mb-10 overflow-hidden rounded-2xl">
        <img
          src="/images/live-cohort-banner.jpg"
          alt="MAGTAN Academy live faculty broadcast desk"
          className="h-56 w-full object-cover object-center sm:h-64"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#132C21]/90 via-[#1B4332]/55 to-transparent"
        />
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:justify-center sm:p-10">
          <span className="w-fit rounded-full bg-[#F6EFE2] px-3 py-0.5 text-[11px] font-semibold tracking-wide text-[#82561F]">
            Interactive Weekend Labs
          </span>
          <h2 className="font-display mt-3 max-w-md text-2xl font-semibold text-[#FAF8F3] sm:text-3xl">
            Build live alongside principal engineers.
          </h2>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[#DCEBE3] sm:text-sm">
            Zero-install Google Meet sessions with Q&amp;A clinics, code walkthroughs, and replay archives right inside your dashboard.
          </p>
        </div>
      </div>

      <section>
        <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
          Upcoming live sessions
        </h2>
        <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((session) => (
            <LiveClassCard key={session.id} session={session} />
          ))}
        </div>
      </section>

      {replays.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
            Recorded replay archive
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {replays.map((session) => (
              <LiveClassCard key={session.id} session={session} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
