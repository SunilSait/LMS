import Link from "next/link";
import { AuthForm } from "./AuthForm";

export function AccessPanel({ mode, nextPath }: { mode: "login" | "signup"; nextPath?: string }) {
  const signup = mode === "signup";
  return (
    <section className="academy-hero">
      <div className="site-width grid items-center justify-center gap-12 py-10 sm:py-16 lg:grid-cols-[1fr_0.93fr] lg:gap-20">
        <img src="/images/academy-studio.webp" alt="" width="1448" height="1086"
          className="hidden aspect-[1.05] w-full rounded-3xl object-cover lg:block" />
        <div className="academic-card mx-auto w-full max-w-[29rem] rounded-2xl p-5 sm:p-9">
          <p className="eyebrow">{signup ? "Get started" : "Welcome back"}</p>
          <h1 className="section-title mt-3 sm:text-3xl">
            {signup ? "Try Module 1 free" : "Sign in to MAGTAN"}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
            {signup
              ? "Create an account to try the first module of a course and ask the AI tutor questions."
              : "Continue your lessons, join a live class or review feedback on your projects."}
          </p>
          <div className="mt-6">
            <AuthForm mode={mode} nextPath={nextPath} />
          </div>
          <p className="mt-6 border-t border-rule pt-5 text-center text-sm text-ink-muted">
            {signup ? "Already have an account? " : "New to MAGTAN? "}
            <Link href={signup ? "/login" : "/signup"} className="font-semibold text-forest hover:underline">
              {signup ? "Sign in" : "Start learning free"}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
