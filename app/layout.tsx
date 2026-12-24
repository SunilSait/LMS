import type { Metadata } from "next";
import "./globals.css";
import { CurrencyProvider } from "@/components/CurrencyProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getSessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: {
    default: "MAGTAN Academy — Software, AI & Systems Engineering Courses",
    template: "%s | MAGTAN Academy",
  },
  description:
    "Learn software engineering and AI through practical projects, live classes and instructor feedback. Try the first module free and earn a verifiable certificate.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user, profile } = await getSessionUser();

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-[#FAF8F3] text-[#1C211E]">
        <CurrencyProvider>
          <SiteHeader
            initialUser={
              user
                ? {
                    email: user.email || "",
                    fullName: profile?.full_name || user.email?.split("@")[0] || "Learner",
                    role: profile?.role || "student",
                  }
                : null
            }
          />
          <main id="main" className="flex-1">{children}</main>
          <SiteFooter />
        </CurrencyProvider>
      </body>
    </html>
  );
}
