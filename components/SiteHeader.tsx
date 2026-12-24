"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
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

function isRouteActive(pathname: string, href: string) {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ initialUser }: { initialUser: HeaderUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const portalLinks = initialUser
    ? [
        ...(initialUser.role === "teacher" || initialUser.role === "admin"
          ? [{ href: "/teacher", label: "Faculty", icon: GraduationCap }]
          : []),
        ...(initialUser.role === "admin"
          ? [{ href: "/admin", label: "Admin", icon: ShieldCheck }]
          : []),
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      ]
    : [];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E4DDD0] bg-[#FAF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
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

        <nav className="hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition ${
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

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {initialUser ? (
            <div className="flex items-center gap-2">
              <div
                className="inline-flex items-center gap-0.5 rounded-xl border border-[#D3C9B7] bg-[#F3EDE2] p-1"
                role="navigation"
                aria-label="Workspace switcher"
              >
                {portalLinks.map((portal) => {
                  const Icon = portal.icon;
                  const active = isRouteActive(pathname, portal.href);
                  return (
                    <Link
                      key={portal.href}
                      href={portal.href}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#1B4332] text-[#FAF8F3] shadow-xs"
                          : "text-[#4E5650] hover:bg-[#FFFFFF]/70 hover:text-[#1C211E]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>{portal.label}</span>
                    </Link>
                  );
                })}
              </div>
              <form action="/api/auth/signout" method="post">
                <button
                  type="submit"
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D3C9B7] bg-white text-[#4E5650] transition hover:border-[#1B4332] hover:bg-[#F3EDE2] hover:text-[#1B4332]"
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
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isRouteActive(pathname, item.href)
                    ? "bg-[#E7EFEA] text-[#1B4332]"
                    : "text-[#1C211E] hover:bg-[#F3EDE2]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-[#E4DDD0] pt-2" />
            {initialUser ? (
              <div className="flex flex-col gap-1.5">
                {portalLinks.map((portal) => {
                  const Icon = portal.icon;
                  const active = isRouteActive(pathname, portal.href);
                  return (
                    <Link
                      key={portal.href}
                      href={portal.href}
                      onClick={() => setMobileOpen(false)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                        active
                          ? "bg-[#1B4332] text-[#FAF8F3]"
                          : "border border-[#D3C9B7] bg-white text-[#1C211E]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {portal.label}
                    </Link>
                  );
                })}
              </div>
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
