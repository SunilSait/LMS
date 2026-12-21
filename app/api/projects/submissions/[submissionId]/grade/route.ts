import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { inngest } from "@/lib/inngest/client";
import { logError } from "@/lib/logger";

const GradeSchema = z.object({
  rubricScores: z.record(z.string(), z.number().min(0).max(100)),
  feedback: z.string().min(5).max(3000),
  status: z.enum(["graded", "revision_requested"]).default("graded"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const { submissionId } = await context.params;
  const { user, profile } = await getSessionUser();
  if (!user || !hasRole(profile, ["teacher", "admin"])) {
    return NextResponse.json({ error: "Teacher or admin role required." }, { status: 403 });
  }

  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database service unavailable." }, { status: 503 });
  }

  const parsed = GradeSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid grading payload." }, { status: 400 });
  }

  const totalScore = Math.min(
    100,
    Object.values(parsed.data.rubricScores).reduce((sum, v) => sum + v, 0)
  );

  const { data: sub, error } = await admin
    .from("project_submissions")
    .update({
      rubric_scores: parsed.data.rubricScores,
      score_points: totalScore,
      teacher_feedback: parsed.data.feedback,
      status: parsed.data.status,
      graded_by: user.id,
      graded_at: new Date().toISOString(),
    })
    .eq("id", submissionId)
    .select("*, projects(title, pass_score_points), courses(slug), profiles!project_submissions_user_id_fkey(email, full_name)")
    .single();

  if (error || !sub) {
    return NextResponse.json({ error: error?.message || "Submission not found." }, { status: 404 });
  }

  const student = sub.profiles as unknown as { email?: string; full_name?: string } | null;
  const proj = sub.projects as unknown as { title?: string; pass_score_points?: number } | null;
  const course = sub.courses as unknown as { slug?: string } | null;

  if (student?.email) {
    try {
      await inngest.send({
        name: "magtan/project.graded",
        data: {
          email: student.email,
          studentName: student.full_name || student.email,
          projectTitle: proj?.title || "Capstone Project",
          scorePoints: totalScore,
          passScorePoints: proj?.pass_score_points ?? 70,
          feedback: parsed.data.feedback,
          courseSlug: course?.slug || "ai-systems-engineering",
          projectId: sub.project_id,
        },
      });
    } catch (inngestErr) {
      logError("grading.inngest_failed", inngestErr, { submissionId });
    }
  }

  return NextResponse.json({ submission: sub });
}
