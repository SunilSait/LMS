# MAGTAN Academy — Course Website (LMS)

Full-stack Next.js App Router LMS built on **vinext** (`@vinext/cloudflare`) and **Cloudflare Workers**, implementing the complete specification in `Magtan_Course_Website_Plan.docx (2).pdf`.

---

## Architecture & Tech Stack

| Job | Tool / Service | Implementation |
| --- | --- | --- |
| Website & App Router | **Next.js API surface via vinext** | `app/`, React Server Components, Vite 8 |
| Hosting & Observability | **Cloudflare Workers (`cf`)** | `cloudflare.config.ts` (`compatibilityDate: 2026-12-21`, `nodejs_compat`, Logs + Traces enabled) |
| Database, Auth & AI Search | **Supabase** | `supabase/migrations/20261221000000_init_magtan.sql` (RLS, pgvector HNSW 768-dim, atomic quota RPC, GST invoice sequence) |
| Payments | **Razorpay** | Workers-native REST API + Web Crypto timing-safe HMAC-SHA256 verification & idempotent webhooks (UPI, cards, netbanking + 18% GST) |
| Lesson Videos | **Bunny Stream** | Expiring SHA-256 token-signed embed URLs, WebVTT captions, resume playback, Zoom replay import |
| Live Classes | **Zoom Pro** | Server-to-Server OAuth meeting scheduling, CRC + HMAC webhook verification, automated replay offload to Bunny Stream |
| AI Tutor | **Gemini 3.5 Flash-Lite** | `@google/genai` Interactions API streaming + `gemini-embedding-001` (768-dim) RAG + strict **Hints-Only** quiz mode + daily caps (`25` / `100`) |
| Certificates & Uploads | **Cloudflare R2** | Native Worker bindings (`CERTIFICATES_BUCKET`, `FILES_BUCKET`) + pure-JS vector QR PDF generator (`pdf-lib` + `qrcode`) |
| Email & Durable Jobs | **Resend + Inngest** | GST invoice emails, 24h/1h live class reminders, project grade notifications, Zoom→Bunny transfer, certificate PDF jobs |

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Copy environment template and fill in your live API keys:**
   ```bash
   cp .env.example .env.local
   ```

3. **Initialize Supabase database:**
   - Open your Supabase SQL Editor (or run `supabase db push`) and execute:
     1. `supabase/migrations/20261221000000_init_magtan.sql`
     2. `supabase/seed.sql`
   - Sign up once via `/signup`, then promote your account to Owner/Admin:
     ```sql
     update public.profiles set role = 'admin' where email = 'you@example.com';
     ```

4. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` and visit `/admin/integrations` to verify green health status across all 8 services.

---

## Cloudflare Workers Deployment (`cf` CLI)

1. Sign in to Cloudflare CLI:
   ```bash
   cf auth login
   ```
2. Build & verify locally:
   ```bash
   npm run typecheck
   npm run build
   ```
3. Deploy Worker, auto-provision R2 buckets (`magtan-certificates`, `magtan-files`), and upload production secrets:
   ```bash
   cf deploy --secrets-file .env.production
   ```
4. Point your Hostinger-registered domain's nameservers to Cloudflare DNS and attach your custom domain to the `magtan-lms` Worker.

---

## Webhook & Endpoint Registration

| Service | Endpoint URL |
| --- | --- |
| Razorpay Webhook | `https://<your-domain>/api/payments/razorpay/webhook` |
| Zoom Pro Webhook | `https://<your-domain>/api/webhooks/zoom` (handles `endpoint.url_validation` CRC + `recording.completed`) |
| Inngest Serve Endpoint | `https://<your-domain>/api/inngest` |
| Health Readiness | `https://<your-domain>/api/health` |

---

## Key Application Routes

- **Public**: `/`, `/courses`, `/courses/[slug]`, `/pricing` (Single / 3–5 Course Bundle Builder / All-Access Pass), `/live-classes`, `/forum`, `/forum/[threadId]`, `/verify`, `/verify/[code]`, `/login`, `/signup`, `/privacy` (DPDP Act 2023), `/terms`, `/refund-policy`
- **Student**: `/dashboard`, `/dashboard/invoices/[orderId]`, `/learn/[slug]/[lessonId]`, `/learn/[slug]/quiz/[quizId]`, `/learn/[slug]/project/[projectId]`
- **Teacher / Assistant**: `/teacher` (Bunny video slots, Zoom Pro batch scheduling, AI lesson chunk indexing, forum answer approvals)
- **Owner / Admin**: `/admin` (KPIs & cost planning bands), `/admin/integrations` (live 8-service readiness matrix)

---

## Important Security & Cost Guardrails

- **No secrets in source or `cloudflare.config.ts`**: secrets are read via Cloudflare Worker bindings or `.env.local` (git-ignored).
- **Atomic daily AI quotas**: `consume_ai_quota` Postgres RPC enforces `25` questions/day (free/single-course) and `100` questions/day (All-Access Pass) without race conditions.
- **Hint-only quiz mode**: `/api/ai/chat` enforces server-side Socratic hint-only instructions when `mode === "quiz_hint"`.
- **Zoom 10 GB storage protection**: completed Zoom recordings are automatically fetched into Bunny Stream via Inngest.
