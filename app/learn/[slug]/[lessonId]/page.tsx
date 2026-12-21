import { notFound } from "next/navigation";
import {
  getCourseDetailBySlug,
  getProjectsForCourse,
  getQuizzesForCourse,
} from "@/lib/data";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { CourseStudioClient } from "@/components/CourseStudioClient";

export default async function LearnLessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const [{ course }, { supabase, user, profile }] = await Promise.all([
    getCourseDetailBySlug(slug),
    getSessionUser(),
  ]);
  if (!course) notFound();

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const activeLesson = allLessons.find((l) => l.id === lessonId) ?? allLessons[0];
  if (!activeLesson) notFound();

  let hasPaidAccess = hasRole(profile, ["teacher", "admin"]);
  if (user && supabase && !hasPaidAccess) {
    const { data } = await supabase.rpc("has_course_access", {
      p_user_id: user.id,
      p_course_id: course.id,
    });
    hasPaidAccess = Boolean(data);
  }

  const [quizzes, projects] = await Promise.all([
    getQuizzesForCourse(course.id),
    getProjectsForCourse(course.id),
  ]);

  return (
    <CourseStudioClient
      course={course}
      activeLesson={activeLesson}
      quizzes={quizzes}
      projects={projects}
      isSignedIn={Boolean(user)}
      hasPaidAccess={hasPaidAccess}
    />
  );
}
