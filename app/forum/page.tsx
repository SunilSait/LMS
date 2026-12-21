import { getForumThreads, getPublishedCourses } from "@/lib/data";
import { ForumClient } from "@/components/ForumClient";

export default async function ForumPage() {
  const [{ threads }, { courses }] = await Promise.all([
    getForumThreads(),
    getPublishedCourses(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
          Peer &amp; Faculty Help
        </div>
        <h1 className="font-display mt-2 text-4xl font-semibold text-[#1C211E]">
          Course Question Forum
        </h1>
      </div>
      <ForumClient initialThreads={threads} courses={courses} />
    </div>
  );
}
