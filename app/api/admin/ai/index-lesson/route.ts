import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { chunkCourseMarkdown, embedText } from "@/lib/integrations/gemini";

const IndexSchema = z.object({
  lessonId: z.string().uuid(),
});

export async function POST(request: Request) {
  const { user, profile } = await getSessionUser();
  if (!user || !hasRole(profile, ["teacher", "admin"])) {
    return NextResponse.json({ error: "Teacher or admin role required." }, { status: 403 });
  }

  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase service key not configured." }, { status: 503 });
  }

  const parsed = IndexSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid lessonId." }, { status: 400 });
  }

  const { data: lesson } = await admin
    .from("lessons")
    .select("id, course_id, title, summary, notes_markdown, courses(title)")
    .eq("id", parsed.data.lessonId)
    .maybeSingle();

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  const courseTitle =
    (lesson.courses as unknown as { title?: string } | null)?.title || "Course";
  const sourceTitle = `${courseTitle} > ${lesson.title}`;
  const fullText = `${lesson.summary}\n\n${lesson.notes_markdown}`.trim();
  const chunks = chunkCourseMarkdown(sourceTitle, fullText);

  if (chunks.length === 0) {
    return NextResponse.json({ error: "Lesson has no notes text to index." }, { status: 400 });
  }

  await admin.from("course_knowledge_chunks").delete().eq("lesson_id", lesson.id);

  try {
    const rows = [];
    for (let i = 0; i < chunks.length; i += 1) {
      const embedding = await embedText(chunks[i]);
      rows.push({
        course_id: lesson.course_id,
        lesson_id: lesson.id,
        source_title: sourceTitle,
        chunk_index: i,
        content: chunks[i],
        embedding,
      });
    }
    const { error } = await admin.from("course_knowledge_chunks").insert(rows);
    if (error) throw error;

    return NextResponse.json({ indexed: true, chunkCount: rows.length, sourceTitle });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to embed lesson content." },
      { status: 503 }
    );
  }
}
