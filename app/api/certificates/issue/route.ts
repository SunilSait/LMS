import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasRole } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { generateCertificateCode } from "@/lib/utils";
import { generateAndStoreCertificatePdf } from "@/lib/certificates/generator";
import { inngest } from "@/lib/inngest/client";
import { logError } from "@/lib/logger";

const IssueSchema = z.object({
  userId: z.string().uuid(),
  courseId: z.string().uuid(),
  gradeLabel: z.string().max(60).default("Pass with Distinction"),
});

export async function POST(request: Request) {
  const { user, profile } = await getSessionUser();
  if (!user || !hasRole(profile, ["admin"])) {
    return NextResponse.json({ error: "Admin role required to issue certificates." }, { status: 403 });
  }

  const admin = await createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Supabase service key not configured." }, { status: 503 });
  }

  const parsed = IssueSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid issue payload." }, { status: 400 });
  }

  const [studentRes, courseRes] = await Promise.all([
    admin.from("profiles").select("id, full_name, email").eq("id", parsed.data.userId).single(),
    admin.from("courses").select("id, title, instructor_name, estimated_hours").eq("id", parsed.data.courseId).single(),
  ]);

  if (!studentRes.data || !courseRes.data) {
    return NextResponse.json({ error: "Student or course not found." }, { status: 404 });
  }

  const certificateCode = generateCertificateCode();
  const issuedAt = new Date().toISOString();

  const { r2Key } = await generateAndStoreCertificatePdf({
    certificateCode,
    studentName: studentRes.data.full_name || studentRes.data.email,
    courseTitle: courseRes.data.title,
    instructorName: courseRes.data.instructor_name,
    issuedAt,
    gradeLabel: parsed.data.gradeLabel,
    hoursCompleted: courseRes.data.estimated_hours,
  });

  const { data: cert, error } = await admin
    .from("certificates")
    .upsert(
      {
        certificate_code: certificateCode,
        user_id: studentRes.data.id,
        student_name: studentRes.data.full_name || studentRes.data.email,
        course_id: courseRes.data.id,
        course_title: courseRes.data.title,
        instructor_name: courseRes.data.instructor_name,
        grade_label: parsed.data.gradeLabel,
        hours_completed: courseRes.data.estimated_hours,
        r2_pdf_key: r2Key,
        issued_at: issuedAt,
        is_revoked: false,
      },
      { onConflict: "user_id,course_id" }
    )
    .select("*")
    .single();

  if (error || !cert) {
    return NextResponse.json({ error: error?.message || "Failed to save certificate." }, { status: 500 });
  }

  try {
    await inngest.send({
      name: "magtan/certificate.issue",
      data: {
        certificateId: cert.id,
        certificateCode: cert.certificate_code,
        email: studentRes.data.email,
        studentName: cert.student_name,
        courseTitle: cert.course_title,
        instructorName: cert.instructor_name,
        issuedAt: cert.issued_at,
        gradeLabel: cert.grade_label,
        hoursCompleted: cert.hours_completed,
      },
    });
  } catch (err) {
    logError("certificate.inngest_failed", err, { certificateCode: cert.certificate_code });
  }

  return NextResponse.json({ certificate: cert });
}
