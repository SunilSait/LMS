import { getConfiguredSecret } from "../env";
import { sha256Hex } from "../utils";

export interface BunnyConfig {
  libraryId: string;
  apiKey: string;
  tokenAuthKey: string;
  cdnHostname: string;
}

export async function getBunnyConfig(): Promise<BunnyConfig | null> {
  const libraryId = await getConfiguredSecret("BUNNY_STREAM_LIBRARY_ID");
  const apiKey = await getConfiguredSecret("BUNNY_STREAM_API_KEY");
  const tokenAuthKey = await getConfiguredSecret("BUNNY_STREAM_TOKEN_AUTH_KEY");
  const cdnHostname = await getConfiguredSecret("BUNNY_STREAM_CDN_HOSTNAME");
  if (!libraryId || !apiKey || !tokenAuthKey || !cdnHostname) return null;
  return { libraryId, apiKey, tokenAuthKey, cdnHostname };
}

/**
 * Generates an expiring Bunny Stream token-authenticated iframe URL.
 * Formula per Bunny docs: SHA256(token_security_key + video_id + expiration_unix)
 */
export async function signBunnyEmbedUrl(
  videoId: string,
  ttlSeconds = 3600
): Promise<{ embedUrl: string; expiresAt: number } | null> {
  const cfg = await getBunnyConfig();
  if (!cfg) return null;
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const token = await sha256Hex(`${cfg.tokenAuthKey}${videoId}${expiresAt}`);
  const embedUrl = `https://iframe.mediadelivery.net/embed/${encodeURIComponent(
    cfg.libraryId
  )}/${encodeURIComponent(videoId)}?token=${token}&expires=${expiresAt}&preload=true&responsive=true`;
  return { embedUrl, expiresAt };
}

export async function createBunnyVideo(title: string): Promise<{
  guid: string;
  tusUploadUrl: string;
  authorizationSignature: string;
  authorizationExpire: number;
  libraryId: string;
}> {
  const cfg = await getBunnyConfig();
  if (!cfg) {
    throw new Error("Bunny Stream is not configured.");
  }
  const res = await fetch(
    `https://video.bunnycdn.com/library/${encodeURIComponent(cfg.libraryId)}/videos`,
    {
      method: "POST",
      headers: {
        AccessKey: cfg.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Bunny create video failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { guid: string };
  const expiration = Math.floor(Date.now() / 1000) + 60 * 60 * 2;
  const authorizationSignature = await sha256Hex(
    `${cfg.libraryId}${cfg.apiKey}${expiration}${data.guid}`
  );
  return {
    guid: data.guid,
    libraryId: cfg.libraryId,
    tusUploadUrl: "https://video.bunnycdn.com/tusupload",
    authorizationSignature,
    authorizationExpire: expiration,
  };
}

/**
 * Pulls a Zoom cloud recording directly into Bunny Stream to stay well within
 * Zoom Pro's 10 GB cloud recording cap.
 */
export async function importExternalVideoToBunny(params: {
  sourceUrl: string;
  title: string;
}): Promise<{ guid: string }> {
  const cfg = await getBunnyConfig();
  if (!cfg) {
    throw new Error("Bunny Stream is not configured.");
  }
  const res = await fetch(
    `https://video.bunnycdn.com/library/${encodeURIComponent(cfg.libraryId)}/videos/fetch`,
    {
      method: "POST",
      headers: {
        AccessKey: cfg.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: params.sourceUrl,
        title: params.title,
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Bunny remote fetch failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { id?: string; guid?: string };
  const guid = data.guid || data.id;
  if (!guid) {
    throw new Error("Bunny remote fetch returned no video identifier.");
  }
  return { guid };
}

export async function getBunnyVideoDetails(videoId: string): Promise<{
  guid: string;
  status: number;
  length: number;
  captions: { srclang: string; label: string }[];
}> {
  const cfg = await getBunnyConfig();
  if (!cfg) throw new Error("Bunny Stream is not configured.");
  const res = await fetch(
    `https://video.bunnycdn.com/library/${encodeURIComponent(cfg.libraryId)}/videos/${encodeURIComponent(
      videoId
    )}`,
    {
      headers: { AccessKey: cfg.apiKey },
    }
  );
  if (!res.ok) {
    throw new Error(`Bunny get video failed (${res.status})`);
  }
  return (await res.json()) as {
    guid: string;
    status: number;
    length: number;
    captions: { srclang: string; label: string }[];
  };
}
