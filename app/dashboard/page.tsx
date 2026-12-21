import Link from "next/link";
import { Award, Bot, BookOpen, Calendar, Receipt, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/lib/supabase/server";
import { getLiveClasses, getPublishedCourses } from "@/lib/data";
import { formatDate, formatDateTime, formatMoney } from "@/lib/utils";
import type { CertificateRecord, OrderRecord } from "@/lib/types";

export default async function DashboardPage() {
  const [{ supabase, user, profile }, { courses }, { sessions }] = await Promise.all([
    getSessionUser(),
    getPublishedCourses(),
    getLiveClasses(),
  ]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="academic-card rounded-3xl p-8 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-[#1B4332]" />
          <h1 className="font-display mt-4 text-3xl font-semibold text-[#1C211E]">
            Your Student Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#4E5650]">
            Sign in to resume your video lessons, track quiz scores, view GST invoices, download QR certificates, and check your daily AI Tutor quota.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login" className="btn-forest px-5 py-2.5 text-sm">Sign In</Link>
            <Link href="/signup" className="btn-outline px-5 py-2.5 text-sm">Try Module 1 Free</Link>
          </div>
        </div>
      </div>
    );
  }

  let enrolledIds: string[] = [];
  let orders: OrderRecord[] = [];
  let certificates: CertificateRecord[] = [];
  let aiUsedToday = 0;
  let activePlan: string | null = null;

  if (supabase) {
    const today = new Date().toISOString().slice(0, 10);
    const [enrRes, ordRes, certRes, aiRes, subRes] = await Promise.all([
      supabase.from("enrollments").select("course_id").eq("user_id", user.id),
      supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
      supabase.from("certificates").select("*").eq("user_id", user.id),
      supabase.from("ai_usage_daily").select("question_count").eq("user_id", user.id).eq("usage_date", today).maybeSingle(),
      supabase.from("subscriptions").select("plan_code").eq("user_id", user.id).eq("status", "active").gt("current_period_end", new Date().toISOString()).maybeSingle(),
    ]);
    enrolledIds = (enrRes.data ?? []).map((e) => e.course_id as string);
    orders = (ordRes.data ?? []) as OrderRecord[];
    certificates = (certRes.data ?? []) as CertificateRecord[];
    aiUsedToday = (aiRes.data?.question_count as number) ?? 0;
    activePlan = (subRes.data?.plan_code as string) ?? null;
  }

  const dailyLimit =
    profile?.ai_daily_limit_override || (activePlan ? 100 : 25);
  const myCourses = activePlan
    ? courses
    : courses.filter((c) => enrolledIds.includes(c.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Student Portal · {activePlan ? `All-Access (${activePlan})` : "Learner"}
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C211E]">
            Welcome back, {profile?.full_name || user.email}
          </h1>
        </div>
        {(profile?.role === "teacher" || profile?.role === "admin") && (
          <div className="flex gap-2">
            <Link href="/teacher" className="btn-outline px-4 py-2 text-xs">Teacher Console</Link>
            {profile?.role === "admin" && (
              <Link href="/admin" className="btn-forest px-4 py-2 text-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                Owner / Admin
              </Link>
            )}
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <BookOpen className="h-4 w-4 text-[#1B4332]" />
            Enrolled Courses
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {myCourses.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">
            Free Module 1 open on all {courses.length} courses
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Bot className="h-4 w-4 text-[#1B4332]" />
            Daily AI Tutor Quota
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {aiUsedToday} / {dailyLimit}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E4DDD0]">
            <div
              className="h-full rounded-full bg-[#1B4332]"
              style={{ width: `${Math.min(100, (aiUsedToday / dailyLimit) * 100)}%` }}
            />
          </div>
        </div>
        <div className="academic-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E5650]">
            <Award className="h-4 w-4 text-[#82561F]" />
            Certificates Issued
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {certificates.length}
          </div>
          <div className="mt-1 text-xs text-[#5A625C]">QR-verified PDF + LinkedIn</div>
        </div>
      </div>

      {/* Courses */}
      <section>
        <h2 className="font-display text-2xl font-semibold text-[#1C211E]">
          Continue learning
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(myCourses.length > 0 ? myCourses : courses.slice(0, 3)).map((c) => (
            <Link
              key={c.id}
              href={`/learn/${c.slug}`}
              className="academic-card academic-card-hover rounded-2xl p-5"
            >
              <div className="text-[11px] font-semibold text-[#82561F]">
                {myCourses.includes(c) ? "Enrolled" : "Module 1 Free Preview"}
              </div>
              <div className="font-display mt-1 text-lg font-semibold text-[#1C211E]">
                {c.title}
              </div>
              <p className="mt-1 text-xs text-[#4E5650] line-clamp-2">{c.subtitle}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Invoices */}
        <section className="academic-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <Receipt className="h-4 w-4 text-[#1B4332]" />
            Orders &amp; GST Invoices
          </div>
          {orders.length === 0 ? (
            <p className="mt-3 text-xs text-[#4E5650]">
              No paid orders yet.{" "}
              <Link href="/pricing" className="font-semibold text-[#1B4332] underline">
                Browse pricing &amp; bundles
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E4DDD0] text-xs">
              {orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="font-mono-code font-semibold text-[#1C211E]">
                      {o.invoice_number || "Pending"}
                    </div>
                    <div className="text-[#5A625C]">{formatDate(o.created_at)} · {o.status}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-[#1B4332]">
                      {formatMoney(o.total_minor, o.currency, { decimals: true })}
                    </div>
                    {o.status === "paid" && (
                      <Link href={`/dashboard/invoices/${o.id}`} className="text-[#1B4332] underline">
                        View Invoice
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Live Classes */}
        <section className="academic-card rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <Calendar className="h-4 w-4 text-[#1B4332]" />
            Upcoming Live Classes
          </div>
          <ul className="mt-3 divide-y divide-[#E4DDD0] text-xs">
            {sessions.slice(0, 3).map((s) => (
              <li key={s.id} className="py-2.5">
                <div className="font-semibold text-[#1C211E]">{s.title}</div>
                <div className="mt-0.5 text-[#5A625C]">
                  {formatDateTime(s.starts_at)} · {s.batch_name}
                </div>
              </li>
            ))}
          </ul>
          <Link href="/live-classes" className="mt-3 inline-block text-xs font-semibold text-[#1B4332] underline">
            Manage reservations &rarr;
          </Link>
        </section>
      </div>
    </div>
  );
}
