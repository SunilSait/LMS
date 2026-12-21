import { getPublishedCourses } from "@/lib/data";
import { CourseCatalogClient } from "@/components/CourseCatalogClient";

export default async function CoursesPage() {
  const { courses, isLiveDb } = await getPublishedCourses();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
          Course Catalogue
        </div>
        <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight text-[#1C211E]">
          Software, AI &amp; Systems Engineering
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#4E5650]">
          Every course is authored exclusively by MAGTAN faculty. Sign up free to unlock Module 1 with captioned video lessons before enrolling.
        </p>
        {!isLiveDb && (
          <p className="mt-3 inline-flex rounded-lg border border-[#E4DDD0] bg-[#F6EFE2] px-3 py-1.5 text-xs font-medium text-[#82561F]">
            Showing seed catalogue preview — connect Supabase in .env.local for live database records.
          </p>
        )}
      </div>

      <CourseCatalogClient courses={courses} />
    </div>
  );
}
