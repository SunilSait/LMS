"use client";

import Link from "next/link";
import { ArrowUpRight, ChartNoAxesColumnIncreasing, Clock, Star, Users } from "lucide-react";
import type { CourseListing } from "@/lib/course-listing";
import { useCurrency } from "./CurrencyProvider";

export function CourseCard({ course }: { course: CourseListing }) {
  const { formatPrice } = useCurrency();

  return (
    <article className="academic-card academic-card-hover group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl focus-within:ring-2 focus-within:ring-forest">
      <div className="relative aspect-[2.12] overflow-hidden bg-forest">
        <img
          src={course.image}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute top-4 left-4 rounded-md bg-[#fff8e7] px-2.5 py-1 text-xs font-semibold text-forest-dark">
          {course.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium text-ink-muted">
          <span className="flex items-center gap-1.5">
            <ChartNoAxesColumnIncreasing size={16} className="text-sage" />{course.level}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={15} className="text-sage" />{course.estimated_hours} hours
          </span>
          {Number(course.rating) > 0 && (
            <span className="ml-auto flex items-center gap-1 font-semibold" aria-label={`Rated ${course.rating} out of 5`}>
              <Star size={15} className="fill-[#dfa63d] text-[#c18c2b]" />
              {Number(course.rating).toFixed(1)}
            </span>
          )}
        </div>
        <h3 className="font-display mt-3 text-xl leading-snug font-bold text-forest-dark">
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 focus:outline-none">
            {course.title}
          </Link>
        </h3>
        <p className="mt-2 mb-4 line-clamp-3 text-[15px] leading-relaxed text-ink-muted">{course.subtitle}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-sm text-ink-muted">
          <span>{course.instructor_name}</span>
          <span className="inline-flex items-center gap-1.5"><Users size={15} />{course.enrolled_count} learners</span>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-rule pt-4">
          <strong className="font-display text-xl text-forest">{formatPrice(course.price_inr, course.price_usd)}</strong>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest group-hover:underline">
            View syllabus <ArrowUpRight size={17} />
          </span>
        </div>
      </div>
    </article>
  );
}
