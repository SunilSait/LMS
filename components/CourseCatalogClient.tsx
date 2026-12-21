"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Course } from "@/lib/types";
import { CourseCard } from "./CourseCard";

export function CourseCatalogClient({ courses }: { courses: Course[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(courses.map((c) => c.category)))],
    [courses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (category !== "All" && c.category !== category) return false;
      if (level !== "All" && c.level !== level) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q)) ||
        c.instructor_name.toLowerCase().includes(q)
      );
    });
  }, [courses, query, category, level]);

  return (
    <div className="space-y-8">
      <div className="academic-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A625C]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, topics (RAG, pgvector, Razorpay), or faculty…"
            className="w-full rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] py-2.5 pr-4 pl-10 text-sm text-[#1C211E] placeholder:text-[#5A625C] focus:border-[#1B4332] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2.5 text-sm font-medium text-[#1C211E] focus:border-[#1B4332] focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Tracks" : cat}
              </option>
            ))}
          </select>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-lg border border-[#D3C9B7] bg-[#FAF8F3] px-3 py-2.5 text-sm font-medium text-[#1C211E] focus:border-[#1B4332] focus:outline-none"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="academic-card rounded-2xl p-12 text-center">
          <p className="font-display text-xl text-[#1C211E]">No matching courses found</p>
          <p className="mt-2 text-sm text-[#4E5650]">
            Try clearing your search or selecting &ldquo;All Tracks&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("All");
              setLevel("All");
            }}
            className="btn-outline mt-4 px-4 py-2 text-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
