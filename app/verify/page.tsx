import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { VerifySearchForm } from "@/components/VerifySearchForm";

export default function VerifyIndexPage() {
  return (
    <div className="academy-hero px-5 py-12 sm:py-20">
      <div className="academic-card mx-auto max-w-2xl rounded-2xl p-6 sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E7EFEA] text-[#1B4332]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="section-title mt-5">
          Verify a MAGTAN certificate
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4E5650]">
          Scan the QR code on the certificate or enter its ID to confirm the learner’s name, course and issue date. No sign-in required.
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
