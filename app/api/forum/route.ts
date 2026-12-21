import { NextResponse } from "next/server";
import { z } from "zod";
import { getForumThreads } from "@/lib/data";
import { getSessionUser } from "@/lib/supabase/server";

const ThreadSchema = z.object({
  courseId: z.string().uuid(),
  lessonId: z.string().uuid().optional().nullable(),
  title: z.string().min(6).max(160),
  body: z.string().min(12).max(4000),
  tags: z.array(z.string().max(24)).max(5).default([]),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const courseId = url.searchParams.get("courseId") || undefined;
  const result = await getForumThreads(courseId);
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const { supabase, user } = await getSessionUser();
  if (!user || !supabase) {
    return NextResponse.json({ error: "Sign in to post a question." }, { status: 401 });
  }

  const parsed = ThreadSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide a clear title and question body." }, { status: 400 });
  }

  const { data: thread, error } = await supabase
    .from("forum_threads")
    .insert({
      course_id: parsed.data.courseId,
      lesson_id: parsed.data.lessonId ?? null,
      author_id: user.id,
      title: parsed.data.title,
      body: parsed.data.body,
      tags: parsed.data.tags,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ thread }, { status: 201 });
}
