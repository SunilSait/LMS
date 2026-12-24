import type { ServiceHealth } from "./types";

interface R2PutOptionsLike {
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
    contentDisposition?: string;
  };
  customMetadata?: Record<string, string>;
}

interface R2ObjectBodyLike {
  body: ReadableStream<Uint8Array>;
  httpMetadata?: {
    contentType?: string;
  };
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface R2BucketLike {
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | ReadableStream<Uint8Array> | string | Blob,
    options?: R2PutOptionsLike
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBodyLike | null>;
  delete(key: string): Promise<void>;
}

type WorkerEnvBag = Record<string, unknown> & {
  CERTIFICATES_BUCKET?: R2BucketLike;
  FILES_BUCKET?: R2BucketLike;
};

let cachedWorkerEnv: WorkerEnvBag | null | undefined;

export async function getWorkerEnv(): Promise<WorkerEnvBag | null> {
  if (cachedWorkerEnv !== undefined) {
    return cachedWorkerEnv;
  }
  try {
    const mod = (await import("cloudflare:workers")) as { env?: WorkerEnvBag };
    cachedWorkerEnv = mod.env ?? null;
  } catch {
    cachedWorkerEnv = null;
  }
  return cachedWorkerEnv;
}

export async function getEnvValue(name: string): Promise<string | undefined> {
  const workerEnv = await getWorkerEnv();
  const fromWorker = workerEnv?.[name];
  if (typeof fromWorker === "string" && fromWorker.trim().length > 0) {
    return fromWorker.trim();
  }
  const fromProcess = typeof process !== "undefined" ? process.env[name] : undefined;
  if (typeof fromProcess === "string" && fromProcess.trim().length > 0) {
    return fromProcess.trim();
  }
  return undefined;
}

export function getPublicEnv(name: string): string | undefined {
  if (typeof process !== "undefined" && process.env[name]?.trim()) {
    return process.env[name]?.trim();
  }
  return undefined;
}

export function isPlaceholderValue(val: string | undefined): boolean {
  if (!val) return true;
  return (
    val.includes("YOUR_") ||
    val.includes("XXXX") ||
    val.includes("xxxxxxxx") ||
    val.trim().length === 0
  );
}

export async function getConfiguredSecret(name: string): Promise<string | undefined> {
  const val = await getEnvValue(name);
  if (isPlaceholderValue(val)) return undefined;
  return val;
}

export async function getR2Bucket(
  bindingName: "CERTIFICATES_BUCKET" | "FILES_BUCKET"
): Promise<R2BucketLike | null> {
  const workerEnv = await getWorkerEnv();
  const bucket = workerEnv?.[bindingName];
  if (bucket && typeof bucket.put === "function" && typeof bucket.get === "function") {
    return bucket;
  }
  return null;
}

export function isSupabaseConfiguredSync(): boolean {
  const url = getPublicEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key = getPublicEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return !isPlaceholderValue(url) && !isPlaceholderValue(key);
}

export async function getAllServicesHealth(): Promise<ServiceHealth[]> {
  const checks: Array<{
    id: string;
    name: string;
    purpose: string;
    requiredEnv: string[];
    notes: string;
    checkBinding?: "CERTIFICATES_BUCKET" | "FILES_BUCKET";
  }> = [
    {
      id: "supabase",
      name: "Supabase",
      purpose: "PostgreSQL database, Auth sign-in, RLS & pgvector AI search",
      requiredEnv: [
        "NEXT_PUBLIC_SUPABASE_URL",
        "NEXT_PUBLIC_SUPABASE_ANON_KEY",
        "SUPABASE_SERVICE_ROLE_KEY",
      ],
      notes: "Run supabase/migrations/20261221000000_init_magtan.sql and seed.sql.",
    },
    {
      id: "razorpay",
      name: "Razorpay",
      purpose: "UPI, cards, netbanking checkout & subscription webhooks",
      requiredEnv: [
        "NEXT_PUBLIC_RAZORPAY_KEY_ID",
        "RAZORPAY_KEY_SECRET",
        "RAZORPAY_WEBHOOK_SECRET",
      ],
      notes: "Web Crypto HMAC-SHA256 verification. Webhook: /api/payments/razorpay/webhook.",
    },
    {
      id: "bunny",
      name: "Bunny Stream",
      purpose: "Signed lesson videos, WebVTT captions & Zoom replay storage",
      requiredEnv: [
        "BUNNY_STREAM_LIBRARY_ID",
        "BUNNY_STREAM_API_KEY",
        "BUNNY_STREAM_TOKEN_AUTH_KEY",
        "BUNNY_STREAM_CDN_HOSTNAME",
      ],
      notes: "Enables expiring SHA-256 embed URLs to deter link sharing.",
    },
    {
      id: "zoom",
      name: "Zoom Pro",
      purpose: "Scheduled live batches, registration & cloud recording offload",
      requiredEnv: [
        "ZOOM_ACCOUNT_ID",
        "ZOOM_CLIENT_ID",
        "ZOOM_CLIENT_SECRET",
        "ZOOM_WEBHOOK_SECRET_TOKEN",
      ],
      notes: "Optional if using free Google Meet links in /teacher. Required only for auto-created Zoom rooms & cloud replay offload.",
    },
    {
      id: "gemini",
      name: "Gemini 3.5 Flash-Lite",
      purpose: "Course-grounded AI tutor, quiz hints-only mode & embeddings",
      requiredEnv: ["GEMINI_API_KEY"],
      notes: "Uses @google/genai Interactions API + gemini-embedding-001 (768-dim).",
    },
    {
      id: "r2",
      name: "Cloudflare R2",
      purpose: "QR PDF certificates & student capstone project file uploads",
      requiredEnv: [],
      checkBinding: "CERTIFICATES_BUCKET",
      notes: "Uses native Worker bindings CERTIFICATES_BUCKET & FILES_BUCKET in cloudflare.config.ts.",
    },
    {
      id: "resend",
      name: "Resend",
      purpose: "GST invoices, class reminders, project grades & certificates",
      requiredEnv: ["RESEND_API_KEY", "RESEND_FROM_EMAIL"],
      notes: "Verify your sending domain DNS records in Cloudflare.",
    },
    {
      id: "inngest",
      name: "Inngest",
      purpose: "Durable reminders (24h/1h), Zoom->Bunny transfers & PDF jobs",
      requiredEnv: ["INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"],
      notes: "Serve endpoint: /api/inngest.",
    },
  ];

  const results: ServiceHealth[] = [];
  for (const item of checks) {
    if (item.checkBinding) {
      const certBucket = await getR2Bucket("CERTIFICATES_BUCKET");
      const filesBucket = await getR2Bucket("FILES_BUCKET");
      const ok = Boolean(certBucket && filesBucket);
      results.push({
        id: item.id,
        name: item.name,
        purpose: item.purpose,
        configured: ok,
        mode: ok ? "binding" : "missing",
        requiredEnv: ["CERTIFICATES_BUCKET", "FILES_BUCKET"],
        missingEnv: [
          ...(certBucket ? [] : ["CERTIFICATES_BUCKET"]),
          ...(filesBucket ? [] : ["FILES_BUCKET"]),
        ],
        notes: item.notes,
      });
      continue;
    }

    const missing: string[] = [];
    for (const key of item.requiredEnv) {
      const val = await getConfiguredSecret(key);
      if (!val) missing.push(key);
    }
    results.push({
      id: item.id,
      name: item.name,
      purpose: item.purpose,
      configured: missing.length === 0,
      mode: missing.length === 0 ? "live" : "missing",
      requiredEnv: item.requiredEnv,
      missingEnv: missing,
      notes: item.notes,
    });
  }
  return results;
}
