import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Award, BookOpen, ChevronDown, Layers, LayoutGrid,
  MonitorPlay, Plus, Video,
} from "lucide-react";
import { CourseCatalogClient } from "@/components/CourseCatalogClient";
import { getPricingCatalog } from "@/lib/data";
import { courseListing } from "@/lib/course-listing";
import { getBundleDiscountPercent } from "@/lib/pricing";
import { formatMoney } from "@/lib/utils";
import { getSessionUser } from "@/lib/supabase/server";

const steps = [
  {
    title: "Try your first module for free",
    description: "Create a free account, choose a course and watch the first set of captioned lessons. You can pick up where you left off.",
    href: "/courses", label: "Browse the catalog",
  },
  {
    title: "Build alongside other developers",
    description: "Join a live coding session, get hints from the AI tutor and ask instructors for help when you get stuck.",
    href: "/forum", label: "Visit the Q&A forum",
  },
  {
    title: "Get feedback and earn a certificate",
    description: "Check your understanding with quizzes and submit your project for review. Share your certificate on LinkedIn or let an employer verify it by QR code.",
    href: "/verify/MAG-2026-8F4A2C91", label: "View a sample certificate",
  },
];

const questions = [
  {
    title: "What can I try before paying?",
    answer: "Sign up for a free account to watch the first module of each available course and ask the AI tutor about the lessons. You can enrol when you’re ready to continue.",
  },
  {
    title: "How do I choose the right course?",
    answer: "Filter the catalog by skill level or search for a tool you want to learn. Each course page lists prerequisites, learning outcomes and a module-by-module syllabus.",
  },
  {
    title: "What happens if I miss a live class?",
    answer: "Look in the replay archive on the live classes page. When a recording is available, you can open it from there and catch up in your course.",
  },
  {
    title: "Can I get help during a quiz?",
    answer: "The AI tutor gives hints during quizzes. After you submit, review your score and retry the questions to practise the concepts you missed.",
  },
  {
    title: "How can an employer verify my certificate?",
    answer: "An employer can scan the QR code on the PDF or enter the certificate ID on our verification page. The result shows your name, course and issue date without requiring an account.",
  },
];

