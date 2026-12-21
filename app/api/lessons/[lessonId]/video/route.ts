import { NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { signBunnyEmbedUrl } from "@/lib/integrations/bunny";

export async function GET(
  _request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await context.params;
  const { supabase, user, profile } = await getSessionUser();

  if (!user || !supabase) {
    return NextResponse.json(
      { error: "Sign in to watch free Module 1 lessons and track progress." },
      { status: 401 }
    );
  }

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, course_id, title, bunny_video_id, is_free_preview, captions, duration_seconds")
    .eq("id", lessonId)
    .maybeSingle();

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  // Enforce access: free Module 1 preview OR staff OR active enrollment/pass
  let allowed = Boolean(lesson.is_free_preview) || hasRole(profile, ["teacher", "admin"]);
  if (!allowed) {
    const { data: hasAccess } = await supabase.rpc("has_course_access", {
      p_user_id: user.id,
      p_course_id: lesson.course_id,
    });
    allowed = Boolean(hasAccess);
  }

  if (!allowed) {
    return NextResponse.json(
      { error: "Upgrade to this course, a bundle, or All-Access Pass to unlock this lesson." },
      { status: 403 }
    );
  }

  const { data: progress } = await supabase
    .from("lesson_progress")
    .select("position_seconds, duration_seconds, completed")
    .eq("user_id", user.id)
    .eq("lesson_id", lessonId)
    .maybeSingle();

  let signed: { embedUrl: string; expiresAt: number } | null = null;
  if (lesson.bunny_video_id) {
    signed = await signBunnyEmbedUrl(lesson.bunny_video_id, 3600);
  }

  return NextResponse.json({
    lessonId: lesson.id,
    title: lesson.title,
    bunnyConfigured: Boolean(signed),
    embedUrl: signed?.embedUrl ?? null,
    expiresAt: signed?.expiresAt ?? null,
    captions: lesson.captions ?? [],
    durationSeconds: lesson.duration_seconds,
    positionSeconds: progress?.position_seconds ?? 0,
    completed: progress?.completed ?? false,
  });
}
