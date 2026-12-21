import { createSupabaseServerClient } from "./supabase/server";
import {
  FALLBACK_BUNDLES,
  FALLBACK_CERTIFICATES,
  FALLBACK_COURSES,
  FALLBACK_FORUM_REPLIES,
  FALLBACK_FORUM_THREADS,
  FALLBACK_LIVE_CLASSES,
  FALLBACK_PLANS,
  FALLBACK_PROJECTS,
  FALLBACK_QUIZZES,
  getFallbackCourseBySlug,
} from "./catalog-fallback";
import type {
  BundleOffer,
  CertificateRecord,
  Course,
  CourseDetail,
  CourseModule,
  ForumReply,
  ForumThread,
  Lesson,
  LiveClassSession,
  ProjectBrief,
  Quiz,
  SubscriptionPlan,
} from "./types";

export async function getPublishedCourses(): Promise<{
  courses: Course[];
  isLiveDb: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { courses: FALLBACK_COURSES, isLiveDb: false };
  }
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("status", "published")
    .order("is_featured", { ascending: false })
    .order("enrolled_count", { ascending: false });

  if (error || !data || data.length === 0) {
    return { courses: FALLBACK_COURSES, isLiveDb: false };
  }
  return { courses: data as Course[], isLiveDb: true };
}

export async function getCourseDetailBySlug(slug: string): Promise<{
  course: CourseDetail | null;
  isLiveDb: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { course: getFallbackCourseBySlug(slug), isLiveDb: false };
  }

  const { data: courseRow } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!courseRow) {
    return { course: getFallbackCourseBySlug(slug), isLiveDb: false };
  }

  const [modulesRes, lessonsRes, classesRes] = await Promise.all([
    supabase
      .from("course_modules")
      .select("*")
      .eq("course_id", courseRow.id)
      .order("position", { ascending: true }),
    supabase
      .from("lessons")
      .select("*")
      .eq("course_id", courseRow.id)
      .order("position", { ascending: true }),
    supabase
      .from("live_classes")
      .select("id,course_id,title,description,batch_name,instructor_name,starts_at,duration_minutes,zoom_meeting_id,zoom_join_url,bunny_replay_video_id,capacity,registered_count,status")
      .eq("course_id", courseRow.id)
      .order("starts_at", { ascending: true }),
  ]);

  const lessons = (lessonsRes.data ?? []) as Lesson[];
  const modules: CourseModule[] = (modulesRes.data ?? []).map((m) => ({
    ...(m as Omit<CourseModule, "lessons">),
    lessons: lessons.filter((l) => l.module_id === m.id),
  }));

  return {
    course: {
      ...(courseRow as Course),
      modules,
      upcoming_classes: (classesRes.data ?? []) as LiveClassSession[],
    },
    isLiveDb: true,
  };
}

export async function getPricingCatalog(): Promise<{
  courses: Course[];
  bundles: BundleOffer[];
  plans: SubscriptionPlan[];
  isLiveDb: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      courses: FALLBACK_COURSES,
      bundles: FALLBACK_BUNDLES,
      plans: FALLBACK_PLANS,
      isLiveDb: false,
    };
  }
  const [cRes, bRes, pRes] = await Promise.all([
    supabase.from("courses").select("*").eq("status", "published").order("title"),
    supabase.from("bundles").select("*").eq("is_active", true).order("discount_percent"),
    supabase.from("subscription_plans").select("*").eq("is_active", true).order("price_inr"),
  ]);

  return {
    courses: (cRes.data?.length ? cRes.data : FALLBACK_COURSES) as Course[],
    bundles: (bRes.data?.length ? bRes.data : FALLBACK_BUNDLES) as BundleOffer[],
    plans: (pRes.data?.length ? pRes.data : FALLBACK_PLANS) as SubscriptionPlan[],
    isLiveDb: Boolean(cRes.data?.length),
  };
}

export async function getLiveClasses(): Promise<{
  sessions: LiveClassSession[];
  isLiveDb: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { sessions: FALLBACK_LIVE_CLASSES, isLiveDb: false };
  }
  const { data } = await supabase
    .from("live_classes")
    .select(
      "id,course_id,title,description,batch_name,instructor_name,starts_at,duration_minutes,zoom_meeting_id,zoom_join_url,bunny_replay_video_id,capacity,registered_count,status,courses(title,slug)"
    )
    .order("starts_at", { ascending: true });

  if (!data || data.length === 0) {
    return { sessions: FALLBACK_LIVE_CLASSES, isLiveDb: false };
  }

  const mapped = data.map((row) => {
    const course = row.courses as unknown as { title?: string; slug?: string } | null;
    return {
      id: row.id,
      course_id: row.course_id,
      course_title: course?.title,
      course_slug: course?.slug,
      title: row.title,
      description: row.description,
      batch_name: row.batch_name,
      instructor_name: row.instructor_name,
      starts_at: row.starts_at,
      duration_minutes: row.duration_minutes,
      zoom_meeting_id: row.zoom_meeting_id,
      zoom_join_url: row.zoom_join_url,
      bunny_replay_video_id: row.bunny_replay_video_id,
      capacity: row.capacity,
      registered_count: row.registered_count,
      status: row.status,
    } as LiveClassSession;
  });

  return { sessions: mapped, isLiveDb: true };
}

