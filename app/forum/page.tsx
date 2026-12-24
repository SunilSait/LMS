import { getForumThreads, getPublishedCourses } from "@/lib/data";
import { ForumClient } from "@/components/ForumClient";
import { PageIntro } from "@/components/PageIntro";

export default async function ForumPage() {
  const [{ threads }, { courses }] = await Promise.all([
    getForumThreads(),
    getPublishedCourses(),
  ]);

  return (
    <>
      <PageIntro label="Community" title="Course Q&A forum">
        Ask your classmates and instructors for help, or search previous discussions for an answer.
      </PageIntro>
      <div className="site-width py-10 sm:pb-16">
        <ForumClient initialThreads={threads} courses={courses.map(({ id, title }) => ({ id, title }))} />
      </div>
    </>
  );
}
