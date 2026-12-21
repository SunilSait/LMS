import { GoogleGenAI } from "@google/genai";
import { getConfiguredSecret, getEnvValue } from "../env";
import type { AiMode } from "../types";

export async function getGeminiClient(): Promise<GoogleGenAI | null> {
  const apiKey = await getConfiguredSecret("GEMINI_API_KEY");
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export async function getGeminiModelName(): Promise<string> {
  return (await getEnvValue("GEMINI_MODEL")) || "gemini-3.5-flash-lite";
}

export async function getEmbeddingModelName(): Promise<string> {
  return (await getEnvValue("GEMINI_EMBEDDING_MODEL")) || "gemini-embedding-001";
}

export function chunkCourseMarkdown(
  sourceTitle: string,
  markdown: string,
  maxChars = 1600,
  overlapChars = 220
): string[] {
  const cleaned = markdown.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < cleaned.length) {
    const end = Math.min(cleaned.length, cursor + maxChars);
    let sliceEnd = end;
    if (end < cleaned.length) {
      const lastBreak = cleaned.lastIndexOf("\n", end);
      if (lastBreak > cursor + maxChars * 0.6) {
        sliceEnd = lastBreak;
      }
    }
    const body = cleaned.slice(cursor, sliceEnd).trim();
    if (body.length > 0) {
      chunks.push(`[Source: ${sourceTitle}]\n${body}`);
    }
    if (sliceEnd >= cleaned.length) break;
    cursor = Math.max(sliceEnd - overlapChars, cursor + 1);
  }
  return chunks;
}

export async function embedText(text: string): Promise<number[]> {
  const ai = await getGeminiClient();
  if (!ai) {
    throw new Error("Gemini API is not configured (missing GEMINI_API_KEY).");
  }
  const model = await getEmbeddingModelName();
  const response = await ai.models.embedContent({
    model,
    contents: text,
    config: {
      outputDimensionality: 768,
    },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error("Gemini embedding returned empty vector.");
  }
  return values;
}

export interface RetrievedChunk {
  id: string;
  lesson_id: string | null;
  source_title: string;
  content: string;
  similarity: number;
}

export function buildTutorSystemInstruction(params: {
  courseTitle: string;
  mode: AiMode;
  chunks: RetrievedChunk[];
  quizQuestionContext?: string;
}): string {
  const groundedContext =
    params.chunks.length > 0
      ? params.chunks
          .map(
            (c, idx) =>
              `### Excerpt ${idx + 1}: ${c.source_title}\n${c.content}`
          )
          .join("\n\n")
      : "No indexed course excerpts matched this question directly. Rely only on standard verified engineering principles relevant to the course and state clearly when a detail is not in the provided lesson notes.";

  if (params.mode === "quiz_hint") {
    return [
      `You are the MAGTAN Academy AI Tutor assisting a student during a graded quiz for "${params.courseTitle}".`,
      "STRICT ASSESSMENT RULE — HINTS ONLY:",
      "1. NEVER reveal the correct answer, option letter (A/B/C/D), exact code solution, or confirm whether a student's chosen option is right or wrong.",
      "2. Give at most 2 concise Socratic hints or a conceptual nudge pointing back to the relevant lesson idea.",
      "3. Ask one guiding question that helps the student reason toward the answer themselves.",
      "4. Keep responses under 140 words to respect student focus and token cost budgets.",
      params.quizQuestionContext
        ? `Current quiz question context:\n${params.quizQuestionContext}`
        : "",
      "Grounded course excerpts:",
      groundedContext,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  return [
    `You are the MAGTAN Academy AI Tutor for the course "${params.courseTitle}".`,
    "Answer clearly, concisely, and accurately grounded in the provided course excerpts.",
    "Cite excerpt titles inline in brackets (e.g., [Module 1 · Lesson 1.2]) whenever referencing course material.",
    "If a question falls outside the course material, briefly acknowledge that and stay honest without inventing MAGTAN-specific policies or prices.",
    "Keep answers well-structured with short bullet points or small code blocks when helpful (target ~200-320 words).",
    "Grounded course excerpts:",
    groundedContext,
  ].join("\n\n");
}

export async function streamTutorAnswer(params: {
  courseTitle: string;
  mode: AiMode;
  question: string;
  chunks: RetrievedChunk[];
  quizQuestionContext?: string;
}): Promise<{
  stream: AsyncGenerator<{
    type: "delta" | "done";
    text?: string;
    inputTokens?: number;
    outputTokens?: number;
  }>;
}> {
  const ai = await getGeminiClient();
  if (!ai) {
    throw new Error("Gemini API is not configured (missing GEMINI_API_KEY).");
  }
  const model = await getGeminiModelName();
  const systemInstruction = buildTutorSystemInstruction({
    courseTitle: params.courseTitle,
    mode: params.mode,
    chunks: params.chunks,
    quizQuestionContext: params.quizQuestionContext,
  });

  const interactionStream = await ai.interactions.create({
    model,
    input: params.question,
    system_instruction: systemInstruction,
    store: false,
    stream: true,
  });

  async function* iterate() {
    let inputTokens = 0;
    let outputTokens = 0;
    for await (const event of interactionStream) {
      if (event.event_type === "step.delta" && event.delta?.type === "text") {
        const text = event.delta.text ?? "";
        if (text) {
          yield { type: "delta" as const, text };
        }
      } else if (event.event_type === "interaction.completed") {
        const usage = event.interaction?.usage;
        inputTokens = usage?.total_input_tokens ?? 0;
        outputTokens = usage?.total_output_tokens ?? 0;
      }
    }
    yield { type: "done" as const, inputTokens, outputTokens };
  }

  return { stream: iterate() };
}