export async function getForumThreads(courseId?: string): Promise<{
  threads: ForumThread[];
  isLiveDb: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const filtered = courseId
      ? FALLBACK_FORUM_THREADS.filter((t) => t.course_id === courseId)
      : FALLBACK_FORUM_THREADS;
    return { threads: filtered, isLiveDb: false };
  }

  let query = supabase
    .from("forum_threads")
    .select("*,courses(title),profiles(full_name,role)")
    .order("created_at", { ascending: false });
  if (courseId) query = query.eq("course_id", courseId);

  const { data } = await query;
  if (!data || data.length === 0) {
    return { threads: FALLBACK_FORUM_THREADS, isLiveDb: false };
  }

  const mapped: ForumThread[] = data.map((row) => {
    const course = row.courses as unknown as { title?: string } | null;
    const author = row.profiles as unknown as { full_name?: string; role?: string } | null;
    return {
      id: row.id,
      course_id: row.course_id,
      course_title: course?.title,
      lesson_id: row.lesson_id,
      author_id: row.author_id,
      author_name: author?.full_name || "MAGTAN Learner",
      author_role: (author?.role as ForumThread["author_role"]) || "student",
      title: row.title,
      body: row.body,
      tags: row.tags || [],
      is_resolved: row.is_resolved,
      upvotes: row.upvotes,
      reply_count: row.reply_count,
      created_at: row.created_at,
    };
  });
  return { threads: mapped, isLiveDb: true };
}

export async function getForumThreadById(id: string): Promise<{
  thread: ForumThread | null;
  replies: ForumReply[];
  isLiveDb: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      thread: FALLBACK_FORUM_THREADS.find((t) => t.id === id) ?? null,
      replies: FALLBACK_FORUM_REPLIES[id] ?? [],
      isLiveDb: false,
    };
  }
  const [tRes, rRes] = await Promise.all([
    supabase
      .from("forum_threads")
      .select("*,courses(title),profiles(full_name,role)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("forum_replies")
      .select("*,profiles!forum_replies_author_id_fkey(full_name,role)")
      .eq("thread_id", id)
      .order("is_teacher_approved", { ascending: false })
      .order("created_at", { ascending: true }),
  ]);

  if (!tRes.data) {
    return {
      thread: FALLBACK_FORUM_THREADS.find((t) => t.id === id) ?? null,
      replies: FALLBACK_FORUM_REPLIES[id] ?? [],
      isLiveDb: false,
    };
  }

  const course = tRes.data.courses as unknown as { title?: string } | null;
  const author = tRes.data.profiles as unknown as { full_name?: string; role?: string } | null;

  return {
    thread: {
      id: tRes.data.id,
      course_id: tRes.data.course_id,
      course_title: course?.title,
      lesson_id: tRes.data.lesson_id,
      author_id: tRes.data.author_id,
      author_name: author?.full_name || "MAGTAN Learner",
      author_role: (author?.role as ForumThread["author_role"]) || "student",
      title: tRes.data.title,
      body: tRes.data.body,
      tags: tRes.data.tags || [],
      is_resolved: tRes.data.is_resolved,
      upvotes: tRes.data.upvotes,
      reply_count: tRes.data.reply_count,
      created_at: tRes.data.created_at,
    },
    replies: (rRes.data ?? []).map((r) => {
      const rp = r.profiles as unknown as { full_name?: string; role?: string } | null;
      return {
        id: r.id,
        thread_id: r.thread_id,
        author_id: r.author_id,
        author_name: rp?.full_name || "MAGTAN Learner",
        author_role: (rp?.role as ForumReply["author_role"]) || "student",
        body: r.body,
        is_teacher_approved: r.is_teacher_approved,
        upvotes: r.upvotes,
        created_at: r.created_at,
      };
    }),
    isLiveDb: true,
  };
}

export async function getCertificateByCode(code: string): Promise<{
  certificate: CertificateRecord | null;
  isLiveDb: boolean;
}> {
  const normalized = code.trim().toUpperCase();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      certificate:
        FALLBACK_CERTIFICATES.find((c) => c.certificate_code === normalized) ?? null,
      isLiveDb: false,
    };
  }
  const { data } = await supabase
    .from("certificates")
    .select("*")
    .eq("certificate_code", normalized)
    .maybeSingle();

  if (data) {
    return { certificate: data as CertificateRecord, isLiveDb: true };
  }
  return {
    certificate:
      FALLBACK_CERTIFICATES.find((c) => c.certificate_code === normalized) ?? null,
    isLiveDb: false,
  };
}

export async function getQuizzesForCourse(courseId: string): Promise<Quiz[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return FALLBACK_QUIZZES.filter((q) => q.course_id === courseId);
  }
  const { data } = await supabase
    .from("quizzes")
    .select("id,course_id,module_id,title,description,pass_score_percent,time_limit_minutes,questions")
    .eq("course_id", courseId);

  if (!data || data.length === 0) {
    return FALLBACK_QUIZZES.filter((q) => q.course_id === courseId);
  }
  return (data as Quiz[]).map((q) => ({
    ...q,
    questions: (q.questions || []).map(({ correct_option_id: _omitted, ...safe }) => safe),
  }));
}

export async function getProjectsForCourse(courseId: string): Promise<ProjectBrief[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return FALLBACK_PROJECTS.filter((p) => p.course_id === courseId);
  }
  const { data } = await supabase.from("projects").select("*").eq("course_id", courseId);
  if (!data || data.length === 0) {
    return FALLBACK_PROJECTS.filter((p) => p.course_id === courseId);
  }
  return data as ProjectBrief[];
}
