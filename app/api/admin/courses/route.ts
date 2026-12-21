import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";

const CreateCourseSchema = z.object({
  title: z.string().min(4).max(160),
  slug: z.string().min(3).max(120).regex(/^[a-z0-9-]+$/),
  subtitle: z.string().min(6).max(260),
  description: z.string().max(4000).default(""),
  category: z.string().min(2).max(60).default("AI Engineering"),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Intermediate"),
  priceInr: z.number().int().min(0),
  priceUsd: z.number().int().min(0),
  estimatedHours: z.number().int().min(1).max(300).default(20),
});

const PatchCourseSchema = z.object({
  courseId: z.string().uuid(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  priceInr: z.number().int().min(0).optional(),
  priceUsd: z.number().int().min(0).optional(),
  isFeatured: z.boolean().optional(),
});

export async function POST(request: Request) {
  const { supabase, user, profile } = await getSessionUser();
  if (!user || !supabase || !hasRole(profile, ["teacher", "admin"])) {
    return NextResponse.json({ error: "Teacher or admin role required." }, { status: 403 });
  }
  const parsed = CreateCourseSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid course data.", details: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;
  const { data, error } = await supabase
    .from("courses")
    .insert({
      title: d.title,
      slug: d.slug,
      subtitle: d.subtitle,
      description: d.description,
      category: d.category,
      level: d.level,
      status: "draft", // Only Owner/Admin publishes
      instructor_id: user.id,
      instructor_name: profile?.full_name || "MAGTAN Faculty",
      price_inr: d.priceInr,
      price_usd: d.priceUsd,
      estimated_hours: d.estimatedHours,
    })
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ course: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user, profile } = await getSessionUser();
  if (!user || !supabase || !hasRole(profile, ["admin"])) {
    return NextResponse.json({ error: "Owner / Admin role required to publish or change prices." }, { status: 403 });
  }
  const parsed = PatchCourseSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.status) {
    patch.status = parsed.data.status;
    if (parsed.data.status === "published") patch.published_at = new Date().toISOString();
  }
  if (parsed.data.priceInr !== undefined) patch.price_inr = parsed.data.priceInr;
  if (parsed.data.priceUsd !== undefined) patch.price_usd = parsed.data.priceUsd;
  if (parsed.data.isFeatured !== undefined) patch.is_featured = parsed.data.isFeatured;

  const { data, error } = await supabase
    .from("courses")
    .update(patch)
    .eq("id", parsed.data.courseId)
    .select("*")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ course: data });
}
