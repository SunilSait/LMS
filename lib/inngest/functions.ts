import { inngest } from "./client";
import { createSupabaseAdminClient } from "../supabase/admin";
import {
  sendCertificateIssuedEmail,
  sendGstInvoiceEmail,
  sendLiveClassReminderEmail,
  sendProjectGradedEmail,
} from "../integrations/resend";
import { importExternalVideoToBunny } from "../integrations/bunny";
import { generateAndStoreCertificatePdf } from "../certificates/generator";
import { getSiteUrl } from "../utils";
import { logError, logInfo } from "../logger";
import type { CurrencyCode } from "../types";

export const sendOrderInvoiceEmailJob = inngest.createFunction(
  { id: "send-order-invoice-email", triggers: [{ event: "magtan/order.paid" }] },
  async ({ event, step }) => {
    const data = event.data as {
      orderId: string;
      email: string;
      studentName: string;
      invoiceNumber: string;
      itemLabel: string;
      currency: CurrencyCode;
      subtotalMinor: number;
      gstMinor: number;
      totalMinor: number;
    };

    return step.run("send-resend-invoice", async () => {
      const res = await sendGstInvoiceEmail({
        to: data.email,
        studentName: data.studentName,
        invoiceNumber: data.invoiceNumber,
        itemLabel: data.itemLabel,
        currency: data.currency,
        subtotalMinor: data.subtotalMinor,
        gstMinor: data.gstMinor,
        totalMinor: data.totalMinor,
        orderId: data.orderId,
      });
      logInfo("inngest.invoice_email", { orderId: data.orderId, ...res });
      return res;
    });
  }
);

export const scheduleLiveClassRemindersJob = inngest.createFunction(
  {
    id: "schedule-live-class-reminders",
    triggers: [{ event: "magtan/liveclass.registered" }],
  },
  async ({ event, step }) => {
    const data = event.data as {
      sessionId: string;
      userId: string;
      email: string;
      studentName: string;
      sessionTitle: string;
      startsAt: string;
      joinUrl: string | null;
    };

    const startMs = new Date(data.startsAt).getTime();
    const remind24h = startMs - 24 * 60 * 60 * 1000;
    const remind1h = startMs - 60 * 60 * 1000;

    if (remind24h > Date.now()) {
      await step.sleepUntil("wait-24h-reminder", new Date(remind24h));
      await step.run("send-24h-reminder", async () => {
        const res = await sendLiveClassReminderEmail({
          to: data.email,
          studentName: data.studentName,
          sessionTitle: data.sessionTitle,
          startsAt: data.startsAt,
          joinUrl: data.joinUrl,
          windowLabel: "24 hours",
        });
        const admin = await createSupabaseAdminClient();
        if (admin && res.sent) {
          await admin
            .from("live_class_registrations")
            .update({ reminder_24h_sent_at: new Date().toISOString() })
            .eq("session_id", data.sessionId)
            .eq("user_id", data.userId);
        }
        return res;
      });
    }

    if (remind1h > Date.now()) {
      await step.sleepUntil("wait-1h-reminder", new Date(remind1h));
      await step.run("send-1h-reminder", async () => {
        const res = await sendLiveClassReminderEmail({
          to: data.email,
          studentName: data.studentName,
          sessionTitle: data.sessionTitle,
          startsAt: data.startsAt,
          joinUrl: data.joinUrl,
          windowLabel: "1 hour",
        });
        const admin = await createSupabaseAdminClient();
        if (admin && res.sent) {
          await admin
            .from("live_class_registrations")
            .update({ reminder_1h_sent_at: new Date().toISOString() })
            .eq("session_id", data.sessionId)
            .eq("user_id", data.userId);
        }
        return res;
      });
    }

    return { scheduled: true };
  }
);

export const transferZoomRecordingToBunnyJob = inngest.createFunction(
  {
    id: "transfer-zoom-recording-to-bunny",
    triggers: [{ event: "magtan/zoom.recording.completed" }],
  },
  async ({ event, step }) => {
    const data = event.data as {
      meetingId: string;
      topic: string;
      downloadUrl: string;
    };

    const uploaded = await step.run("push-to-bunny-stream", async () => {
      return importExternalVideoToBunny({
        sourceUrl: data.downloadUrl,
        title: `Live Replay: ${data.topic}`,
      });
    });

    await step.run("update-live-class-replay-id", async () => {
      const admin = await createSupabaseAdminClient();
      if (!admin) return { updated: false };
      const { error } = await admin
        .from("live_classes")
        .update({
          bunny_replay_video_id: uploaded.guid,
          status: "replay_ready",
        })
        .eq("zoom_meeting_id", data.meetingId);
      if (error) {
        logError("inngest.zoom_transfer_update_failed", error, {
          meetingId: data.meetingId,
        });
        throw error;
      }
      logInfo("inngest.zoom_replay_ready", {
        meetingId: data.meetingId,
        bunnyVideoId: uploaded.guid,
      });
      return { updated: true, bunnyVideoId: uploaded.guid };
    });

    return uploaded;
  }
);

export const issueCertificateJob = inngest.createFunction(
  { id: "issue-certificate-pdf", triggers: [{ event: "magtan/certificate.issue" }] },
  async ({ event, step }) => {
    const data = event.data as {
      certificateId: string;
      certificateCode: string;
      email: string;
      studentName: string;
      courseTitle: string;
      instructorName: string;
      issuedAt: string;
      gradeLabel: string;
      hoursCompleted: number;
    };

    const stored = await step.run("generate-and-upload-r2", async () => {
      const { r2Key } = await generateAndStoreCertificatePdf({
        certificateCode: data.certificateCode,
        studentName: data.studentName,
        courseTitle: data.courseTitle,
        instructorName: data.instructorName,
        issuedAt: data.issuedAt,
        gradeLabel: data.gradeLabel,
        hoursCompleted: data.hoursCompleted,
      });
      const admin = await createSupabaseAdminClient();
      if (admin && r2Key) {
        await admin
          .from("certificates")
          .update({ r2_pdf_key: r2Key })
          .eq("id", data.certificateId);
      }
      return { r2Key };
    });

    await step.run("email-student-certificate", async () => {
      const base = getSiteUrl();
      return sendCertificateIssuedEmail({
        to: data.email,
        studentName: data.studentName,
        courseTitle: data.courseTitle,
        certificateCode: data.certificateCode,
        verifyUrl: `${base}/verify/${encodeURIComponent(data.certificateCode)}`,
        pdfUrl: `${base}/api/certificates/${encodeURIComponent(data.certificateCode)}/pdf`,
      });
    });

    return stored;
  }
);

export const notifyProjectGradedJob = inngest.createFunction(
  { id: "notify-project-graded", triggers: [{ event: "magtan/project.graded" }] },
  async ({ event, step }) => {
    const data = event.data as {
      email: string;
      studentName: string;
      projectTitle: string;
      scorePoints: number;
      passScorePoints: number;
      feedback: string;
      courseSlug: string;
      projectId: string;
    };
    return step.run("send-graded-email", () =>
      sendProjectGradedEmail({
        to: data.email,
        studentName: data.studentName,
        projectTitle: data.projectTitle,
        scorePoints: data.scorePoints,
        passScorePoints: data.passScorePoints,
        feedback: data.feedback,
        courseSlug: data.courseSlug,
        projectId: data.projectId,
      })
    );
  }
);

export const allInngestFunctions = [
  sendOrderInvoiceEmailJob,
  scheduleLiveClassRemindersJob,
  transferZoomRecordingToBunnyJob,
  issueCertificateJob,
  notifyProjectGradedJob,
];
