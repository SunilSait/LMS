import { notFound, redirect } from "next/navigation";
import { getCourseDetailBySlug } from "@/lib/data";

export default async function LearnCourseRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { course } = await getCourseDetailBySlug(slug);
  if (!course) notFound();
  const firstLesson = course.modules[0]?.lessons[0];
  if (!firstLesson) {
    redirect(`/courses/${slug}`);
  }
  redirect(`/learn/${slug}/${firstLesson.id}`);
}
