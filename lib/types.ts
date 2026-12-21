export type UserRole = "student" | "teacher" | "admin";
export type CurrencyCode = "INR" | "USD";
export type CourseStatus = "draft" | "published" | "archived";
export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";
export type PurchaseType =
  | "single_course"
  | "bundle"
  | "subscription_monthly"
  | "subscription_yearly";
export type OrderStatus = "pending" | "paid" | "failed" | "refunded";
export type SubscriptionStatus = "active" | "cancelled" | "expired" | "past_due";
export type ProjectSubmissionStatus =
  | "submitted"
  | "in_review"
  | "graded"
  | "revision_requested";
export type LiveClassStatus =
  | "scheduled"
  | "live"
  | "ended"
  | "replay_processing"
  | "replay_ready";
export type AiMode = "study" | "quiz_hint";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  headline: string | null;
  gst_company_name: string | null;
  gst_number: string | null;
  billing_state: string | null;
  preferred_currency: CurrencyCode;
  ai_daily_limit_override: number | null;
  dpdp_consent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: CourseLevel;
  status: CourseStatus;
  instructor_id: string | null;
  instructor_name: string;
  instructor_title: string;
  thumbnail_url: string | null;
  price_inr: number; // in paise (e.g. 499900 = ₹4,999)
  price_usd: number; // in cents (e.g. 5900 = $59)
  estimated_hours: number;
  cohort_label: string;
  outcomes: string[];
  prerequisites: string[];
  tags: string[];
  rating: number;
  enrolled_count: number;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CourseModule {
  id: string;
  course_id: string;
  position: number;
  title: string;
  description: string;
  is_free_preview: boolean;
  lessons: Lesson[];
  quizzes?: Quiz[];
  projects?: ProjectBrief[];
}

export interface LessonCaption {
  language: string;
  label: string;
  vtt_url: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  course_id: string;
  position: number;
  title: string;
  summary: string;
  notes_markdown: string;
  duration_seconds: number;
  bunny_video_id: string | null;
  captions: LessonCaption[];
  is_free_preview: boolean;
  resource_links: { label: string; url: string }[];
  created_at: string;
}

export interface LessonProgress {
  lesson_id: string;
  course_id: string;
  position_seconds: number;
  duration_seconds: number;
  completed: boolean;
  completed_at: string | null;
  updated_at: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  explanation: string;
  options: { id: string; text: string }[];
  correct_option_id?: string; // omitted on client payload until graded
  hint: string;
}

export interface Quiz {
  id: string;
  course_id: string;
  module_id: string;
  title: string;
  description: string;
  pass_score_percent: number;
  time_limit_minutes: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  user_id: string;
  answers: Record<string, string>;
  score_percent: number;
  passed: boolean;
  correct_count: number;
  total_questions: number;
  submitted_at: string;
}

export interface ProjectRubricCriterion {
  id: string;
  label: string;
  description: string;
  max_points: number;
}

export interface ProjectBrief {
  id: string;
  course_id: string;
  module_id: string;
  title: string;
  brief_markdown: string;
  deliverables: string[];
  rubric: ProjectRubricCriterion[];
  pass_score_points: number;
  max_file_mb: number;
  peer_reviews_required: number;
}

export interface ProjectSubmission {
  id: string;
  project_id: string;
  course_id: string;
  user_id: string;
  student_name?: string;
  repo_url: string | null;
  summary: string;
  file_r2_key: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  status: ProjectSubmissionStatus;
  score_points: number | null;
  rubric_scores: Record<string, number> | null;
  teacher_feedback: string | null;
  graded_by: string | null;
  submitted_at: string;
  graded_at: string | null;
}

export interface PeerReview {
  id: string;
  submission_id: string;
  reviewer_id: string;
  reviewer_name?: string;
  rating: number;
  strengths: string;
  improvements: string;
  created_at: string;
}

export interface LiveClassSession {
  id: string;
  course_id: string;
  course_title?: string;
  course_slug?: string;
  title: string;
  description: string;
  batch_name: string;
  instructor_name: string;
  starts_at: string;
  duration_minutes: number;
  zoom_meeting_id: string | null;
  zoom_join_url: string | null;
  bunny_replay_video_id: string | null;
  capacity: number;
  registered_count: number;
  status: LiveClassStatus;
}

export interface BundleOffer {
  id: string;
  slug: string;
  title: string;
  description: string;
  course_ids: string[];
  discount_percent: number;
  min_courses: number;
  max_courses: number;
  price_inr: number;
  price_usd: number;
  is_active: boolean;
}

export interface SubscriptionPlan {
  id: string;
  code: "monthly" | "yearly";
  name: string;
  interval: "month" | "year";
  price_inr: number; // paise, excl. GST
  price_usd: number; // cents
  ai_daily_limit: number;
  razorpay_plan_id: string | null;
  highlights: string[];
}

export interface ForumThread {
  id: string;
  course_id: string;
  course_title?: string;
  lesson_id: string | null;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  title: string;
  body: string;
  tags: string[];
  is_resolved: boolean;
  upvotes: number;
  reply_count: number;
  created_at: string;
}

export interface ForumReply {
  id: string;
  thread_id: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  body: string;
  is_teacher_approved: boolean;
  upvotes: number;
  created_at: string;
}

export interface CertificateRecord {
  id: string;
  certificate_code: string;
  user_id: string;
  student_name: string;
  course_id: string;
  course_title: string;
  instructor_name: string;
  issued_at: string;
  grade_label: string;
  r2_pdf_key: string | null;
  is_revoked: boolean;
  revoked_reason: string | null;
  hours_completed: number;
}

export interface OrderRecord {
  id: string;
  user_id: string;
  purchase_type: PurchaseType;
  course_ids: string[];
  bundle_id: string | null;
  currency: CurrencyCode;
  subtotal_minor: number;
  gst_minor: number;
  total_minor: number;
  gst_rate_percent: number;
  invoice_number: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_subscription_id: string | null;
  status: OrderStatus;
  billing_name: string | null;
  billing_state: string | null;
  billing_gstin: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface ServiceHealth {
  id: string;
  name: string;
  purpose: string;
  configured: boolean;
  mode: "live" | "binding" | "missing";
  requiredEnv: string[];
  missingEnv: string[];
  notes: string;
}

export interface CourseDetail extends Course {
  modules: CourseModule[];
  upcoming_classes: LiveClassSession[];
}
