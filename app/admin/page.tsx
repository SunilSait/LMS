import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  CreditCard,
  Layers,
  Receipt,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getAllServicesHealth } from "@/lib/env";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { getPublishedCourses } from "@/lib/data";
import { FALLBACK_CERTIFICATES } from "@/lib/catalog-fallback";
import { AdminConsoleClient } from "@/components/AdminConsoleClient";
import { formatDate, formatMoney } from "@/lib/utils";
import type { CertificateRecord, Course, OrderRecord, Profile } from "@/lib/types";

const PLAN_COST_BANDS = [
  { tier: "Launch", hosting: "$5", db: "$25", video: "$13", live: "$17", emailFiles: "$0–5", ai: "$5", total: "$65–70/mo" },
  { tier: "Growing", hosting: "$5–15", db: "$25–75", video: "$62", live: "$17–67", emailFiles: "$20–30", ai: "$32", total: "$161–281/mo" },
  { tier: "Large", hosting: "$15–40", db: "$100–300", video: "$306", live: "$200–500", emailFiles: "$60–135", ai: "$126", total: "$807–1,407/mo" },
];

const PRE_LAUNCH_CHECKLIST = [
  {
    title: "Budget & launch timeline",
    note: "Confirm development milestones, faculty onboarding date, and target Cohort 01 launch.",
    done: false,
  },
  {
    title: "Legal, DPDP Act & GST invoices",
    note: "Privacy policy, Terms, Refund policy published. Update MAGTAN_GSTIN in .env before live billing.",
    done: true,
  },
  {
    title: "Video safety & private signed links",
    note: "Bunny Stream SHA-256 expiring embed URLs reduce link sharing (screen recording cannot be blocked).",
    done: true,
  },
  {
    title: "Zoom 10 GB cloud recording offload",
    note: "Webhook /api/webhooks/zoom triggers Inngest transfer directly into Bunny Stream.",
    done: true,
  },
  {
    title: "Backups, support & AI quality review",
    note: "Assign database restore owner, student support inbox, and spot-check Gemini tutor responses.",
    done: false,
  },
];

