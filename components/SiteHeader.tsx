"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, GraduationCap, LayoutDashboard, LogOut, Menu, ShieldCheck, Tags, X } from "lucide-react";
import type { UserRole } from "@/lib/types";
import { getBundleDiscountPercent } from "@/lib/pricing";
import { AcademyLogo } from "./AcademyLogo";

interface HeaderUser {
  email: string;
  fullName: string;
  role: UserRole;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/live-classes", label: "Live classes" },
  { href: "/pricing", label: "Pricing" },
  { href: "/forum", label: "Q&A forum" },
  { href: "/verify", label: "Verify certificate" },
];

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({ initialUser }: { initialUser: HeaderUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => setMobileOpen(false), [pathname]);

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

  const account = initialUser ? (
    <>
      {portalLinks.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={isRouteActive(pathname, href) ? "page" : undefined}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-forest-soft aria-[current]:bg-forest aria-[current]:text-white">
          <Icon size={16} />{label}
        </Link>
      ))}
      <form action="/api/auth/signout" method="post">
        <button type="submit" title="Sign out" aria-label="Sign out" className="btn-outline w-full p-2.5 text-sm">
          <LogOut size={16} /><span className="xl:hidden">Sign out</span>
        </button>
      </form>
    </>
  ) : (
    <>
      <Link href="/login" className="btn-outline bg-transparent px-5 py-2.5 text-sm">Sign in</Link>
      <Link href="/signup" className="btn-forest px-5 py-2.5 text-sm">
        Get started <ArrowRight size={16} />
      </Link>
    </>
  );

  const links = NAV_LINKS.map(({ href, label }) => (
    <Link key={href} href={href} aria-current={isRouteActive(pathname, href) ? "page" : undefined}
      className="nav-link">
      {label}
    </Link>
  ));

  const wideMenu = initialUser && initialUser.role !== "student";
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-4">Skip to content</a>
      {pathname === "/" && (
        <div className="no-print flex flex-wrap items-center justify-center gap-x-3 bg-[#142f27] px-3 py-2.5 text-center text-xs text-white sm:text-sm">
          <span className="inline-flex items-center gap-2">
            <Tags className="text-[#f1cc88]" size={16} />
            Save up to {getBundleDiscountPercent(5)}% on course bundles
          </span>
          <Link href="/pricing#bundle-builder" className="inline-flex items-center gap-1.5 font-semibold text-[#f5d499] hover:underline">
            Build a bundle <ArrowRight size={14} />
          </Link>
        </div>
      )}
      <header className="no-print sticky top-0 z-40 border-b border-[#e8e0d1] bg-[#fffdf8]/95 text-forest-dark backdrop-blur-md"
        onKeyDown={(event) => {
          if (event.key === "Escape" && mobileOpen) {
            setMobileOpen(false);
            toggle.current?.focus();
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMobileOpen(false);
        }}
      >
        <div className="site-width flex h-[68px] items-center justify-between gap-4 sm:h-[76px]">
          <AcademyLogo />
          <nav aria-label="Primary" className={`hidden items-center gap-5 xl:gap-8 ${wideMenu ? "xl:flex" : "lg:flex"}`}>
            {links}
          </nav>
          <div className={`hidden shrink-0 items-center gap-2.5 ${wideMenu ? "xl:flex" : "lg:flex"}`}>
            {account}
          </div>
          <div className={`flex items-center gap-2 ${wideMenu ? "xl:hidden" : "lg:hidden"}`}>
            <Link href={initialUser ? "/dashboard" : "/login"} className="px-2 py-2 text-sm font-semibold max-[359px]:hidden">
              {initialUser ? "Dashboard" : "Sign in"}
            </Link>
            <button ref={toggle} type="button" aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen} aria-controls="mobile-navigation"
              onClick={() => setMobileOpen((open) => !open)}
              className="btn-outline size-10 bg-transparent">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <nav id="mobile-navigation" aria-label="Mobile" hidden={!mobileOpen}
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-x-0 top-full max-h-[75dvh] overflow-auto border-y border-rule bg-[#fffdf8] shadow-lg ${wideMenu ? "xl:hidden" : "lg:hidden"}`}>
          <div className="site-width flex flex-col py-4">
            {links}
            <div className={`mt-4 flex gap-2 border-t border-rule pt-4 ${initialUser ? "flex-col" : "*:flex-1"}`}>
              {account}
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}
