import { NextResponse } from "next/server";
import { z } from "zod";
import { getLiveClasses } from "@/lib/data";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createZoomMeeting, getZoomConfig } from "@/lib/integrations/zoom";

const CreateClassSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(4).max(160),
  description: z.string().max(1000).default(""),
  batchName: z.string().min(2).max(60).default("Cohort Batch"),
  startsAt: z.string().datetime(),
  durationMinutes: z.number().int().min(15).max(360).default(90),
  capacity: z.number().int().min(5).max(500).default(100),
});

export async function GET() {
  const { sessions, isLiveDb } = await getLiveClasses();
  return NextResponse.json({ sessions, isLiveDb });
}

export async function POST(request: Request) {
  const { supabase, user, profile } = await getSessionUser();
  if (!user || !supabase || !hasRole(profile, ["teacher", "admin"])) {
    return NextResponse.json({ error: "Teacher or admin role required." }, { status: 403 });
  }

  const parsed = CreateClassSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid live class payload." }, { status: 400 });
  }
  const input = parsed.data;

  let zoomMeetingId: string | null = null;
  let zoomJoinUrl: string | null = null;
  let zoomStartUrl: string | null = null;

  const zoomCfg = await getZoomConfig();
  if (zoomCfg) {
    const meeting = await createZoomMeeting({
      topic: `${input.batchName}: ${input.title}`,
      agenda: input.description,
      startTimeIso: input.startsAt,
      durationMinutes: input.durationMinutes,
    });
    zoomMeetingId = meeting.meetingId;
    zoomJoinUrl = meeting.joinUrl;
    zoomStartUrl = meeting.startUrl;
  }

  const { data: session, error } = await supabase
    .from("live_classes")
    .insert({
      course_id: input.courseId,
      title: input.title,
      description: input.description,
      batch_name: input.batchName,
      instructor_id: user.id,
      instructor_name: profile?.full_name || "MAGTAN Faculty",
      starts_at: input.startsAt,
      duration_minutes: input.durationMinutes,
      capacity: input.capacity,
      zoom_meeting_id: zoomMeetingId,
      zoom_join_url: zoomJoinUrl,
      zoom_start_url: zoomStartUrl,
      status: "scheduled",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({
    session,
    zoomCreated: Boolean(zoomMeetingId),
  }, { status: 201 });
}
