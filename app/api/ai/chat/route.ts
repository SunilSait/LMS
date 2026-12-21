import { z } from "zod";
import { NextResponse } from "next/server";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getConfiguredSecret, getEnvValue } from "@/lib/env";
import {
  embedText,
  streamTutorAnswer,
  type RetrievedChunk,
} from "@/lib/integrations/gemini";
import { logError } from "@/lib/logger";

const ChatSchema = z.object({
  courseId: z.string().uuid(),
  courseTitle: z.string().max(180).optional(),
  lessonId: z.string().uuid().optional().nullable(),
  mode: z.enum(["study", "quiz_hint"]).default("study"),
  question: z.string().min(2).max(1600),
  quizQuestionContext: z.string().max(1200).optional(),
});

export async function POST(request: Request) {
  const { user, profile } = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to ask the MAGTAN AI Tutor." },
      { status: 401 }
    );
  }

  const geminiKey = await getConfiguredSecret("GEMINI_API_KEY");
  if (!geminiKey) {
    return NextResponse.json(
      {
        error: "Gemini API key is not configured yet. Add GEMINI_API_KEY in .env.local or Cloudflare secrets.",
        missingEnv: ["GEMINI_API_KEY"],
      },
      { status: 503 }
    );
  }

  const parsed = ChatSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a question between 2 and 1,600 characters." },
      { status: 400 }
    );
  }
  const input = parsed.data;

  const admin = await createSupabaseAdminClient();
  let dailyLimit = Number((await getEnvValue("AI_DAILY_LIMIT_FREE")) || 25);
  let usedAfterIncrement = 1;
  let chunks: RetrievedChunk[] = [];
  let resolvedCourseTitle = input.courseTitle || "MAGTAN Course";

  if (admin) {
    // Resolve course title
    const { data: course } = await admin
      .from("courses")
      .select("title")
      .eq("id", input.courseId)
      .maybeSingle();
    if (course?.title) resolvedCourseTitle = course.title;

    // Determine daily question limit (All-Access = 100, free/single = 25, staff override)
    if (profile?.ai_daily_limit_override && profile.ai_daily_limit_override > 0) {
      dailyLimit = profile.ai_daily_limit_override;
    } else if (hasRole(profile, ["teacher", "admin"])) {
      dailyLimit = 500;
    } else {
      const { data: activeSub } = await admin
        .from("subscriptions")
        .select("plan_code")
        .eq("user_id", user.id)
        .eq("status", "active")
        .gt("current_period_end", new Date().toISOString())
        .maybeSingle();
      if (activeSub) {
        dailyLimit = Number((await getEnvValue("AI_DAILY_LIMIT_ALL_ACCESS")) || 100);
      } else {
        dailyLimit = Number((await getEnvValue("AI_DAILY_LIMIT_SINGLE_COURSE")) || 25);
      }
    }

    // Atomic daily quota check & increment
    const { data: quotaRows, error: qErr } = await admin.rpc("consume_ai_quota", {
      p_user_id: user.id,
      p_daily_limit: dailyLimit,
    });
    const quota = Array.isArray(quotaRows) ? quotaRows[0] : quotaRows;
    if (qErr) {
      logError("ai.quota_rpc_error", qErr, { userId: user.id });
    } else if (quota && !quota.allowed) {
      return NextResponse.json(
        {
          error: `Daily AI Tutor limit reached (${quota.used}/${quota.daily_limit} questions). Upgrade to the All-Access Pass for 100 daily questions, or try again tomorrow.`,
          quota: { used: quota.used, dailyLimit: quota.daily_limit, remaining: 0 },
        },
        { status: 429 }
      );
    } else if (quota) {
      usedAfterIncrement = quota.used;
    }

    // Retrieve grounded course chunks via pgvector + gemini-embedding-001 (768-dim)
    try {
      const queryEmbedding = await embedText(input.question);
      const { data: matched } = await admin.rpc("match_course_chunks", {
        p_course_id: input.courseId,
        p_query_embedding: queryEmbedding,
        p_match_count: 5,
      });
      if (Array.isArray(matched)) {
        chunks = matched as RetrievedChunk[];
      }
    } catch (embedErr) {
      logError("ai.retrieval_fallback", embedErr, { courseId: input.courseId });
    }
  }

  try {
    const { stream } = await streamTutorAnswer({
      courseTitle: resolvedCourseTitle,
      mode: input.mode,
      question: input.question,
      chunks,
      quizQuestionContext: input.quizQuestionContext,
    });

    const encoder = new TextEncoder();
    const sources = chunks.map((c) => ({
      title: c.source_title,
      similarity: Math.round(c.similarity * 100) / 100,
    }));

    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        let fullAnswer = "";
        let inputTokens = 0;
        let outputTokens = 0;
        try {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "meta",
                mode: input.mode,
                sources,
                quota: {
                  used: usedAfterIncrement,
                  dailyLimit,
                  remaining: Math.max(0, dailyLimit - usedAfterIncrement),
                },
              })}\n\n`
            )
          );

          for await (const chunk of stream) {
            if (chunk.type === "delta" && chunk.text) {
              fullAnswer += chunk.text;
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ type: "delta", text: chunk.text })}\n\n`
                )
              );
            } else if (chunk.type === "done") {
              inputTokens = chunk.inputTokens ?? 0;
              outputTokens = chunk.outputTokens ?? 0;
            }
          }

          if (admin) {
            await admin.from("ai_chat_logs").insert({
              user_id: user.id,
              course_id: input.courseId,
              lesson_id: input.lessonId ?? null,
              mode: input.mode,
              question: input.question,
              answer: fullAnswer,
              input_tokens: inputTokens,
              output_tokens: outputTokens,
            });
          }

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "done",
                usage: { inputTokens, outputTokens },
              })}\n\n`
            )
          );
          controller.close();
        } catch (err) {
          logError("ai.stream_failed", err);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                error: err instanceof Error ? err.message : "AI stream failed.",
              })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    logError("ai.chat_failed", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gemini request failed." },
      { status: 500 }
    );
  }
}