export default async function AdminPage() {
  const [{ supabase, profile }, services, { courses: publicCourses }] = await Promise.all([
    getSessionUser(),
    getAllServicesHealth(),
    getPublishedCourses(),
  ]);
  const configuredCount = services.filter((s) => s.configured).length;
  const isAdmin = hasRole(profile, ["admin"]);

  let allCourses: Course[] = publicCourses;
  let profiles: Profile[] = [];
  let orders: OrderRecord[] = [];
  let certificates: CertificateRecord[] = FALLBACK_CERTIFICATES;

  if (supabase && isAdmin) {
    const [cRes, pRes, oRes, certRes] = await Promise.all([
      supabase.from("courses").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(20),
      supabase.from("certificates").select("*").order("issued_at", { ascending: false }).limit(20),
    ]);
    if (cRes.data?.length) allCourses = cRes.data as Course[];
    if (pRes.data?.length) profiles = pRes.data as Profile[];
    if (oRes.data?.length) orders = oRes.data as OrderRecord[];
    if (certRes.data?.length) certificates = certRes.data as CertificateRecord[];
  } else if (supabase) {
    const { data: certRows } = await supabase
      .from("certificates")
      .select("*")
      .order("issued_at", { ascending: false })
      .limit(10);
    if (certRows?.length) certificates = certRows as CertificateRecord[];
  }

  const paidRevenueInr = orders
    .filter((o) => o.status === "paid" && o.currency === "INR")
    .reduce((sum, o) => sum + o.total_minor, 0);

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
        <div className="flex flex-wrap gap-2">
          <Link href="/teacher" className="btn-outline px-4 py-2 text-xs">
            Faculty Workbench
          </Link>
          <Link href="/admin/integrations" className="btn-forest px-4 py-2 text-xs">
            <Activity className="h-3.5 w-3.5" />
            Live Integrations ({configuredCount}/{services.length})
          </Link>
        </div>
      </div>

      {!isAdmin && (
        <div className="rounded-xl border border-[#E8D7BC] bg-[#F6EFE2] px-4 py-3 text-xs text-[#7A511D]">
          Sign in with an <strong>admin</strong> profile in Supabase to publish courses, update INR prices, change user roles, issue/revoke certificates, and view live Razorpay revenue.
        </div>
      )}

      {/* Owner KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <CreditCard className="h-4 w-4 text-[#82561F]" /> Gross Revenue (INR)
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {formatMoney(paidRevenueInr, "INR")}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            {orders.filter((o) => o.status === "paid").length} paid orders · Razorpay + GST
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Layers className="h-4 w-4 text-[#1B4332]" /> Courses Managed
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {allCourses.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            {allCourses.filter((c) => c.status === "published").length} published ·{" "}
            {allCourses.filter((c) => c.status === "draft").length} draft
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Users className="h-4 w-4 text-[#1B4332]" /> Users &amp; AI Caps
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {profiles.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">Default caps: 25 / 100 Qs/day</div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Activity className="h-4 w-4 text-[#1B4332]" /> Connected Services
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {configuredCount} / {services.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            <Link href="/admin/integrations" className="text-[#1B4332] underline">
              Inspect health &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Live Management Panels (Courses, Users, Certificates) */}
      <AdminConsoleClient
        initialCourses={allCourses}
        initialProfiles={profiles}
        initialCertificates={certificates}
      />

      {/* Razorpay Orders & GST Invoices */}
      <section className="academic-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#1B4332]" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                Payments, Razorpay References &amp; GST Invoices
              </h2>
              <p className="text-xs text-[#4E5650]">
                Authoritative server-verified UPI / card / netbanking orders with SAC 999293 tax invoices.
              </p>
            </div>
          </div>
          <span className="font-mono-code text-xs text-[#5A625C]">
            ~2% + GST India · up to 3% intl
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="p-6 text-xs text-[#4E5650]">
            No Razorpay orders recorded yet. Add your Razorpay Test Mode keys in{" "}
            <code className="font-mono-code">.env.local</code> to run live UPI/card checkout demos and automatically generate GST invoice numbers (<code className="font-mono-code">MAG/2026-27/00001</code>).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4DDD0] text-left text-[#5A625C]">
                  <th className="px-6 py-3">Invoice</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Razorpay ID</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Total (incl. GST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD0]">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="font-mono-code px-6 py-3 font-semibold text-[#1B4332]">
                      <Link href={`/dashboard/invoices/${o.id}`} className="hover:underline">
                        {o.invoice_number || "PENDING"}
                      </Link>
                    </td>
                    <td className="px-3 py-3 capitalize">{o.purchase_type.replaceAll("_", " ")}</td>
                    <td className="font-mono-code px-3 py-3 text-[#5A625C]">
                      {o.razorpay_payment_id || o.razorpay_order_id || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          o.status === "paid"
                            ? "bg-[#E7EFEA] text-[#1B4332]"
                            : "bg-[#F6EFE2] text-[#82561F]"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[#5A625C]">{formatDate(o.created_at)}</td>
                    <td className="font-mono-code px-6 py-3 text-right font-semibold text-[#1C211E]">
                      {formatMoney(o.total_minor, o.currency, { decimals: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cost Planning Bands + Pre-Launch Checklist */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="academic-card overflow-hidden rounded-2xl lg:col-span-8">
          <div className="border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                Monthly Running Cost Model (from MAGTAN Plan)
              </h2>
              <p className="text-xs text-[#4E5650]">
                Launch (1k min / 5k AI Qs) · Growing (3k min / 30k Qs) · Large (10k min / 120k Qs).
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4DDD0] text-left text-[#5A625C]">
                  <th className="px-5 py-3">Tier</th>
                  <th className="px-3 py-3">Workers</th>
                  <th className="px-3 py-3">Supabase</th>
                  <th className="px-3 py-3">Bunny</th>
                  <th className="px-3 py-3">Zoom</th>
                  <th className="px-3 py-3">R2+Email</th>
                  <th className="px-3 py-3">Gemini</th>
                  <th className="px-5 py-3 text-right">Est. Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DDD0]">
                {PLAN_COST_BANDS.map((row) => (
                  <tr key={row.tier}>
                    <td className="px-5 py-3.5 font-semibold text-[#1C211E]">{row.tier}</td>
                    <td className="px-3 py-3.5 font-mono-code">{row.hosting}</td>
                    <td className="px-3 py-3.5 font-mono-code">{row.db}</td>
                    <td className="px-3 py-3.5 font-mono-code">{row.video}</td>
                    <td className="px-3 py-3.5 font-mono-code">{row.live}</td>
                    <td className="px-3 py-3.5 font-mono-code">{row.emailFiles}</td>
                    <td className="px-3 py-3.5 font-mono-code">{row.ai}</td>
                    <td className="px-5 py-3.5 text-right font-mono-code font-bold text-[#1B4332]">
                      {row.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="academic-card rounded-2xl p-6 space-y-3 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-[#1C211E]">
            Pre-Launch Readiness (Plan §6)
          </h2>
          <ul className="space-y-2.5 text-xs">
            {PRE_LAUNCH_CHECKLIST.map((item) => (
              <li
                key={item.title}
                className="flex items-start gap-2.5 rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-3"
              >
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    item.done ? "text-[#1B4332]" : "text-[#82561F]"
                  }`}
                />
                <div>
                  <div className="font-semibold text-[#1C211E]">{item.title}</div>
                  <p className="mt-0.5 text-[#5A625C] leading-snug">{item.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
