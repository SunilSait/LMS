"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Award, CheckCircle2, ExternalLink, Loader2, Save, Users } from "lucide-react";
import type { CertificateRecord, Course, CourseStatus, Profile, UserRole } from "@/lib/types";
import { formatDate, formatMoney } from "@/lib/utils";

export function AdminConsoleClient({
  initialCourses,
  initialProfiles,
  initialCertificates,
}: {
  initialCourses: Course[];
  initialProfiles: Profile[];
  initialCertificates: CertificateRecord[];
}) {
  const [courses, setCourses] = useState(initialCourses);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialCourses.map((c) => [c.id, String(Math.round(c.price_inr / 100))]))
  );
  const [courseNotice, setCourseNotice] = useState<Record<string, string>>({});

  const [profiles, setProfiles] = useState(initialProfiles);
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      initialProfiles.map((p) => [p.id, p.ai_daily_limit_override ? String(p.ai_daily_limit_override) : ""])
    )
  );
  const [userNotice, setUserNotice] = useState<Record<string, string>>({});

  const [certificates, setCertificates] = useState(initialCertificates);
  const [certUserId, setCertUserId] = useState(initialProfiles[0]?.id || "");
  const [certCourseId, setCertCourseId] = useState(initialCourses[0]?.id || "");
  const [certGrade, setCertGrade] = useState("Pass with Distinction");
  const [certNotice, setCertNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function updateCourse(
    courseId: string,
    patch: { status?: CourseStatus; priceInr?: number; priceUsd?: number; isFeatured?: boolean }
  ) {
    setBusyId(`course-${courseId}`);
    setCourseNotice((prev) => ({ ...prev, [courseId]: "" }));
    try {
      const res = await fetch("/api/admin/courses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, ...patch }),
      });
      const data = (await res.json()) as { course?: Course; error?: string };
      if (!res.ok || !data.course) {
        setCourseNotice((prev) => ({
          ...prev,
          [courseId]: data.error || "Admin sign-in required to update.",
        }));
        return;
      }
      setCourses((prev) => prev.map((c) => (c.id === courseId ? data.course! : c)));
      setCourseNotice((prev) => ({ ...prev, [courseId]: "Saved!" }));
    } finally {
      setBusyId(null);
    }
  }

  async function updateUser(
    userId: string,
    role: UserRole,
    aiOverrideStr: string
  ) {
    setBusyId(`user-${userId}`);
    setUserNotice((prev) => ({ ...prev, [userId]: "" }));
    const override = aiOverrideStr.trim() ? Number(aiOverrideStr) : null;
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role, aiDailyLimitOverride: override }),
      });
      const data = (await res.json()) as { profile?: Profile; error?: string };
      if (!res.ok || !data.profile) {
        setUserNotice((prev) => ({
          ...prev,
          [userId]: data.error || "Admin sign-in required.",
        }));
        return;
      }
      setProfiles((prev) => prev.map((p) => (p.id === userId ? data.profile! : p)));
      setUserNotice((prev) => ({ ...prev, [userId]: "Updated!" }));
    } finally {
      setBusyId(null);
    }
  }

  async function issueCertificate(e: FormEvent) {
    e.preventDefault();
    if (!certUserId || !certCourseId) return;
    setBusyId("issue-cert");
    setCertNotice(null);
    try {
      const res = await fetch("/api/certificates/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: certUserId,
          courseId: certCourseId,
          gradeLabel: certGrade,
        }),
      });
      const data = (await res.json()) as { certificate?: CertificateRecord; error?: string };
      if (!res.ok || !data.certificate) {
        setCertNotice({
          ok: false,
          text: data.error || "Admin sign-in required to issue certificates.",
        });
        return;
      }
      setCertificates((prev) => [data.certificate!, ...prev]);
      setCertNotice({
        ok: true,
        text: `Issued ${data.certificate.certificate_code} — PDF generated & queued for email!`,
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Course Publishing & Pricing Controls */}
      <section className="academic-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1C211E]">
              Course Publishing &amp; Pricing Controls
            </h2>
            <p className="text-xs text-[#4E5650]">
              Publish or unpublish tracks, update INR (₹) fees, and pin featured courses on the homepage.
            </p>
          </div>
          <Link href="/courses" className="text-xs font-semibold text-[#1B4332] hover:underline">
            View storefront &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4DDD0] text-left text-[#5A625C]">
                <th className="px-6 py-3">Course</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Price (₹ INR)</th>
                <th className="px-3 py-3">Featured</th>
                <th className="px-3 py-3">Learners</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD0]">
              {courses.map((c) => {
                const draftInr = Number(priceDrafts[c.id] ?? Math.round(c.price_inr / 100));
                return (
                  <tr key={c.id} className="hover:bg-[#FAF8F3]">
                    <td className="min-w-64 px-6 py-3">
                      <div className="text-base leading-snug font-semibold text-[#1C211E]">{c.title}</div>
                      <div className="mt-0.5 text-sm text-[#5A625C]">
                        {c.category} · {c.estimated_hours}h · {c.instructor_name}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          updateCourse(c.id, { status: e.target.value as CourseStatus })
                        }
                        className="rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2 py-1 text-[11px] font-semibold"
                      >
                        <option value="draft">draft</option>
                        <option value="published">published</option>
                        <option value="archived">archived</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        value={priceDrafts[c.id] ?? ""}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        className="font-mono-code w-24 rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => updateCourse(c.id, { isFeatured: !c.is_featured })}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          c.is_featured
                            ? "bg-[#1B4332] text-[#FAF8F3]"
                            : "bg-[#F3EDE2] text-[#5A625C]"
                        }`}
                      >
                        {c.is_featured ? "Featured" : "Standard"}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-[#4E5650]">{c.enrolled_count}</td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === `course-${c.id}`}
                          onClick={() =>
                            updateCourse(c.id, {
                              priceInr: Math.max(0, Math.round(draftInr * 100)),
                              priceUsd: Math.max(100, Math.round(draftInr / 84) * 100),
                            })
                          }
                          className="btn-outline px-2.5 py-1 text-[11px]"
                        >
                          <Save className="h-3 w-3" />
                          Save
                        </button>
                        {courseNotice[c.id] && (
                          <span className="text-[11px] text-[#1B4332]">
                            {courseNotice[c.id]}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Users, Roles & AI Daily Quota Overrides + Certificate Issuer */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="academic-card overflow-hidden rounded-2xl lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#F3EDE2] px-6 py-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#1B4332]" />
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                  Users, Roles &amp; AI Quotas
                </h2>
                <p className="text-xs text-[#4E5650]">
                  Manage student, teacher, and admin roles plus per-user Gemini daily limits.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#1B4332] border border-[#D3C9B7]">
              {profiles.length} users
            </span>
          </div>

          {profiles.length === 0 ? (
            <div className="p-6 text-xs text-[#4E5650] space-y-2">
              <p className="font-semibold text-[#1C211E]">
                No registered user profiles loaded yet
              </p>
              <p>
                Sign in with an <strong>admin</strong> account after creating your first user at{" "}
                <Link href="/signup" className="font-semibold text-[#1B4332] underline">
                  /signup
                </Link>{" "}
                to manage roles and daily AI question overrides live.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E4DDD0] text-left text-[#5A625C]">
                    <th className="px-5 py-2.5">User</th>
                    <th className="px-3 py-2.5">Role</th>
                    <th className="px-3 py-2.5">AI Cap / Day</th>
                    <th className="px-5 py-2.5 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DDD0]">
                  {profiles.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-[#1C211E]">
                          {p.full_name || p.email}
                        </div>
                        <div className="text-[11px] text-[#5A625C]">{p.email}</div>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={p.role}
                          onChange={(e) =>
                            setProfiles((prev) =>
                              prev.map((row) =>
                                row.id === p.id
                                  ? { ...row, role: e.target.value as UserRole }
                                  : row
                              )
                            )
                          }
                          className="rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2 py-1 text-[11px] font-semibold"
                        >
                          <option value="student">student</option>
                          <option value="teacher">teacher</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={1}
                          max={1000}
                          placeholder="Default"
                          value={quotaDrafts[p.id] ?? ""}
                          onChange={(e) =>
                            setQuotaDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="font-mono-code w-20 rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          disabled={busyId === `user-${p.id}`}
                          onClick={() => updateUser(p.id, p.role, quotaDrafts[p.id] ?? "")}
                          className="btn-outline px-2.5 py-1 text-[11px]"
                        >
                          {busyId === `user-${p.id}` ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            "Apply"
                          )}
                        </button>
                        {userNotice[p.id] && (
                          <div className="mt-1 text-[10px] text-[#1B4332]">
                            {userNotice[p.id]}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Issue QR Certificate Panel */}
        <div className="academic-card rounded-2xl p-6 space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C211E]">
            <Award className="h-4 w-4 text-[#82561F]" />
            Issue QR-Verified Certificate
          </div>
          <p className="text-xs text-[#4E5650]">
            Generates an A4 landscape PDF with a vector QR code, archives it to Cloudflare R2, and emails the graduate.
          </p>
          <form onSubmit={issueCertificate} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-[#1C211E]">Graduate</label>
              <select
                value={certUserId}
                onChange={(e) => setCertUserId(e.target.value)}
                disabled={profiles.length === 0}
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2"
              >
                {profiles.length === 0 ? (
                  <option value="">Sign in as admin to load learners</option>
                ) : (
                  profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name || p.email} ({p.email})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#1C211E]">Course Completed</label>
              <select
                value={certCourseId}
                onChange={(e) => setCertCourseId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({formatMoney(c.price_inr, "INR")})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#1C211E]">Grade Standing</label>
              <input
                type="text"
                required
                value={certGrade}
                onChange={(e) => setCertGrade(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={busyId === "issue-cert" || profiles.length === 0}
              className="btn-forest w-full py-2.5 text-xs"
            >
              {busyId === "issue-cert" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Generate &amp; Issue Certificate PDF
            </button>
            {certNotice && (
              <p className={`text-xs ${certNotice.ok ? "text-[#1B4332]" : "text-[#7A271A]"}`}>
                {certNotice.text}
              </p>
            )}
          </form>

          <div className="border-t border-[#E4DDD0] pt-4 space-y-2">
            <div className="text-[11px] font-bold tracking-[0.1em] text-[#5A625C] uppercase">
              Issued Credentials ({certificates.length})
            </div>
            <ul className="space-y-2 text-xs">
              {certificates.slice(0, 4).map((cert) => (
                <li
                  key={cert.certificate_code}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E4DDD0] bg-[#FAF8F3] px-3 py-2"
                >
                  <div>
                    <div className="font-mono-code font-semibold text-[#1B4332]">
                      {cert.certificate_code}
                    </div>
                    <div className="text-[11px] text-[#5A625C]">
                      {cert.student_name} · {formatDate(cert.issued_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/verify/${encodeURIComponent(cert.certificate_code)}`}
                      className="text-[#1B4332] hover:underline font-semibold"
                    >
                      Verify
                    </Link>
                    <a
                      href={`/api/certificates/${encodeURIComponent(cert.certificate_code)}/pdf`}
                      className="inline-flex items-center gap-0.5 text-[#82561F] hover:underline font-semibold"
                    >
                      PDF
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-1.5 text-[11px] text-[#4E5650] pt-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4332]" />
              <span>Public employer verification requires no login</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
