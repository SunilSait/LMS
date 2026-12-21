import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") ? next : "/dashboard";

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="academic-card rounded-3xl p-8">
        <div className="text-xs font-semibold tracking-[0.14em] text-[#82561F] uppercase">
          Welcome Back
        </div>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
          Sign in to MAGTAN
        </h1>
        <p className="mt-2 text-sm text-[#4E5650]">
          Resume video lessons, join live Zoom classes, or review graded projects.
        </p>

        <div className="mt-6">
          <AuthForm mode="login" nextPath={safeNext} />
        </div>

        <p className="mt-6 text-center text-xs text-[#4E5650]">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-[#1B4332] hover:underline">
            Create a free account to watch Module 1
          </Link>
        </p>
      </div>
    </div>
  );
}
