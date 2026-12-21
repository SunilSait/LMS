"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import type { Quiz } from "@/lib/types";
import { AiTutorPanel } from "./AiTutorPanel";

interface AttemptResult {
  scorePercent: number;
  passed: boolean;
  passScorePercent: number;
  correctCount: number;
  totalQuestions: number;
  breakdown: Array<{
    questionId: string;
    selectedOptionId: string | null;
    correctOptionId: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export function QuizRunnerClient({
  courseId,
  courseSlug,
  courseTitle,
  quiz,
}: {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  quiz: Quiz;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);

  const quizContext = quiz.questions
    .map(
      (q, i) =>
        `Q${i + 1}: ${q.prompt}\nOptions: ${q.options
          .map((o) => `${o.id}) ${o.text}`)
          .join("; ")}`
    )
    .join("\n\n");

  async function submitQuiz() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = (await res.json()) as AttemptResult & { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to grade quiz right now.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while submitting quiz.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/learn/${courseSlug}`}
        className="text-xs font-semibold text-[#406B58] hover:text-[#1B4332]"
      >
        &larr; Back to {courseTitle} Studio
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="rounded-full bg-[#F6EFE2] px-3 py-0.5 text-xs font-semibold text-[#82561F]">
            Auto-Marked Quiz · Pass {quiz.pass_score_percent}% · Unlimited Retries
          </span>
          <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
            {quiz.title}
          </h1>
          <p className="mt-1 text-sm text-[#4E5650]">{quiz.description}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {result && (
            <div
              className={`rounded-2xl border p-5 ${
                result.passed
                  ? "border-[#B7D4C3] bg-[#E7EFEA] text-[#1B4332]"
                  : "border-[#E8D7BC] bg-[#F6EFE2] text-[#7A511D]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-display text-2xl font-semibold">
                  {result.passed ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    <XCircle className="h-6 w-6" />
                  )}
                  <span>
                    {result.passed ? "Passed!" : "Not quite — retry allowed"} ({result.scorePercent}%)
                  </span>
                </div>
                <span className="font-mono-code text-xs">
                  {result.correctCount} / {result.totalQuestions} correct
                </span>
              </div>
              {!result.passed && (
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setAnswers({});
                  }}
                  className="btn-outline mt-4 px-4 py-2 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry Quiz
                </button>
              )}
            </div>
          )}

          {quiz.questions.map((q, idx) => {
            const b = result?.breakdown.find((item) => item.questionId === q.id);
            return (
              <div key={q.id} className="academic-card rounded-2xl p-6">
                <div className="font-mono-code text-xs font-semibold text-[#82561F]">
                  Question {idx + 1} of {quiz.questions.length}
                </div>
                <h2 className="mt-1.5 text-base font-semibold text-[#1C211E]">
                  {q.prompt}
                </h2>
                <div className="mt-4 space-y-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt.id;
                    return (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                          selected
                            ? "border-[#1B4332] bg-[#E7EFEA]/65 text-[#1C211E]"
                            : "border-[#E4DDD0] bg-[#FAF8F3] text-[#4E5650] hover:border-[#C8BEAC]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={selected}
                          disabled={Boolean(result)}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                          }
                          className="accent-[#1B4332]"
                        />
                        <span className="font-mono-code text-xs font-semibold uppercase text-[#1B4332]">
                          {opt.id}.
                        </span>
                        <span>{opt.text}</span>
                      </label>
                    );
                  })}
                </div>
                {b && (
                  <p className="mt-3 rounded-lg border border-[#E4DDD0] bg-[#FAF8F3] px-3 py-2 text-xs text-[#4E5650]">
                    <strong className={b.isCorrect ? "text-[#1B4332]" : "text-[#82561F]"}>
                      {b.isCorrect ? "Correct:" : `Correct answer: ${b.correctOptionId.toUpperCase()}.`}
                    </strong>{" "}
                    {b.explanation}
                  </p>
                )}
              </div>
            );
          })}

          {error && (
            <div className="rounded-xl border border-[#E6C7C2] bg-[#FBF2F0] px-4 py-3 text-xs text-[#7A271A]">
              {error}
            </div>
          )}

          {!result && (
            <button
              type="button"
              disabled={submitting || Object.keys(answers).length < quiz.questions.length}
              onClick={submitQuiz}
              className="btn-forest px-6 py-3 text-sm"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Submit &amp; Auto-Grade Quiz</span>
            </button>
          )}
        </div>

        {/* Locked Hints-Only AI Tutor */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24">
            <AiTutorPanel
              courseId={courseId}
              courseTitle={courseTitle}
              mode="quiz_hint"
              quizQuestionContext={quizContext}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
