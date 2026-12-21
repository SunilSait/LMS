import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { inngest } from "@/lib/inngest/client";
import { logError } from "@/lib/logger";

export async function POST(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  const { user, profile } = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to reserve your seat." }, { status: 401 });
  }

  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase service key unavailable." }, { status: 503 });
  }

  const { data: session } = await admin
    .from("live_classes")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Live class session not found." }, { status: 404 });
  }

  const { data: hasAccess } = await admin.rpc("has_course_access", {
    p_user_id: user.id,
    p_course_id: session.course_id,
  });
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Enrol in this course or activate the All-Access Pass to join live Zoom batches." },
      { status: 403 }
    );
  }

  const { error: regErr } = await admin
    .from("live_class_registrations")
    .upsert(
      { session_id: sessionId, user_id: user.id },
      { onConflict: "session_id,user_id" }
    );
  if (regErr) {
    return NextResponse.json({ error: regErr.message }, { status: 500 });
  }

  await admin
    .from("live_classes")
    .update({ registered_count: (session.registered_count || 0) + 1 })
    .eq("id", sessionId);

  try {
    await inngest.send({
      name: "magtan/liveclass.registered",
      data: {
        sessionId,
        userId: user.id,
        email: user.email || "",
        studentName: profile?.full_name || user.email || "Learner",
        sessionTitle: session.title,
        startsAt: session.starts_at,
        joinUrl: session.zoom_join_url,
      },
    });
  } catch (err) {
    logError("liveclass.inngest_reminder_failed", err, { sessionId });
  }

  return NextResponse.json({
    registered: true,
    joinUrl: session.zoom_join_url,
    startsAt: session.starts_at,
  });
}