export default async function HomePage() {
  const [{ courses, plans }, { user }] = await Promise.all([getPricingCatalog(), getSessionUser()]);
  const catalog = [...courses]
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || b.enrolled_count - a.enrolled_count)
    .map(courseListing);
  const monthly = plans.find((plan) => plan.code === "monthly");
  const yearly = plans.find((plan) => plan.code === "yearly");
  const options = [
    {
      icon: BookOpen, name: "Single course",
      price: `From ${formatMoney(Math.min(...courses.map((c) => c.price_inr)))}`,
      detail: "Focus on one skill with lifetime access to the course and its projects.",
      href: "/courses", label: "Choose a course",
    },
    {
      icon: Layers, name: "Course bundle",
      price: `Save up to ${getBundleDiscountPercent(5)}%`,
      detail: "Combine three to five courses. Your discount updates as you add courses.",
      href: "/pricing#bundle-builder", label: "Build a bundle",
    },
    {
      icon: LayoutGrid, name: "All-Access Pass",
      price: monthly ? `${formatMoney(monthly.price_inr)} / month` : "See plans",
      detail: `Study any course in the catalog.${yearly ? ` Choose annual access for ${formatMoney(yearly.price_inr)} per year.` : ""}`,
      href: "/pricing", label: "Compare plans",
    },
  ];

  return (
    <div className="bg-[#fffdf8]">
      <section className="academy-hero overflow-hidden">
        <div className="site-width grid items-center gap-10 py-10 sm:py-12 md:grid-cols-[1.03fr_1fr] md:gap-[5%] lg:py-14">
          <div>
            <p className="eyebrow">Software &amp; AI engineering</p>
            <h1 className="font-display mt-4 text-[clamp(1.75rem,9vw,3.2rem)] leading-[1.1] font-extrabold tracking-[-0.045em] text-forest-dark md:text-[clamp(2.1rem,4.25vw,3.6rem)]">
              Learn from experts.<br />
              Build real projects.<br />
              <span className="text-[#986821]">Grow your career.</span>
            </h1>
            <p className="mt-5 max-w-[31rem] text-base leading-[1.6] text-[#46544c] lg:text-lg">
              Master AI, full-stack development, and cloud engineering through hands-on courses, live coding labs, and feedback from working engineers.
            </p>
            <div className="mt-7 grid grid-cols-2 items-center gap-2 min-[470px]:flex min-[470px]:gap-3 max-[359px]:grid-cols-1">
              <Link href={user ? "/dashboard" : "/signup"} className="btn-forest min-h-12 whitespace-nowrap px-2 text-sm min-[470px]:px-5 md:max-lg:px-3 lg:px-6 lg:text-[15px]">
                {user ? "Go to dashboard" : "Start learning free"} <ArrowRight size={18} className="max-[470px]:hidden" />
              </Link>
              <a href="#courses" className="btn-outline min-h-12 whitespace-nowrap border-forest bg-transparent px-2 text-sm min-[470px]:px-5 md:max-lg:px-3 lg:px-6 lg:text-[15px]">
                Explore courses <ChevronDown size={17} />
              </a>
            </div>
          </div>

          <div className="studio-photo relative isolate mx-auto w-full max-w-xl">
            <img
              src="/images/academy-studio.webp" width="1448" height="1086" fetchPriority="high"
              alt="A developer working on a laptop alongside classmates in a sunlit coding studio"
              className="aspect-[4/3] w-full rounded-[1.25rem] object-cover shadow-[0_12px_32px_-15px_#49382055] md:aspect-[1.1] lg:aspect-[1.33]"
            />
            <Link href="/live-classes" className="group absolute bottom-4 left-4 flex items-center gap-3 rounded-xl border border-white bg-[#fffef9] px-4 py-3 shadow-[0_8px_28px_-6px_#11271945] transition-transform hover:-translate-y-1 sm:bottom-7 md:-left-5 lg:-left-7">
              <span className="grid size-11 place-items-center rounded-full bg-[#e6f0e8] text-forest">
                <Video size={22} strokeWidth={1.9} />
              </span>
              <span className="grid gap-0.5">
                <strong className="font-display text-[15px] font-bold text-forest-dark">Live classes</strong>
                <span className="flex items-center gap-1 text-[13px] font-medium text-sage group-hover:underline">
                  View schedule <ArrowUpRight size={14} />
                </span>
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section id="courses" className="site-width scroll-mt-[74px] py-10 sm:py-12 lg:pb-16">
        <CourseCatalogClient courses={catalog} preview />
      </section>

      <section className="bg-[#f6f0e4]">
        <div className="site-width grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-20 lg:py-20">
          <div className="relative">
            <img src="/images/live-cohort-banner.jpg" alt="A microphone and laptop set up for a live lesson"
              className="aspect-[5/3] w-full rounded-2xl object-cover object-right lg:aspect-[1.1]" loading="lazy" />
            <Link href="/live-classes" className="btn-forest absolute bottom-5 left-5 gap-3 px-5 py-3 text-sm">
              <MonitorPlay size={18} /> Classes &amp; replays <ArrowRight size={16} />
            </Link>
          </div>
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="section-title mt-3">From first lesson to certificate</h2>
            <ol className="mt-7 space-y-6">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="font-display grid size-9 shrink-0 place-items-center rounded-full bg-forest text-sm font-bold text-white">{index + 1}</span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-forest-dark">{step.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink-muted">{step.description}</p>
                    <Link href={step.href} className="text-link mt-2">{step.label}<ArrowRight size={15} /></Link>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="site-width py-14 lg:py-20">
        <h2 className="section-title">Choose how you enrol</h2>
        <p className="mt-3 text-ink-muted">Try Module 1 free before you decide. Prices exclude 18% GST.</p>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {options.map(({ icon: Icon, ...option }) => (
            <Link href={option.href} key={option.name}
              className="academic-card academic-card-hover group flex flex-col rounded-2xl p-6 lg:p-8">
              <h3 className="flex items-center gap-2.5 font-semibold text-sage"><Icon size={20} />{option.name}</h3>
              <p className="font-display mt-4 text-2xl font-bold text-forest-dark lg:text-3xl">{option.price}</p>
              <p className="mt-3 mb-6 leading-relaxed text-ink-muted">{option.detail}</p>
              <span className="text-link mt-auto group-hover:underline">{option.label} <ArrowRight size={16} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-t border-rule bg-paper">
        <div className="site-width grid gap-7 py-14 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:py-20">
          <div>
            <h2 className="section-title">Frequently asked questions</h2>
            <Link className="text-link mt-5" href="/verify"><Award size={19} /> Verify a certificate <ArrowRight size={16} /></Link>
          </div>
          <div className="divide-y divide-rule border-y border-rule">
            {questions.map((question) => (
              <details key={question.title} className="group">
                <summary className="flex list-none items-center justify-between gap-4 py-5 text-lg font-semibold text-forest-dark [&::-webkit-details-marker]:hidden">
                  {question.title} <Plus className="shrink-0 transition-transform group-open:rotate-45" size={20} />
                </summary>
                <p className="pb-5 leading-relaxed text-ink-muted">{question.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
