import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const PatchUserSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["student", "teacher", "admin"]).optional(),
  aiDailyLimitOverride: z.number().int().min(1).max(1000).nullable().optional(),
});

export async function PATCH(request: Request) {
  const { user, profile } = await getSessionUser();
  if (!user || !hasRole(profile, ["admin"])) {
    return NextResponse.json({ error: "Owner / Admin role required." }, { status: 403 });
  }
  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database service unavailable." }, { status: 503 });
  }

  const parsed = PatchUserSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user update payload." }, { status: 400 });
  }
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.role) patch.role = parsed.data.role;
  if (parsed.data.aiDailyLimitOverride !== undefined) {
    patch.ai_daily_limit_override = parsed.data.aiDailyLimitOverride;
  }

  const { data, error } = await admin
    .from("profiles")
    .update(patch)
    .eq("id", parsed.data.userId)
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ profile: data });
}
