"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

export function VerifySearchForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/verify/${encodeURIComponent(cleaned)}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A625C]" />
        <input
          type="text"
          aria-label="Certificate ID"
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Certificate ID"
          className="font-mono-code w-full rounded-lg border border-[#D3C9B7] bg-[#FFFFFF] py-3 pr-4 pl-10 text-sm uppercase text-[#1C211E] placeholder:normal-case placeholder:font-sans placeholder:text-[#5A625C] focus:border-[#1B4332] focus:outline-none"
        />
      </div>
      <button type="submit" className="btn-forest px-6 py-3 text-sm">
        Verify Credential
      </button>
    </form>
  );
}
