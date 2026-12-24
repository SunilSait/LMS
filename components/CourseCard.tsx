"use client";

import Link from "next/link";
import { ArrowRight, Clock, Star, Users } from "lucide-react";
import type { Course } from "@/lib/types";
import { useCurrency } from "./CurrencyProvider";

const CATEGORY_SWATCHES: Record<string, string> = {
  "AI Engineering": "bg-[#1B4332] text-[#FAF8F3]",
  "Full-Stack & Edge": "bg-[#2D4F40] text-[#FAF8F3]",
  "Backend & Systems": "bg-[#24322B] text-[#FAF8F3]",
  "Cloud & DevOps": "bg-[#1F3A3D] text-[#FAF8F3]",
};

const CATEGORY_IMAGES: Record<string, string> = {
  "AI Engineering": "/images/cat-ai-engineering.jpg",
  "Full-Stack & Edge": "/images/cat-fullstack-edge.jpg",
  "Backend & Systems": "/images/cat-backend-systems.jpg",
  "Cloud & DevOps": "/images/cat-cloud-devops.jpg",
};

export function CourseCard({ course }: { course: Course }) {
  const { formatPrice } = useCurrency();
  const swatch = CATEGORY_SWATCHES[course.category] || "bg-[#1B4332] text-[#FAF8F3]";
  const imageSrc = CATEGORY_IMAGES[course.category] || "/images/cat-ai-engineering.jpg";

  return (
    <article className="academic-card academic-card-hover group flex h-full flex-col overflow-hidden rounded-2xl">
      <div className={`relative flex h-44 flex-col justify-between overflow-hidden p-5 ${swatch}`}>
        <img
          src={imageSrc}
          alt={`${course.category} visual`}
          className="absolute inset-0 h-full w-full object-cover object-right transition-transform duration-500 ease-out group-hover:scale-105"
          loading="lazy"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-[#0F241B]/90 via-[#153326]/65 to-[#153326]/20"
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-[#0F241B]/55 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#FAF8F3] backdrop-blur-sm">
            {course.category}
          </span>
          <span className="rounded-full bg-[#F6EFE2] px-2.5 py-0.5 text-[11px] font-semibold text-[#82561F]">
            Module 1 Free
          </span>
        </div>
        <div className="relative z-10">
          <div className="text-[11px] font-medium tracking-[0.1em] text-[#DCEBE3] uppercase">
            {course.level} · {course.cohort_label}
          </div>
          <h3 className="font-display mt-1 text-xl leading-snug font-semibold text-[#FAF8F3]">
            {course.title}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm leading-relaxed text-[#4E5650] line-clamp-3">
          {course.subtitle}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {course.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-[#E4DDD0] bg-[#FAF8F3] px-2 py-0.5 text-[11px] font-medium text-[#4E5650]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#E4DDD0] py-2.5 text-xs text-[#4E5650]">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#406B58]" />
            <span>{course.estimated_hours}h</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#406B58]" />
            <span>{course.enrolled_count}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-[#9A6B2F] text-[#82561F]" />
            <span>{Number(course.rating).toFixed(1)}</span>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <div className="text-[11px] font-medium text-[#5A625C]">Single course</div>
            <div className="text-lg font-bold tracking-tight text-[#1C211E]">
              {formatPrice(course.price_inr, course.price_usd)}
            </div>
          </div>
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E7EFEA] px-3.5 py-2 text-xs font-semibold text-[#1B4332] transition hover:bg-[#1B4332] hover:text-[#FAF8F3]"
          >
            View syllabus
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
