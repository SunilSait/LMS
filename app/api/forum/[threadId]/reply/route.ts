import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const ReplySchema = z.object({
  body: z.string().min(4).max(4000),
});

const ApproveSchema = z.object({
  replyId: z.string().uuid(),
  approved: z.boolean(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  const { threadId } = await context.params;
  const { supabase, user } = await getSessionUser();
  if (!user || !supabase) {
    return NextResponse.json({ error: "Sign in to reply." }, { status: 401 });
  }

  const parsed = ReplySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Reply body is required." }, { status: 400 });
  }

  const { data: reply, error } = await supabase
    .from("forum_replies")
    .insert({
      thread_id: threadId,
      author_id: user.id,
      body: parsed.data.body,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const admin = await createSupabaseAdminClient();
  if (admin) {
    const { count } = await admin
      .from("forum_replies")
      .select("id", { count: "exact", head: true })
      .eq("thread_id", threadId);
    await admin
      .from("forum_threads")
      .update({ reply_count: count ?? 1, updated_at: new Date().toISOString() })
      .eq("id", threadId);
  }

  return NextResponse.json({ reply }, { status: 201 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ threadId: string }> }
) {
  const { threadId } = await context.params;
  const { user, profile } = await getSessionUser();
  if (!user || !hasRole(profile, ["teacher", "admin"])) {
    return NextResponse.json({ error: "Teacher or admin role required." }, { status: 403 });
  }
  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const parsed = ApproveSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid approval payload." }, { status: 400 });
  }

  const { error } = await admin
    .from("forum_replies")
    .update({
      is_teacher_approved: parsed.data.approved,
      approved_by: parsed.data.approved ? user.id : null,
    })
    .eq("id", parsed.data.replyId)
    .eq("thread_id", threadId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (parsed.data.approved) {
    await admin
      .from("forum_threads")
      .update({ is_resolved: true })
      .eq("id", threadId);
  }

  return NextResponse.json({ updated: true });
}
