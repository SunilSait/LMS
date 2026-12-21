import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { VerifySearchForm } from "@/components/VerifySearchForm";

export default function VerifyIndexPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="academic-card rounded-3xl p-8 sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E7EFEA] text-[#1B4332]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="font-display mt-5 text-3xl font-semibold text-[#1C211E] sm:text-4xl">
          Verify a MAGTAN Certificate
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4E5650]">
          Employers and academic institutions can confirm the authenticity of any MAGTAN Academy PDF certificate by scanning its QR code or entering its credential ID below. No sign-in required.
        </p>

        <div className="mt-7">
          <VerifySearchForm />
        </div>

        <div className="mt-6 rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-4 text-xs text-[#4E5650]">
          Want to inspect an example?{" "}
          <Link
            href="/verify/MAG-2026-8F4A2C91"
            className="font-mono-code font-semibold text-[#1B4332] underline"
          >
            MAG-2026-8F4A2C91
          </Link>
        </div>
      </div>
    </div>
  );
}
