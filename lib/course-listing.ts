import type { Course } from "./types";

const CATEGORY_IMAGES: Record<string, string> = {
  "AI Engineering": "/images/cat-ai-engineering.jpg",
  "Full-Stack & Edge": "/images/cat-fullstack-edge.jpg",
  "Backend & Systems": "/images/cat-backend-systems.jpg",
  "Cloud & DevOps": "/images/cat-cloud-devops.jpg",
};

export function courseImage(course: Course) {
  return course.thumbnail_url || CATEGORY_IMAGES[course.category] || "/images/cat-ai-engineering.jpg";
}

// The local fallback contains whole lessons. Send only listing fields to the browser.
export function courseListing(course: Course) {
  const {
    id, slug, title, subtitle, category, level, instructor_name, tags, rating,
    enrolled_count, estimated_hours, price_inr, price_usd,
  } = course;
  return {
    id, slug, title, subtitle, category, level, instructor_name, tags, rating,
    enrolled_count, estimated_hours, price_inr, price_usd, image: courseImage(course),
  };
}

export type CourseListing = ReturnType<typeof courseListing>;
