import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/supabase/server";

const PeerReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  strengths: z.string().min(10).max(1500),
  improvements: z.string().min(10).max(1500),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const { submissionId } = await context.params;
  const { supabase, user } = await getSessionUser();
  if (!user || !supabase) {
    return NextResponse.json({ error: "Sign in to post a peer review." }, { status: 401 });
  }

  const parsed = PeerReviewSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide rating (1-5), strengths, and improvements." }, { status: 400 });
  }

  const { data: review, error } = await supabase
    .from("peer_reviews")
    .insert({
      submission_id: submissionId,
      reviewer_id: user.id,
      rating: parsed.data.rating,
      strengths: parsed.data.strengths,
      improvements: parsed.data.improvements,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ review }, { status: 201 });
}
