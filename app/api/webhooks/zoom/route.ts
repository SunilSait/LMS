import { NextResponse } from "next/server";
import {
  computeZoomValidationToken,
  verifyZoomWebhookSignature,
} from "@/lib/integrations/zoom";
import { inngest } from "@/lib/inngest/client";
import { logError, logInfo } from "@/lib/logger";

export async function POST(request: Request) {
  const rawBody = await request.text();
  let body: {
    event?: string;
    payload?: {
      plainToken?: string;
      object?: {
        id?: number | string;
        topic?: string;
        recording_files?: Array<{
          file_type?: string;
          download_url?: string;
        }>;
      };
    };
    download_token?: string;
  };

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Zoom endpoint URL validation CRC challenge
  if (body.event === "endpoint.url_validation" && body.payload?.plainToken) {
    const encryptedToken = await computeZoomValidationToken(body.payload.plainToken);
    if (!encryptedToken) {
      return NextResponse.json({ error: "ZOOM_WEBHOOK_SECRET_TOKEN not set." }, { status: 503 });
    }
    return NextResponse.json({
      plainToken: body.payload.plainToken,
      encryptedToken,
    });
  }

  const valid = await verifyZoomWebhookSignature({
    rawBody,
    timestamp: request.headers.get("x-zm-request-timestamp"),
    signature: request.headers.get("x-zm-signature"),
  });
  if (!valid) {
    return NextResponse.json({ error: "Invalid Zoom webhook signature." }, { status: 401 });
  }

  if (body.event === "recording.completed") {
    const meetingId = String(body.payload?.object?.id || "");
    const topic = body.payload?.object?.topic || "MAGTAN Live Batch";
    const mp4 = body.payload?.object?.recording_files?.find(
      (f) => f.file_type === "MP4" && f.download_url
    );
    if (meetingId && mp4?.download_url) {
      const urlWithToken = body.download_token
        ? `${mp4.download_url}?access_token=${encodeURIComponent(body.download_token)}`
        : mp4.download_url;
      try {
        await inngest.send({
          name: "magtan/zoom.recording.completed",
          data: { meetingId, topic, downloadUrl: urlWithToken },
        });
        logInfo("zoom.recording_queued_for_bunny", { meetingId, topic });
      } catch (err) {
        logError("zoom.inngest_dispatch_failed", err, { meetingId });
      }
    }
  }

  return NextResponse.json({ received: true });
}
