import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "lms",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-21",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.05,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // R2 bindings paused temporarily for card-free Cloudflare Workers demo deploy.
      // Re-enable once R2 is activated in the Cloudflare Dashboard (10 GB free, $0 egress):
      // CERTIFICATES_BUCKET: bindings.r2({
      //   name: "magtan-certificates",
      // }),
      // FILES_BUCKET: bindings.r2({
      //   name: "magtan-files",
      // }),
      // Non-secret public/runtime defaults. Store all secrets in Cloudflare Dashboard
      // (Variables and secrets -> Secret) or via: cf deploy --secrets-file .env.production
      NEXT_PUBLIC_BRAND_NAME: bindings.text("MAGTAN"),
      NEXT_PUBLIC_SITE_URL: bindings.text("https://lms.sunilsait-b.workers.dev"),
      NEXT_PUBLIC_SUPABASE_URL: bindings.text("https://rmhegvdvpsomvzhjqlrs.supabase.co"),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: bindings.text(
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtaGVndmR2cHNvbXZ6aGpxbHJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4ODI5NzgsImV4cCI6MjExMzQ1ODk3OH0.Q3017L6gK6lJ_YXENu_xyHi7ulz-2XI7NNQKM__CYjs"
      ),
      NEXT_PUBLIC_RAZORPAY_KEY_ID: bindings.text("rzp_test_UFhvXVOhKlgVZD"),
      BUNNY_STREAM_LIBRARY_ID: bindings.text("852503"),
      BUNNY_STREAM_CDN_HOSTNAME: bindings.text("vz-eb1d0565-a9f.b-cdn.net"),
      RESEND_FROM_EMAIL: bindings.text("MAGTAN Academy <onboarding@resend.dev>"),
      MAGTAN_LEGAL_ENTITY: bindings.text("MAGTAN Academy Pvt. Ltd."),
      MAGTAN_SAC_CODE: bindings.text("999293"),
      GEMINI_MODEL: bindings.text("gemini-3.5-flash-lite"),
      GEMINI_EMBEDDING_MODEL: bindings.text("gemini-embedding-001"),
      AI_DAILY_LIMIT_FREE: bindings.text("25"),
      AI_DAILY_LIMIT_SINGLE_COURSE: bindings.text("25"),
      AI_DAILY_LIMIT_ALL_ACCESS: bindings.text("100"),
    },
  }),
});
