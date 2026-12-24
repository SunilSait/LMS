"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm({
  mode,
  nextPath = "/dashboard",
}: {
  mode: "login" | "signup";
  nextPath?: string;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [useMagicLink, setUseMagicLink] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (mode === "signup" && !dpdpConsent) {
      setMessage({
        kind: "err",
        text: "Please agree to the Privacy Policy (India DPDP Act consent) to create an account.",
      });
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setMessage({
        kind: "err",
        text: "Supabase Auth is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
      });
      return;
    }

    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(nextPath)}`;
      if (useMagicLink) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: redirectTo,
            data: mode === "signup" ? { full_name: fullName, dpdp_consent: true } : undefined,
          },
        });
        if (error) throw error;
        setMessage({
          kind: "ok",
          text: "Magic sign-in link sent! Check your inbox to complete sign-in.",
        });
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: { full_name: fullName, dpdp_consent: true },
          },
        });
        if (error) throw error;
        setMessage({
          kind: "ok",
          text: "Account created! Check your email to confirm and unlock free Module 1 lessons.",
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = nextPath;
      }
    } catch (err) {
      setMessage({
        kind: "err",
        text: err instanceof Error ? err.message : "Authentication failed.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mode === "signup" && (
        <div>
          <label htmlFor="full-name" className="block text-sm font-semibold text-forest-dark">Full name</label>
          <input
            id="full-name"
            autoComplete="name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Priya Venkatesh"
            className="mt-1.5 w-full rounded-lg border border-[#D3C9B7] bg-[#FFFFFF] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
          />
        </div>
      )}

      <div>
        <label htmlFor="auth-email" className="block text-sm font-semibold text-forest-dark">Email address</label>
        <input
          id="auth-email"
          autoComplete="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1.5 w-full rounded-lg border border-[#D3C9B7] bg-[#FFFFFF] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
        />
      </div>

      {!useMagicLink && (
        <div>
          <label htmlFor="auth-password" className="block text-sm font-semibold text-forest-dark">Password</label>
          <input
            id="auth-password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1.5 w-full rounded-lg border border-[#D3C9B7] bg-[#FFFFFF] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:outline-none"
          />
        </div>
      )}

      {mode === "signup" && (
        <label className="flex items-start gap-2.5 rounded-lg border border-[#E4DDD0] bg-[#FAF8F3] p-3 text-xs text-[#4E5650]">
          <input
            type="checkbox"
            checked={dpdpConsent}
            onChange={(e) => setDpdpConsent(e.target.checked)}
            className="mt-0.5 accent-[#1B4332]"
          />
          <span>
            I consent to MAGTAN Academy processing my account and learning progress under India&rsquo;s DPDP Act 2023. Read our{" "}
            <Link href="/privacy" className="font-semibold text-[#1B4332] underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" className="font-semibold text-[#1B4332] underline">
              Terms
            </Link>
            .
          </span>
        </label>
      )}

      <button type="submit" disabled={loading} className="btn-forest w-full py-3 text-sm">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        <span>
          {useMagicLink
            ? "Send Magic Sign-In Link"
            : mode === "signup"
              ? "Create free account"
              : "Sign In"}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setUseMagicLink((v) => !v)}
        className="flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#406B58] hover:text-[#1B4332]"
      >
        <MailCheck className="h-3.5 w-3.5" />
        {useMagicLink ? "Use password instead" : "Prefer a passwordless magic link?"}
      </button>

      {message && (
        <div role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
            message.kind === "ok"
              ? "border-[#B7D4C3] bg-[#E7EFEA] text-[#1B4332]"
              : "border-[#E6C7C2] bg-[#FBF2F0] text-[#7A271A]"
          }`}
        >
          {message.text}
        </div>
      )}
    </form>
  );
}
