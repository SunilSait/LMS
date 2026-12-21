import { notFound } from "next/navigation";
import { getCourseDetailBySlug, getProjectsForCourse } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";
import { ProjectWorkspaceClient } from "@/components/ProjectWorkspaceClient";
import type { ProjectSubmission } from "@/lib/types";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string; projectId: string }>;
}) {
  const { slug, projectId } = await params;
  const [{ course }, { supabase, user }] = await Promise.all([
    getCourseDetailBySlug(slug),
    getSessionUser(),
  ]);
  if (!course) notFound();

  const projects = await getProjectsForCourse(course.id);
  const project = projects.find((p) => p.id === projectId) ?? projects[0];
  if (!project) notFound();

  let peerSubmissions: ProjectSubmission[] = [];
  if (supabase && user) {
    const { data } = await supabase
      .from("project_submissions")
      .select("*, profiles!project_submissions_user_id_fkey(full_name)")
      .eq("project_id", project.id)
      .neq("user_id", user.id)
      .limit(10);
    peerSubmissions = (data ?? []).map((row) => ({
      ...(row as ProjectSubmission),
      student_name:
        (row.profiles as unknown as { full_name?: string } | null)?.full_name ||
        "Cohort Learner",
    }));
  }

  return (
    <ProjectWorkspaceClient
      courseId={course.id}
      courseSlug={course.slug}
      courseTitle={course.title}
      project={project}
      peerSubmissions={peerSubmissions}
    />
  );
}
