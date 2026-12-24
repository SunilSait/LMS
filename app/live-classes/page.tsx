import { CalendarDays, PlayCircle } from "lucide-react";
import { getLiveClasses } from "@/lib/data";
import { LiveClassCard } from "@/components/LiveClassCard";

export default async function LiveClassesPage() {
  const { sessions } = await getLiveClasses();
  const upcoming = sessions.filter((s) => s.status === "scheduled" || s.status === "live");
  const replays = sessions.filter((s) => s.status === "replay_ready");

  return (
    <>
      <section className="academy-hero">
        <div className="site-width grid items-center gap-8 py-10 md:grid-cols-2 md:gap-12 lg:py-12">
          <div>
            <p className="eyebrow">Live classes</p>
            <h1 className="section-title mt-4 lg:text-5xl">Code with your instructors</h1>
            <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
              Join a live lab on Google Meet or Zoom, ask questions as you code and catch up with recorded sessions.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#schedule" className="btn-forest px-4 py-3 text-sm">
                <CalendarDays size={17} /> Schedule ({upcoming.length})
              </a>
              {replays.length > 0 && (
                <a href="#replays" className="btn-outline border-forest bg-transparent px-4 py-3 text-sm">
                  <PlayCircle size={17} /> Replays ({replays.length})
                </a>
              )}
            </div>
          </div>
          <img src="/images/live-cohort-banner.jpg" alt="A microphone and laptop ready for a live coding class"
            className="aspect-[2.1] w-full rounded-2xl object-cover object-right md:aspect-[1.8]" />
        </div>
      </section>
      <div className="site-width py-12 sm:pb-16">
        <section id="schedule" className="scroll-mt-24">
          <h2 className="section-title">Upcoming sessions</h2>
          {upcoming.length === 0 && <p className="mt-3 text-ink-muted">No new classes are scheduled yet.</p>}
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((session) => <LiveClassCard key={session.id} session={session} />)}
          </div>
        </section>
        {replays.length > 0 && (
          <section id="replays" className="mt-14 scroll-mt-24">
            <h2 className="section-title">Class replays</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {replays.map((session) => <LiveClassCard key={session.id} session={session} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
