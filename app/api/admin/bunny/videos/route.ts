import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createBunnyVideo } from "@/lib/integrations/bunny";

const CreateVideoSchema = z.object({
  title: z.string().min(3).max(200),
});

export async function POST(request: Request) {
  const { user, profile } = await getSessionUser();
  if (!user || !hasRole(profile, ["teacher", "admin"])) {
    return NextResponse.json({ error: "Teacher or admin role required." }, { status: 403 });
  }

  const parsed = CreateVideoSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a lesson video title." }, { status: 400 });
  }

  try {
    const uploadInfo = await createBunnyVideo(parsed.data.title);
    return NextResponse.json(uploadInfo, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bunny Stream upload initialization failed." },
      { status: 503 }
    );
  }
}
