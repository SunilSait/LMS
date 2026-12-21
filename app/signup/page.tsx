import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="academic-card rounded-3xl p-8">
        <div className="text-xs font-semibold tracking-[0.14em] text-[#1B4332] uppercase">
          Try Before Buying
        </div>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#1C211E]">
          Watch Module 1 free
        </h1>
        <p className="mt-2 text-sm text-[#4E5650]">
          Sign up with email to unlock Module 1 of every MAGTAN engineering course and test our AI Tutor before paying.
        </p>

        <div className="mt-6">
          <AuthForm mode="signup" nextPath="/dashboard" />
        </div>

        <p className="mt-6 text-center text-xs text-[#4E5650]">
          Already enrolled?{" "}
          <Link href="/login" className="font-semibold text-[#1B4332] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
