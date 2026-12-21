"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import type { UserRole } from "@/lib/types";

interface HeaderUser {
  email: string;
  fullName: string;
  role: UserRole;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/pricing", label: "Pricing" },
  { href: "/live-classes", label: "Live Classes" },
  { href: "/forum", label: "Q&A Forum" },
  { href: "/verify", label: "Verify Certificate" },
];

export function SiteHeader({ initialUser }: { initialUser: HeaderUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E4DDD0] bg-[#FAF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1B4332] text-[#FAF8F3] shadow-xs transition group-hover:bg-[#133124]">
            <BookOpen className="h-4 w-4" strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="font-display text-[17px] font-bold tracking-[0.04em] text-[#1C211E]">
              MAGTAN
            </div>
            <div className="text-[10px] font-semibold tracking-[0.16em] text-[#406B58] uppercase">
              Academy
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[#E7EFEA] text-[#1B4332]"
                    : "text-[#4E5650] hover:bg-[#F3EDE2] hover:text-[#1C211E]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {initialUser ? (
            <div className="flex items-center gap-2">
              {initialUser.role === "teacher" || initialUser.role === "admin" ? (
                <Link
                  href="/teacher"
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#406B58] hover:bg-[#E7EFEA]"
                >
                  Faculty
                </Link>
              ) : null}
              {initialUser.role === "admin" ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F6EFE2] px-2.5 py-1.5 text-xs font-semibold text-[#82561F] hover:bg-[#EFE2CB]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </Link>
              ) : null}
              <Link href="/dashboard" className="btn-forest px-3.5 py-2 text-sm">
                Dashboard
              </Link>
              <form action="/api/auth/signout" method="post">
                <button
                  type="submit"
                  title="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D3C9B7] text-[#4E5650] hover:bg-[#F3EDE2] hover:text-[#1C211E]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[#1C211E] hover:bg-[#F3EDE2]"
              >
                Sign in
              </Link>
              <Link href="/signup" className="btn-forest px-4 py-2 text-sm">
                Try Module 1 Free
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D3C9B7] text-[#1C211E] lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E4DDD0] bg-[#FAF8F3] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1C211E] hover:bg-[#F3EDE2]"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-[#E4DDD0] pt-2" />
            {initialUser ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn-forest mt-2 py-2.5 text-sm"
              >
                Go to Dashboard
              </Link>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-outline py-2 text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="btn-forest py-2 text-sm"
                >
                  Start Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
