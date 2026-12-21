"use client";

import { useState, type FormEvent } from "react";
import { Bot, Loader2, Lock, Send, Sparkles } from "lucide-react";
import type { AiMode } from "@/lib/types";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ title: string; similarity: number }>;
  error?: boolean;
}

export function AiTutorPanel({
  courseId,
  courseTitle,
  lessonId,
  mode = "study",
  quizQuestionContext,
  initialDailyLimit = 25,
}: {
  courseId: string;
  courseTitle: string;
  lessonId?: string | null;
  mode?: AiMode;
  quizQuestionContext?: string;
  initialDailyLimit?: number;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [quota, setQuota] = useState<{ used: number; dailyLimit: number } | null>(null);

  const isHintMode = mode === "quiz_hint";

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || streaming) return;

    setInput("");
    setMessages((prev) => [
      ...prev,
      { role: "user", content: question },
      { role: "assistant", content: "" },
    ]);
    setStreaming(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          courseTitle,
          lessonId,
          mode,
          question,
          quizQuestionContext,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content:
              errData.error ||
              (res.status === 401
                ? "Please sign in to ask the AI Tutor."
                : "Unable to contact Gemini AI Tutor right now."),
            error: true,
          };
          return next;
        });
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const chunk of lines) {
          const trimmed = chunk.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const evt = JSON.parse(jsonStr) as {
              type: "meta" | "delta" | "done" | "error";
              text?: string;
              error?: string;
              sources?: Array<{ title: string; similarity: number }>;
              quota?: { used: number; dailyLimit: number };
            };
            if (evt.type === "meta") {
              if (evt.quota) setQuota({ used: evt.quota.used, dailyLimit: evt.quota.dailyLimit });
              if (evt.sources) {
                setMessages((prev) => {
                  const next = [...prev];
                  next[next.length - 1] = {
                    ...next[next.length - 1],
                    sources: evt.sources,
                  };
                  return next;
                });
              }
            } else if (evt.type === "delta" && evt.text) {
              setMessages((prev) => {
                const next = [...prev];
                next[next.length - 1] = {
                  ...next[next.length - 1],
                  content: next[next.length - 1].content + evt.text,
                };
                return next;
              });
            } else if (evt.type === "error") {
              setMessages((prev) => {
                const next = [...prev];
                next[next.length - 1] = {
                  role: "assistant",
                  content: evt.error || "Stream error occurred.",
                  error: true,
                };
                return next;
              });
            }
          } catch {
            // skip malformed frame
          }
        }
      }
    } catch {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: "assistant",
          content: "Network error reaching AI Tutor.",
          error: true,
        };
        return next;
      });
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-full min-h-[420px] flex-col rounded-2xl border border-[#E4DDD0] bg-[#FFFFFF]">
      <div
        className={`flex items-center justify-between gap-2 rounded-t-2xl border-b px-4 py-3 ${
          isHintMode
            ? "border-[#E8D7BC] bg-[#F6EFE2]"
            : "border-[#E4DDD0] bg-[#E7EFEA]/60"
        }`}
      >
        <div className="flex items-center gap-2">
          {isHintMode ? (
            <Lock className="h-4 w-4 text-[#82561F]" />
          ) : (
            <Bot className="h-4 w-4 text-[#1B4332]" />
          )}
          <div>
            <div className="text-xs font-semibold text-[#1C211E]">
              {isHintMode ? "AI Tutor · Hints-Only Mode" : "AI Tutor · Gemini 3.5 Flash-Lite"}
            </div>
            <div className="text-[11px] text-[#4E5650]">
              {isHintMode
                ? "Guides reasoning without revealing answers"
                : "Grounded in indexed course notes"}
            </div>
          </div>
        </div>
        <span className="font-mono-code rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1B4332] border border-[#E4DDD0]">
          {quota ? `${quota.used}/${quota.dailyLimit}` : `Limit ${initialDailyLimit}/day`}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs leading-relaxed">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D3C9B7] bg-[#FAF8F3] p-4 text-[#4E5650]">
            <Sparkles className="mb-2 h-4 w-4 text-[#82561F]" />
            {isHintMode ? (
              <p>
                Stuck on a quiz question? Describe what you&rsquo;re considering. The tutor will offer a gentle conceptual hint without giving away the answer letter.
              </p>
            ) : (
              <p>
                Ask anything about <strong>{courseTitle}</strong> — e.g., &ldquo;Explain why we use HNSW with 768-dim vectors&rdquo; or &ldquo;Walk through the atomic quota SQL.&rdquo;
              </p>
            )}
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-xl px-3.5 py-2.5 ${
                msg.role === "user"
                  ? "ml-6 bg-[#1B4332] text-[#FAF8F3]"
                  : msg.error
                    ? "mr-4 border border-[#E6C7C2] bg-[#FBF2F0] text-[#7A271A]"
                    : "mr-4 border border-[#E4DDD0] bg-[#FAF8F3] text-[#1C211E]"
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content || (streaming && idx === messages.length - 1 ? "Thinking…" : "")}</div>
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1 border-t border-[#E4DDD0] pt-2">
                  {msg.sources.map((s, sIdx) => (
                    <span
                      key={sIdx}
                      className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#406B58] border border-[#E4DDD0]"
                    >
                      {s.title}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[#E4DDD0] p-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={streaming}
          placeholder={
            isHintMode ? "Ask for a hint on this question…" : "Ask about this lesson…"
          }
          className="flex-1 rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C211E] focus:border-[#1B4332] focus:outline-none"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="btn-forest h-8 w-8 shrink-0 rounded-lg p-0"
          aria-label="Send question"
        >
          {streaming ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
        </button>
      </form>
    </div>
  );
}
