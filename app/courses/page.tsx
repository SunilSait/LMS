import { getPublishedCourses } from "@/lib/data";
import { courseListing } from "@/lib/course-listing";
import { CourseCatalogClient } from "@/components/CourseCatalogClient";
import { PageIntro } from "@/components/PageIntro";

export default async function CoursesPage() {
  const { courses, isLiveDb } = await getPublishedCourses();

  return (
    <>
      <PageIntro label="Course catalog" title="Software, AI & systems engineering">
        <p>Find a course by topic, instructor or skill level. Sign up to try the first module free.</p>
        {!isLiveDb && <p className="mt-3 text-sm font-medium text-brass">Preview catalog · Live course information is temporarily unavailable.</p>}
      </PageIntro>
      <div className="site-width py-10 sm:pb-16">
        <CourseCatalogClient courses={courses.map(courseListing)} />
      </div>
    </>
  );
}
