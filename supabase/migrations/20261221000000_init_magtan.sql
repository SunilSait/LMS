-- ============================================================================
-- MAGTAN Course Website (LMS) — Initial Supabase PostgreSQL Schema
-- Includes: Auth profiles & roles, Courses/Modules/Lessons, Bunny video
-- tracking, Progress & Resume, Quizzes, Projects & Peer Reviews, Live Classes
-- (Zoom Pro -> Bunny replay), Bundles & Subscriptions, Razorpay Orders & GST
-- Invoices, Forum & Teacher-approved answers, AI Helper pgvector RAG & daily
-- quotas, QR Certificates, DPDP consent & audit log.
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
create type user_role as enum ('student', 'teacher', 'admin');
create type currency_code as enum ('INR', 'USD');
create type course_status as enum ('draft', 'published', 'archived');
create type course_level as enum ('Beginner', 'Intermediate', 'Advanced');
create type purchase_type as enum (
  'single_course',
  'bundle',
  'subscription_monthly',
  'subscription_yearly'
);
create type order_status as enum ('pending', 'paid', 'failed', 'refunded');
create type subscription_status as enum ('active', 'cancelled', 'expired', 'past_due');
create type project_submission_status as enum (
  'submitted',
  'in_review',
  'graded',
  'revision_requested'
);
create type live_class_status as enum (
  'scheduled',
  'live',
  'ended',
  'replay_processing',
  'replay_ready'
);

-- ----------------------------------------------------------------------------
-- Helper role functions (SECURITY DEFINER to prevent recursive RLS checks)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role user_role not null default 'student',
  avatar_url text,
  bio text,
  headline text,
  gst_company_name text,
  gst_number text,
  billing_state text,
  preferred_currency currency_code not null default 'INR',
  ai_daily_limit_override integer,
  dpdp_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.current_user_role()
returns user_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    'student'::user_role
  );
$$;

create or replace function public.is_teacher_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('teacher', 'admin')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Automatically create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, dpdp_consent_at)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case
      when (new.raw_user_meta_data ->> 'dpdp_consent')::boolean is true then now()
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Courses, Modules & Lessons (Single Publisher: MAGTAN team)
-- ----------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  category text not null default 'AI Engineering',
  level course_level not null default 'Intermediate',
  status course_status not null default 'draft',
  instructor_id uuid references public.profiles (id) on delete set null,
  instructor_name text not null,
  instructor_title text not null default 'Principal Faculty, MAGTAN',
  thumbnail_url text,
  price_inr integer not null default 499900, -- paise, excl. GST
  price_usd integer not null default 5900,   -- cents
  estimated_hours integer not null default 20,
  cohort_label text not null default 'Self-paced + Live Labs',
  outcomes text[] not null default '{}',
  prerequisites text[] not null default '{}',
  tags text[] not null default '{}',
  rating numeric(2,1) not null default 4.9,
  enrolled_count integer not null default 0,
  is_featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_courses_status on public.courses (status);
create index if not exists idx_courses_slug on public.courses (slug);

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position integer not null default 1,
  title text not null,
  description text not null default '',
  is_free_preview boolean not null default false, -- Module 1 = true
  created_at timestamptz not null default now(),
  unique (course_id, position)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  position integer not null default 1,
  title text not null,
  summary text not null default '',
  notes_markdown text not null default '',
  duration_seconds integer not null default 600,
  bunny_video_id text,
  captions jsonb not null default '[]'::jsonb, -- [{language,label,vtt_url}]
  resource_links jsonb not null default '[]'::jsonb, -- [{label,url}]
  is_free_preview boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, position)
);

create index if not exists idx_lessons_course on public.lessons (course_id);

-- ----------------------------------------------------------------------------
-- Pricing: Bundles (3-5 courses) & All-Access Pass Plans
-- ----------------------------------------------------------------------------
create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  course_ids uuid[] not null default '{}',
  discount_percent integer not null default 20 check (discount_percent between 0 and 60),
  min_courses integer not null default 3,
  max_courses integer not null default 5,
  price_inr integer not null, -- paise, excl. GST
  price_usd integer not null, -- cents
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('monthly', 'yearly')),
  name text not null,
  interval text not null check (interval in ('month', 'year')),
  price_inr integer not null,
  price_usd integer not null,
  ai_daily_limit integer not null default 100,
  razorpay_plan_id text,
  highlights text[] not null default '{}',
  is_active boolean not null default true
);

-- ----------------------------------------------------------------------------
-- Orders, GST Invoices, Subscriptions & Enrollments
-- ----------------------------------------------------------------------------
create sequence if not exists public.gst_invoice_seq start with 1;

