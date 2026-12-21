import Link from "next/link";
import { getPublishedCourses } from "@/lib/data";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { TeacherConsoleClient } from "@/components/TeacherConsoleClient";

export default async function TeacherPortalPage() {
  const [{ courses }, { profile }] = await Promise.all([
    getPublishedCourses(),
    getSessionUser(),
  ]);
  const allowed = hasRole(profile, ["teacher", "admin"]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
            Teacher &amp; Assistant Portal
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C211E]">
            Draft courses, teach live &amp; approve answers
          </h1>
        </div>
        <Link href="/forum" className="btn-outline px-4 py-2 text-xs">
          Approve Forum Answers
        </Link>
      </div>

      {!allowed && (
        <div className="rounded-xl border border-[#E8D7BC] bg-[#F6EFE2] px-4 py-3 text-xs text-[#7A511D]">
          Role check active: all mutation APIs require a signed-in <strong>teacher</strong> or <strong>admin</strong> profile in Supabase.
        </div>
      )}

      <TeacherConsoleClient courses={courses} />
    </div>
  );
}
