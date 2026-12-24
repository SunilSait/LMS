import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "magtan-lms",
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
      // Non-secret public/runtime defaults. Store all secrets via:
      // cf deploy --secrets-file .env.production
      NEXT_PUBLIC_BRAND_NAME: bindings.text("MAGTAN"),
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
