import type { ReactNode } from "react";

export function PageIntro({ label, title, children }: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="academy-hero">
      <div className="site-width py-10 sm:py-14">
        <p className="eyebrow">{label}</p>
        <h1 className="section-title mt-3 sm:text-5xl">{title}</h1>
        <div className="mt-4 max-w-2xl text-base text-ink-muted sm:text-lg">{children}</div>
      </div>
    </section>
  );
}
