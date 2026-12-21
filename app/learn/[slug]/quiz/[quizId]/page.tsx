import { notFound } from "next/navigation";
import { getCourseDetailBySlug, getQuizzesForCourse } from "@/lib/data";
import { QuizRunnerClient } from "@/components/QuizRunnerClient";

export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  const { course } = await getCourseDetailBySlug(slug);
  if (!course) notFound();
  const quizzes = await getQuizzesForCourse(course.id);
  const quiz = quizzes.find((q) => q.id === quizId) ?? quizzes[0];
  if (!quiz) notFound();

  return (
    <QuizRunnerClient
      courseId={course.id}
      courseSlug={course.slug}
      courseTitle={course.title}
      quiz={quiz}
    />
  );
}
