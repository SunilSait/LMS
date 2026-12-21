import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/supabase/server";

const ProgressSchema = z.object({
  courseId: z.string().uuid(),
  positionSeconds: z.number().min(0).max(86400),
  durationSeconds: z.number().min(0).max(86400).optional(),
  completed: z.boolean().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await context.params;
  const { supabase, user } = await getSessionUser();
  if (!user || !supabase) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const parsed = ProgressSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid progress payload." }, { status: 400 });
  }
  const { courseId, positionSeconds, durationSeconds = 0, completed } = parsed.data;
  const autoDone =
    completed ?? (durationSeconds > 0 && positionSeconds / durationSeconds >= 0.9);

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      lesson_id: lessonId,
      course_id: courseId,
      position_seconds: Math.floor(positionSeconds),
      duration_seconds: Math.floor(durationSeconds),
      completed: autoDone,
      completed_at: autoDone ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    saved: true,
    lessonId,
    positionSeconds: Math.floor(positionSeconds),
    completed: autoDone,
  });
}