create or replace function public.next_gst_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  seq_val bigint;
  fy_start integer;
  fy_end integer;
  cur_month integer;
  cur_year integer;
begin
  seq_val := nextval('public.gst_invoice_seq');
  cur_month := extract(month from now())::integer;
  cur_year := extract(year from now())::integer;
  if cur_month >= 4 then
    fy_start := cur_year;
    fy_end := (cur_year + 1) % 100;
  else
    fy_start := cur_year - 1;
    fy_end := cur_year % 100;
  end if;
  return format('MAG/%s-%s/%s', fy_start, lpad(fy_end::text, 2, '0'), lpad(seq_val::text, 5, '0'));
end;
$$;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  purchase_type purchase_type not null,
  course_ids uuid[] not null default '{}',
  bundle_id uuid references public.bundles (id) on delete set null,
  currency currency_code not null default 'INR',
  subtotal_minor integer not null,
  gst_minor integer not null default 0,
  total_minor integer not null,
  gst_rate_percent integer not null default 18,
  invoice_number text unique,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_subscription_id text,
  status order_status not null default 'pending',
  billing_name text,
  billing_state text,
  billing_gstin text,
  metadata jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders (user_id, created_at desc);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_code text not null references public.subscription_plans (code),
  razorpay_subscription_id text unique,
  status subscription_status not null default 'active',
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  source text not null default 'purchase', -- purchase | bundle | subscription | admin_grant
  enrolled_at timestamptz not null default now(),
  unique (user_id, course_id)
);

-- Check if a user currently has paid access to a course (direct or active pass)
create or replace function public.has_course_access(p_user_id uuid, p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1 from public.profiles
      where id = p_user_id and role in ('teacher', 'admin')
    )
    or exists (
      select 1 from public.enrollments
      where user_id = p_user_id and course_id = p_course_id
    )
    or exists (
      select 1 from public.subscriptions
      where user_id = p_user_id
        and status = 'active'
        and current_period_end > now()
    );
$$;

-- ----------------------------------------------------------------------------
-- Lesson Progress & Resume
-- ----------------------------------------------------------------------------
create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  position_seconds integer not null default 0,
  duration_seconds integer not null default 0,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- ----------------------------------------------------------------------------
-- Quizzes & Auto-marked Attempts
-- ----------------------------------------------------------------------------
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  module_id uuid not null references public.course_modules (id) on delete cascade,
  title text not null,
  description text not null default '',
  pass_score_percent integer not null default 70,
  time_limit_minutes integer not null default 20,
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score_percent integer not null,
  passed boolean not null,
  correct_count integer not null,
  total_questions integer not null,
  submitted_at timestamptz not null default now()
);

create index if not exists idx_quiz_attempts_user on public.quiz_attempts (user_id, quiz_id, submitted_at desc);

-- ----------------------------------------------------------------------------
-- Projects, Submissions (R2 files) & Peer Reviews
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  module_id uuid not null references public.course_modules (id) on delete cascade,
  title text not null,
  brief_markdown text not null,
  deliverables text[] not null default '{}',
  rubric jsonb not null default '[]'::jsonb,
  pass_score_points integer not null default 70,
  max_file_mb integer not null default 25,
  peer_reviews_required integer not null default 2,
  created_at timestamptz not null default now()
);

create table if not exists public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  repo_url text,
  summary text not null default '',
  file_r2_key text,
  file_name text,
  file_size_bytes integer,
  status project_submission_status not null default 'submitted',
  score_points integer,
  rubric_scores jsonb,
  teacher_feedback text,
  graded_by uuid references public.profiles (id) on delete set null,
  submitted_at timestamptz not null default now(),
  graded_at timestamptz
);

create table if not exists public.peer_reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.project_submissions (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  strengths text not null,
  improvements text not null,
  created_at timestamptz not null default now(),
  unique (submission_id, reviewer_id)
);

-- ----------------------------------------------------------------------------
-- Live Classes (Zoom Pro + automatic replay transfer to Bunny Stream)
-- ----------------------------------------------------------------------------
create table if not exists public.live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  description text not null default '',
  batch_name text not null default 'Batch 01',
  instructor_id uuid references public.profiles (id) on delete set null,
  instructor_name text not null,
  starts_at timestamptz not null,
  duration_minutes integer not null default 90,
  zoom_meeting_id text,
  zoom_join_url text,
  zoom_start_url text,
  bunny_replay_video_id text,
  capacity integer not null default 100,
  registered_count integer not null default 0,
  status live_class_status not null default 'scheduled',
  created_at timestamptz not null default now()
);

