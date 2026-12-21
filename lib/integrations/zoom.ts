import { getConfiguredSecret } from "../env";
import { constantTimeEqual, hmacSha256Hex } from "../utils";

export interface ZoomConfig {
  accountId: string;
  clientId: string;
  clientSecret: string;
  webhookSecretToken?: string;
  hostEmail?: string;
}

export async function getZoomConfig(): Promise<ZoomConfig | null> {
  const accountId = await getConfiguredSecret("ZOOM_ACCOUNT_ID");
  const clientId = await getConfiguredSecret("ZOOM_CLIENT_ID");
  const clientSecret = await getConfiguredSecret("ZOOM_CLIENT_SECRET");
  if (!accountId || !clientId || !clientSecret) return null;
  const webhookSecretToken = await getConfiguredSecret("ZOOM_WEBHOOK_SECRET_TOKEN");
  const hostEmail = await getConfiguredSecret("ZOOM_HOST_EMAIL");
  return { accountId, clientId, clientSecret, webhookSecretToken, hostEmail };
}

async function getZoomAccessToken(cfg: ZoomConfig): Promise<string> {
  const basic = btoa(`${cfg.clientId}:${cfg.clientSecret}`);
  const res = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(
      cfg.accountId
    )}`,
    {
      method: "POST",
      headers: { Authorization: `Basic ${basic}` },
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Zoom OAuth failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function createZoomMeeting(params: {
  topic: string;
  agenda: string;
  startTimeIso: string;
  durationMinutes: number;
}): Promise<{ meetingId: string; joinUrl: string; startUrl: string }> {
  const cfg = await getZoomConfig();
  if (!cfg) {
    throw new Error("Zoom Pro is not configured.");
  }
  const token = await getZoomAccessToken(cfg);
  const userId = cfg.hostEmail || "me";
  const res = await fetch(
    `https://api.zoom.us/v2/users/${encodeURIComponent(userId)}/meetings`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic: params.topic,
        agenda: params.agenda,
        type: 2, // Scheduled meeting
        start_time: params.startTimeIso,
        duration: params.durationMinutes,
        settings: {
          auto_recording: "cloud",
          waiting_room: true,
          mute_upon_entry: true,
          join_before_host: false,
          registrants_email_notification: false,
        },
      }),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Zoom meeting creation failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as {
    id: number;
    join_url: string;
    start_url: string;
  };
  return {
    meetingId: String(data.id),
    joinUrl: data.join_url,
    startUrl: data.start_url,
  };
}

export async function computeZoomValidationToken(
  plainToken: string
): Promise<string | null> {
  const secret = await getConfiguredSecret("ZOOM_WEBHOOK_SECRET_TOKEN");
  if (!secret) return null;
  return hmacSha256Hex(secret, plainToken);
}

export async function verifyZoomWebhookSignature(params: {
  rawBody: string;
  timestamp: string | null;
  signature: string | null;
}): Promise<boolean> {
  if (!params.timestamp || !params.signature) return false;
  const secret = await getConfiguredSecret("ZOOM_WEBHOOK_SECRET_TOKEN");
  if (!secret) return false;
  const message = `v0:${params.timestamp}:${params.rawBody}`;
  const expected = `v0=${await hmacSha256Hex(secret, message)}`;
  return constantTimeEqual(expected, params.signature);
}

export async function getZoomDownloadHeaders(): Promise<Record<string, string>> {
  const cfg = await getZoomConfig();
  if (!cfg) return {};
  const token = await getZoomAccessToken(cfg);
  return { Authorization: `Bearer ${token}` };
}
