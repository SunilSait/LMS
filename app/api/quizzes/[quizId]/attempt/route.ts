import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { QuizQuestion } from "@/lib/types";

const AttemptSchema = z.object({
  answers: z.record(z.string(), z.string()),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await context.params;
  const { user } = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to submit quiz attempts." }, { status: 401 });
  }

  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase service key required for grading." }, { status: 503 });
  }

  const parsed = AttemptSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid answers payload." }, { status: 400 });
  }

  const { data: quiz } = await admin
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .maybeSingle();
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  const questions = (quiz.questions ?? []) as QuizQuestion[];
  let correctCount = 0;
  const breakdown = questions.map((q) => {
    const selected = parsed.data.answers[q.id] ?? null;
    const isCorrect = selected === q.correct_option_id;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      selectedOptionId: selected,
      correctOptionId: q.correct_option_id,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = Math.max(1, questions.length);
  const scorePercent = Math.round((correctCount / totalQuestions) * 100);
  const passed = scorePercent >= (quiz.pass_score_percent as number);

  await admin.from("quiz_attempts").insert({
    quiz_id: quizId,
    user_id: user.id,
    answers: parsed.data.answers,
    score_percent: scorePercent,
    passed,
    correct_count: correctCount,
    total_questions: questions.length,
  });

  return NextResponse.json({
    scorePercent,
    passed,
    passScorePercent: quiz.pass_score_percent,
    correctCount,
    totalQuestions: questions.length,
    canRetry: !passed,
    breakdown,
  });
}
