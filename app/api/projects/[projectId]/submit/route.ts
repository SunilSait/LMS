import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/supabase/server";
import { getR2Bucket } from "@/lib/env";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".zip", ".md", ".txt", ".png", ".jpg"]);
const MAX_BYTES = 25 * 1024 * 1024;

export async function POST(
  request: Request,
  context: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await context.params;
  const { supabase, user } = await getSessionUser();
  if (!user || !supabase) {
    return NextResponse.json({ error: "Sign in to submit your project." }, { status: 401 });
  }

  const formData = await request.formData();
  const courseId = String(formData.get("courseId") || "");
  const repoUrl = String(formData.get("repoUrl") || "").trim() || null;
  const summary = String(formData.get("summary") || "").trim();
  const file = formData.get("file");

  if (!courseId || summary.length < 10) {
    return NextResponse.json(
      { error: "Provide a courseId and at least a short summary of your solution." },
      { status: 400 }
    );
  }

  if (repoUrl) {
    try {
      const parsed = new URL(repoUrl);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error("invalid protocol");
      }
    } catch {
      return NextResponse.json({ error: "Repository URL must be a valid https:// URL." }, { status: 400 });
    }
  }

  let fileR2Key: string | null = null;
  let fileName: string | null = null;
  let fileSizeBytes: number | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 25 MB maximum." }, { status: 400 });
    }
    const dot = file.name.lastIndexOf(".");
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: "Allowed file types: PDF, ZIP, MD, TXT, PNG, JPG." },
        { status: 400 }
      );
    }

    const bucket = await getR2Bucket("FILES_BUCKET");
    if (!bucket) {
      return NextResponse.json(
        { error: "Cloudflare R2 FILES_BUCKET binding is not available in this runtime." },
        { status: 503 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    fileR2Key = `projects/${projectId}/${user.id}/${crypto.randomUUID()}-${safeName}`;
    fileName = safeName;
    fileSizeBytes = file.size;

    await bucket.put(fileR2Key, file.stream(), {
      httpMetadata: { contentType: file.type || "application/octet-stream" },
      customMetadata: { userId: user.id, projectId },
    });
  }

  const { data: submission, error } = await supabase
    .from("project_submissions")
    .insert({
      project_id: projectId,
      course_id: courseId,
      user_id: user.id,
      repo_url: repoUrl,
      summary,
      file_r2_key: fileR2Key,
      file_name: fileName,
      file_size_bytes: fileSizeBytes,
      status: "submitted",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ submission }, { status: 201 });
}
