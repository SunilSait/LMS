"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import type { CourseListing } from "@/lib/course-listing";
import { CourseCard } from "./CourseCard";

export function CourseCatalogClient({ courses, preview = false }: {
  courses: CourseListing[];
  preview?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [expanded, setExpanded] = useState(false);
  const categories = ["", ...new Set(courses.map((c) => c.category).filter(Boolean))];
  const search = query.trim().toLowerCase();
  const filtered = courses.filter((c) =>
    (!category || c.category === category) &&
    (!level || c.level === level) &&
    (!search || [c.title, c.subtitle, c.category, c.level, c.instructor_name, ...c.tags]
      .some((value) => value.toLowerCase().includes(search)))
  );
  const visible = preview && !expanded ? filtered.slice(0, 3) : filtered;

  function resetFilters() {
    setQuery("");
    setCategory("");
    setLevel("");
    setExpanded(false);
  }

  return (
    <div>
      {preview && (
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 className="section-title">Explore courses</h2>
          <Link className="text-link shrink-0 max-sm:text-sm" href="/courses">
            View all <span className="hidden sm:inline">{courses.length} courses</span><ArrowRight size={17} />
          </Link>
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Course category">
          {categories.map((cat) => (
            <button key={cat} type="button" aria-pressed={category === cat}
              onClick={() => { setCategory(cat); setExpanded(false); }}
              className="rounded-full border border-[#dcd7c9] px-3 py-2 text-[13px] font-medium text-[#394840] transition-colors hover:border-forest aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-white sm:px-4 sm:text-sm">
              {cat || "All courses"}
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <label className="relative min-w-40 grow">
            <span className="sr-only">Search courses, topics or instructors</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sage" size={17} />
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setExpanded(false); }}
              placeholder="Search courses…"
              className="h-11 w-full rounded-lg border border-[#dcd7c9] bg-white pr-3 pl-10 text-ink placeholder:text-ink-subtle sm:h-10 sm:w-60 sm:text-sm"
            />
          </label>
          {!preview && (
            <select aria-label="Course level" value={level} onChange={(e) => setLevel(e.target.value)}
              className="h-11 rounded-lg border border-[#dcd7c9] bg-white px-3 text-sm font-medium text-forest-dark sm:h-10">
              <option value="">All levels</option>
              {["Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}
            </select>
          )}
        </div>
      </div>
      <p role="status" className={preview ? "sr-only" : "mb-4 text-sm text-ink-muted"}>
        {visible.length === filtered.length ? filtered.length : `Showing ${visible.length} of ${filtered.length}`} {filtered.length === 1 ? "course" : "courses"}
      </p>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-rule bg-white px-4 py-12 text-center">
          <p className="font-display text-xl font-semibold">No matching courses</p>
          <p className="mt-2 text-ink-muted">Try another topic or clear your filters.</p>
          <button type="button" onClick={resetFilters} className="btn-outline mt-5 px-5 py-2 text-sm">Reset filters</button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((course) => <CourseCard key={course.id} course={course} />)}
        </div>
      )}
      {preview && filtered.length > 3 && (
        <div className="mt-8 text-center">
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="btn-outline bg-transparent px-5 py-3 text-sm">
            {expanded ? "Show fewer courses" : `Show all ${filtered.length} courses`}
            <ChevronDown size={16} className={expanded ? "rotate-180" : ""} />
          </button>
        </div>
      )}
    </div>
  );
}
