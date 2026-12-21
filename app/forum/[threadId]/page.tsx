import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getForumThreadById } from "@/lib/data";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { ForumReplyClient } from "@/components/ForumReplyClient";

export default async function ForumThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { threadId } = await params;
  const [{ thread, replies }, { profile }] = await Promise.all([
    getForumThreadById(threadId),
    getSessionUser(),
  ]);
  if (!thread) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/forum"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#406B58] hover:text-[#1B4332]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Forum
      </Link>

      <article className="academic-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#82561F]">{thread.course_title}</span>
          {thread.is_resolved && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E7EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
              <CheckCircle2 className="h-3 w-3" />
              Resolved
            </span>
          )}
        </div>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
          {thread.title}
        </h1>
        <p className="mt-1 text-xs text-[#5A625C]">
          Asked by {thread.author_name} · {formatDate(thread.created_at)}
        </p>
        <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-[#2D3430]">
          {thread.body}
        </p>
      </article>

      <ForumReplyClient
        threadId={thread.id}
        initialReplies={replies}
        canApprove={hasRole(profile, ["teacher", "admin"])}
      />
    </div>
  );
}
