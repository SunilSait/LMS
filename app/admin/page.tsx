import Link from "next/link";
import { Activity, DollarSign, Layers, ShieldCheck, Users } from "lucide-react";
import { getAllServicesHealth } from "@/lib/env";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { getPublishedCourses } from "@/lib/data";

const PLAN_COST_BANDS = [
  { tier: "Launch", hosting: "$5", db: "$25", video: "$13", live: "$17", emailFiles: "$0–5", ai: "$5", total: "$65–70/mo" },
  { tier: "Growing", hosting: "$5–15", db: "$25–75", video: "$62", live: "$17–67", emailFiles: "$20–30", ai: "$32", total: "$161–281/mo" },
  { tier: "Large", hosting: "$15–40", db: "$100–300", video: "$306", live: "$200–500", emailFiles: "$60–135", ai: "$126", total: "$807–1,407/mo" },
];

export default async function AdminPage() {
  const [{ profile }, services, { courses }] = await Promise.all([
    getSessionUser(),
    getAllServicesHealth(),
    getPublishedCourses(),
  ]);
  const configuredCount = services.filter((s) => s.configured).length;
  const isAdmin = hasRole(profile, ["admin"]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Owner / Admin Console
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C211E]">
            Full control: prices, publishing, payments &amp; certificates
          </h1>
        </div>
        <Link href="/admin/integrations" className="btn-forest px-4 py-2 text-xs">
          <Activity className="h-3.5 w-3.5" />
          Live Integrations ({configuredCount}/{services.length})
        </Link>
      </div>

      {!isAdmin && (
        <div className="rounded-xl border border-[#E8D7BC] bg-[#F6EFE2] px-4 py-3 text-xs text-[#7A511D]">
          Sign in with an <strong>admin</strong> profile in Supabase to publish courses, override AI daily limits, issue/revoke certificates, and view live revenue.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Layers className="h-4 w-4 text-[#1B4332]" /> Published Courses
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">{courses.length}</div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Activity className="h-4 w-4 text-[#1B4332]" /> Connected Services
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {configuredCount} / {services.length}
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <DollarSign className="h-4 w-4 text-[#82561F]" /> Payment Rail
          </div>
          <div className="font-display mt-2 text-xl font-semibold text-[#1C211E]">Razorpay + GST</div>
          <div className="mt-1 text-xs text-[#5A625C]">~2% + GST India · up to 3% intl</div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Users className="h-4 w-4 text-[#1B4332]" /> AI Daily Caps
          </div>
          <div className="font-display mt-2 text-xl font-semibold text-[#1C211E]">25 / 100 / day</div>
          <div className="mt-1 text-xs text-[#5A625C]">Atomic Postgres RPC</div>
        </div>
      </div>

      {/* Cost Planning Bands from Project Plan PDF */}
      <section className="academic-card overflow-hidden rounded-2xl">
        <div className="border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1C211E]">
              Monthly Running Cost Model (from MAGTAN Plan)
            </h2>
            <p className="text-xs text-[#4E5650]">
              Planning estimates for Launch (1,000 min video / 5k AI Qs), Growing (3,000 min / 30k Qs), and Large (10,000 min / 120k Qs).
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4DDD0] text-left text-xs text-[#5A625C]">
                <th className="px-6 py-3">Tier</th>
                <th className="px-4 py-3">Workers</th>
                <th className="px-4 py-3">Supabase</th>
                <th className="px-4 py-3">Bunny Video</th>
                <th className="px-4 py-3">Zoom Pro</th>
                <th className="px-4 py-3">Resend + R2</th>
                <th className="px-4 py-3">Gemini AI</th>
                <th className="px-6 py-3 text-right">Est. Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD0]">
              {PLAN_COST_BANDS.map((row) => (
                <tr key={row.tier}>
                  <td className="px-6 py-3.5 font-semibold text-[#1C211E]">{row.tier}</td>
                  <td className="px-4 py-3.5 font-mono-code text-xs">{row.hosting}</td>
                  <td className="px-4 py-3.5 font-mono-code text-xs">{row.db}</td>
                  <td className="px-4 py-3.5 font-mono-code text-xs">{row.video}</td>
                  <td className="px-4 py-3.5 font-mono-code text-xs">{row.live}</td>
                  <td className="px-4 py-3.5 font-mono-code text-xs">{row.emailFiles}</td>
                  <td className="px-4 py-3.5 font-mono-code text-xs">{row.ai}</td>
                  <td className="px-6 py-3.5 text-right font-mono-code font-bold text-[#1B4332]">
                    {row.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