create table if not exists public.live_class_registrations (
  session_id uuid not null references public.live_classes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reminder_24h_sent_at timestamptz,
  reminder_1h_sent_at timestamptz,
  registered_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

-- ----------------------------------------------------------------------------
-- Question Forum & Teacher-Approved Answers
-- ----------------------------------------------------------------------------
create table if not exists public.forum_threads (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null,
  tags text[] not null default '{}',
  is_resolved boolean not null default false,
  upvotes integer not null default 0,
  reply_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.forum_threads (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  is_teacher_approved boolean not null default false,
  approved_by uuid references public.profiles (id) on delete set null,
  upvotes integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- AI Helper: Course Material Vector Chunks (pgvector 768) & Daily Quota
-- ----------------------------------------------------------------------------
create table if not exists public.course_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete cascade,
  source_title text not null,
  chunk_index integer not null default 0,
  content text not null,
  embedding vector(768),
  created_at timestamptz not null default now()
);

create index if not exists idx_knowledge_chunks_course on public.course_knowledge_chunks (course_id);
create index if not exists idx_knowledge_chunks_embedding
  on public.course_knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

create or replace function public.match_course_chunks(
  p_course_id uuid,
  p_query_embedding vector(768),
  p_match_count integer default 5
)
returns table (
  id uuid,
  lesson_id uuid,
  source_title text,
  content text,
  similarity double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    c.lesson_id,
    c.source_title,
    c.content,
    1 - (c.embedding <=> p_query_embedding) as similarity
  from public.course_knowledge_chunks c
  where c.course_id = p_course_id
    and c.embedding is not null
  order by c.embedding <=> p_query_embedding
  limit greatest(1, least(p_match_count, 10));
$$;

create table if not exists public.ai_usage_daily (
  user_id uuid not null references public.profiles (id) on delete cascade,
  usage_date date not null default current_date,
  question_count integer not null default 0,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  primary key (user_id, usage_date)
);

-- Atomic daily quota increment to prevent race conditions
create or replace function public.consume_ai_quota(
  p_user_id uuid,
  p_daily_limit integer
)
returns table (allowed boolean, used integer, daily_limit integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
begin
  insert into public.ai_usage_daily (user_id, usage_date, question_count)
  values (p_user_id, current_date, 0)
  on conflict (user_id, usage_date) do nothing;

  update public.ai_usage_daily
  set question_count = question_count + 1
  where user_id = p_user_id
    and usage_date = current_date
    and question_count < p_daily_limit
  returning question_count into v_used;

  if v_used is null then
    select question_count into v_used
    from public.ai_usage_daily
    where user_id = p_user_id and usage_date = current_date;
    return query select false, coalesce(v_used, p_daily_limit), p_daily_limit;
  else
    return query select true, v_used, p_daily_limit;
  end if;
end;
$$;

create table if not exists public.ai_chat_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  mode text not null check (mode in ('study', 'quiz_hint')),
  question text not null,
  answer text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Certificates (PDF in R2 + QR code verification)
-- ----------------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  student_name text not null,
  course_id uuid not null references public.courses (id) on delete cascade,
  course_title text not null,
  instructor_name text not null,
  grade_label text not null default 'Pass with Distinction',
  hours_completed integer not null default 20,
  r2_pdf_key text,
  is_revoked boolean not null default false,
  revoked_reason text,
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index if not exists idx_certificates_code on public.certificates (certificate_code);

-- Webhook idempotency table
create table if not exists public.webhook_events (
  provider text not null,
  event_id text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.bundles enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.orders enable row level security;
alter table public.subscriptions enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.projects enable row level security;
alter table public.project_submissions enable row level security;
alter table public.peer_reviews enable row level security;
alter table public.live_classes enable row level security;
alter table public.live_class_registrations enable row level security;
alter table public.forum_threads enable row level security;
alter table public.forum_replies enable row level security;
alter table public.course_knowledge_chunks enable row level security;
alter table public.ai_usage_daily enable row level security;
alter table public.ai_chat_logs enable row level security;
alter table public.certificates enable row level security;
alter table public.webhook_events enable row level security;

-- Profiles
create policy "profiles_select_self_or_staff" on public.profiles
  for select using (id = auth.uid() or public.is_teacher_or_admin());
create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin());

-- Catalog (public read on published courses)
create policy "courses_public_read" on public.courses
  for select using (status = 'published' or public.is_teacher_or_admin());
create policy "courses_staff_write" on public.courses
  for all using (public.is_teacher_or_admin());

create policy "modules_public_read" on public.course_modules
  for select using (
    exists (select 1 from public.courses c where c.id = course_id and (c.status = 'published' or public.is_teacher_or_admin()))
  );
create policy "modules_staff_write" on public.course_modules
  for all using (public.is_teacher_or_admin());

-- Lessons metadata visible for syllabus; video signing enforced in API route
create policy "lessons_public_read" on public.lessons
  for select using (
    exists (select 1 from public.courses c where c.id = course_id and (c.status = 'published' or public.is_teacher_or_admin()))
  );
create policy "lessons_staff_write" on public.lessons
  for all using (public.is_teacher_or_admin());

create policy "bundles_public_read" on public.bundles for select using (is_active = true or public.is_admin());
create policy "bundles_admin_write" on public.bundles for all using (public.is_admin());

create policy "plans_public_read" on public.subscription_plans for select using (is_active = true or public.is_admin());
create policy "plans_admin_write" on public.subscription_plans for all using (public.is_admin());

-- Orders, subscriptions, enrollments
create policy "orders_select_self_or_admin" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
create policy "orders_admin_all" on public.orders for all using (public.is_admin());

create policy "subs_select_self_or_admin" on public.subscriptions
  for select using (user_id = auth.uid() or public.is_admin());
create policy "subs_admin_all" on public.subscriptions for all using (public.is_admin());

create policy "enrollments_select_self_or_staff" on public.enrollments
  for select using (user_id = auth.uid() or public.is_teacher_or_admin());
create policy "enrollments_admin_all" on public.enrollments for all using (public.is_admin());

-- Progress
create policy "progress_self_all" on public.lesson_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "progress_staff_read" on public.lesson_progress
  for select using (public.is_teacher_or_admin());

-- Quizzes & attempts
create policy "quizzes_enrolled_read" on public.quizzes
  for select using (public.has_course_access(auth.uid(), course_id) or public.is_teacher_or_admin());
create policy "quizzes_staff_write" on public.quizzes
  for all using (public.is_teacher_or_admin());

create policy "quiz_attempts_self_read" on public.quiz_attempts
  for select using (user_id = auth.uid() or public.is_teacher_or_admin());

-- Projects, submissions & peer reviews
create policy "projects_enrolled_read" on public.projects
  for select using (public.has_course_access(auth.uid(), course_id) or public.is_teacher_or_admin());
create policy "projects_staff_write" on public.projects
  for all using (public.is_teacher_or_admin());

create policy "submissions_select" on public.project_submissions
  for select using (
    user_id = auth.uid()
    or public.is_teacher_or_admin()
    or public.has_course_access(auth.uid(), course_id)
  );
create policy "submissions_insert_self" on public.project_submissions
  for insert with check (user_id = auth.uid() and public.has_course_access(auth.uid(), course_id));
create policy "submissions_staff_update" on public.project_submissions
  for update using (public.is_teacher_or_admin());

create policy "peer_reviews_select" on public.peer_reviews
  for select using (
    reviewer_id = auth.uid()
    or public.is_teacher_or_admin()
    or exists (
      select 1 from public.project_submissions ps
      where ps.id = submission_id and ps.user_id = auth.uid()
    )
  );
create policy "peer_reviews_insert_self" on public.peer_reviews
  for insert with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from public.project_submissions ps
      where ps.id = submission_id and ps.user_id <> auth.uid()
        and public.has_course_access(auth.uid(), ps.course_id)
    )
  );

-- Live classes (public listing without zoom_start_url)
create policy "live_classes_public_read" on public.live_classes for select using (true);
create policy "live_classes_staff_write" on public.live_classes for all using (public.is_teacher_or_admin());
create policy "live_regs_self_all" on public.live_class_registrations
  for all using (user_id = auth.uid() or public.is_teacher_or_admin())
  with check (user_id = auth.uid());

-- Forum
create policy "forum_threads_read" on public.forum_threads for select using (true);
create policy "forum_threads_insert" on public.forum_threads
  for insert with check (auth.uid() = author_id);
create policy "forum_threads_staff_update" on public.forum_threads
  for update using (public.is_teacher_or_admin() or auth.uid() = author_id);

create policy "forum_replies_read" on public.forum_replies for select using (true);
create policy "forum_replies_insert" on public.forum_replies
  for insert with check (auth.uid() = author_id);
create policy "forum_replies_staff_update" on public.forum_replies
  for update using (public.is_teacher_or_admin());

-- AI chunks & usage
create policy "chunks_staff_all" on public.course_knowledge_chunks
  for all using (public.is_teacher_or_admin());
create policy "ai_usage_self_read" on public.ai_usage_daily
  for select using (user_id = auth.uid() or public.is_admin());
create policy "ai_logs_self_read" on public.ai_chat_logs
  for select using (user_id = auth.uid() or public.is_teacher_or_admin());

-- Certificates: public verification lookup by code
create policy "certificates_public_verify" on public.certificates for select using (true);
create policy "certificates_admin_write" on public.certificates for all using (public.is_admin());

-- Webhook events: service role only
create policy "webhooks_admin_read" on public.webhook_events for select using (public.is_admin());
