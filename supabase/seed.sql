-- ============================================================================
-- MAGTAN Course Website — Curated Software / AI / Tech Engineering Seed Data
-- Run after applying 20261221000000_init_magtan.sql
-- ============================================================================

insert into public.subscription_plans (code, name, interval, price_inr, price_usd, ai_daily_limit, highlights)
values
  (
    'monthly',
    'All-Access Pass — Monthly',
    'month',
    149900,
    1900,
    100,
    array[
      'Unlimited access to every published MAGTAN course',
      'Live weekend Zoom Pro batches & full replay archive',
      '100 daily Gemini AI Tutor questions (hint mode on quizzes)',
      'Auto-graded quizzes, teacher project reviews & peer feedback',
      'QR-verified PDF certificates & LinkedIn credentials'
    ]
  ),
  (
    'yearly',
    'All-Access Pass — Annual',
    'year',
    1199900,
    14900,
    100,
    array[
      'Save 33% compared to monthly billing',
      'Every current & newly published course for 12 months',
      'Priority live cohort seats & teacher office hours',
      '100 daily Gemini AI Tutor questions + priority grading queue',
      'GST-compliant annual invoice for employer L&D reimbursement'
    ]
  )
on conflict (code) do update set
  name = excluded.name,
  price_inr = excluded.price_inr,
  price_usd = excluded.price_usd,
  ai_daily_limit = excluded.ai_daily_limit,
  highlights = excluded.highlights;

-- Courses
insert into public.courses (
  id, slug, title, subtitle, description, category, level, status,
  instructor_name, instructor_title, price_inr, price_usd, estimated_hours,
  cohort_label, outcomes, prerequisites, tags, rating, enrolled_count, is_featured, published_at
) values
  (
    '11111111-1111-4111-8111-111111111101',
    'ai-systems-engineering',
    'AI Systems & RAG Engineering',
    'Build grounded, evaluated, low-latency LLM applications with pgvector, Gemini Flash-Lite, and streaming APIs.',
    'An engineering-first monograph taking you from raw embeddings and hybrid retrieval to production evaluation harnesses, citation faithfulness, prompt injection defenses, and strict token-budget routing. Every module includes runnable TypeScript labs, auto-marked checkpoints, and a capstone RAG service reviewed by faculty.',
    'AI Engineering',
    'Intermediate',
    'published',
    'Dr. Arjun Menon',
    'Principal AI Architect, MAGTAN',
    499900,
    5900,
    28,
    'Cohort 09 · Live Labs Sat',
    array[
      'Design hybrid BM25 + pgvector retrieval pipelines with HNSW indexing',
      'Stream responses with Gemini Interactions API & enforce hint/grounding modes',
      'Measure retrieval recall, faithfulness, and token cost per 1,000 requests',
      'Ship a multi-tenant AI tutor with atomic daily rate limits'
    ],
    array['Working TypeScript & SQL', 'Basic REST API experience'],
    array['RAG', 'pgvector', 'Gemini API', 'Evaluations'],
    4.9,
    412,
    true,
    now() - interval '60 days'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'fullstack-nextjs-edge',
    'Production Full-Stack Next.js on Edge',
    'Architect App Router applications on Cloudflare Workers with vinext, R2 storage, SSR auth, and webhooks.',
    'Move beyond toy deployments. Learn how modern React Server Components execute on workerd isolates, integrate Supabase SSR cookies securely, verify Razorpay & Zoom webhooks using Web Crypto HMAC-SHA256, generate vector PDFs with zero native addons, and monitor production with structured logs and traces.',
    'Full-Stack & Edge',
    'Intermediate',
    'published',
    'Kavya Krishnan',
    'Staff Platform Engineer, MAGTAN',
    399900,
    4900,
    24,
    'Cohort 11 · Live Labs Sun',
    array[
      'Configure vinext + Vite + Cloudflare Workers with typed bindings and R2',
      'Implement secure timing-safe webhook verification in Web Crypto',
      'Design idempotent payment flows with GST invoicing and durable retries',
      'Instrument observability logs, traces, and cold-start budgets'
    ],
    array['React 19 & TypeScript', 'Familiarity with SQL'],
    array['Next.js', 'Cloudflare Workers', 'vinext', 'Web Crypto'],
    4.9,
    538,
    true,
    now() - interval '45 days'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'distributed-backend-architecture',
    'Distributed Backends & Reliability',
    'Master consensus, outbox queues, idempotency keys, backpressure, and durable workflows for high-scale APIs.',
    'A rigorous study of real-world distributed systems failures. From write-ahead logs and Postgres row locking to durable job orchestration, dead-letter recovery, and Asia-region latency budgets, you will dissect production incidents and build fault-tolerant transaction pipelines.',
    'Backend & Systems',
    'Advanced',
    'published',
    'Rohan Kulkarni',
    'Distinguished Systems Engineer, MAGTAN',
    549900,
    6500,
    34,
    'Cohort 06 · Live Case Reviews',
    array[
      'Implement exactly-once effect semantics using idempotency ledgers',
      'Model durable workflows for reminders, billing, and media transcoding',
      'Diagnose tail latency spikes, lock contention, and noisy-neighbor queues',
      'Author crisp architecture decision records (ADRs) peer-reviewed by staff'
    ],
    array['2+ years backend engineering', 'PostgreSQL fundamentals'],
    array['Distributed Systems', 'PostgreSQL', 'Queues', 'SRE'],
    4.8,
    289,
    true,
    now() - interval '90 days'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'applied-llm-evaluation',
    'LLM Evaluation, Guardrails & FinOps',
    'Systematically benchmark quality, block prompt attacks, and cut inference spend by 60% without losing accuracy.',
    'Production AI succeeds or fails on measurement. Build golden datasets, calibrated rubric scorers, model routing tiers (Flash-Lite vs frontier models), semantic caching layers, and real-time token-cost dashboards modeled directly on Indian and global SaaS unit economics.',
    'AI Engineering',
    'Intermediate',
    'published',
    'Meera Subramanian',
    'Lead ML Quality Engineer, MAGTAN',
    449900,
    5500,
    20,
    'Cohort 04 · Live Clinics Wed',
    array[
      'Construct versioned golden eval suites and regression gates in CI',
      'Score groundedness, refusal quality, and quiz-hint compliance automatically',
      'Forecast monthly token burn across Launch, Growing, and Large tiers',
      'Enforce per-tier quotas and safe fallback degradation'
    ],
    array['Basic LLM API usage', 'Python or TypeScript'],
    array['Evals', 'FinOps', 'Guardrails', 'Gemini'],
    4.9,
    204,
    false,
    now() - interval '30 days'
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'staff-system-design-studio',
    'Staff-Level System Design Studio',
    'Read, sketch, and defend end-to-end architectures for video platforms, payment ledgers, and live classrooms.',
    'Taught like an architectural seminar. Each week we tear down one complete system—signed video streaming, UPI + card checkout with GST ledgers, 500-seat live classroom orchestration, and multi-region DNS—stress-testing every cost table, compliance obligation, and failure domain.',
    'Backend & Systems',
    'Advanced',
    'published',
    'Vikramaditya Rao',
    'Founder & Chief Curriculum Officer, MAGTAN',
    649900,
    7900,
    30,
    'Cohort 05 · Seminar Format',
    array[
      'Translate product plans into explicit cost-per-GB and cost-per-token tables',
      'Design compliant data flows for India DPDP rules and GST invoicing',
      'Defend trade-offs across CDN signing, backups, and support runbooks',
      'Produce portfolio-grade system design blueprints reviewed by peers'
    ],
    array['3+ years software engineering'],
    array['System Design', 'Architecture', 'FinOps', 'Compliance'],
    5.0,
    346,
    false,
    now() - interval '15 days'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'postgres-internals-performance',
    'PostgreSQL Internals & Performance',
    'Tune MVCC, query plans, B-tree/GIN/HNSW indexes, connection pooling, and zero-downtime migrations at scale.',
    'Stop treating PostgreSQL as a black box. Inspect heap pages, autovacuum pressure, lock queues, and EXPLAIN ANALYZE buffers hands-on so your APIs stay fast even under heavy concurrent reads, writes, and vector searches.',
    'Backend & Systems',
    'Intermediate',
    'published',
    'Nikhil Deshmukh',
    'Staff Database Engineer, MAGTAN',
    429900,
    5200,
    22,
    'Cohort 07 · Live Labs Thu',
    array[
      'Read EXPLAIN (ANALYZE, BUFFERS) plans to remove sequential scan bottlenecks',
      'Choose cleanly between B-tree, GIN, GiST, BRIN, and HNSW indexes',
      'Execute zero-downtime schema migrations with lock_timeout safeguards',
      'Tune connection pools and row-level security without killing latency'
    ],
    array['Basic SQL queries', 'Any backend language'],
    array['PostgreSQL', 'Indexing', 'MVCC', 'Performance'],
    4.9,
    318,
    false,
    now() - interval '12 days'
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'agentic-ai-workflows',
    'Agentic AI & Tool-Use Engineering',
    'Design reliable multi-step AI agents with function calling, sandboxes, approvals, and deterministic evals.',
    'Go beyond single-turn chat prompts. Architect stateful agent loops with typed tool schemas, human-in-the-loop checkpoints, retry budgets, trace inspection, and sandboxed execution for real engineering workflows.',
    'AI Engineering',
    'Advanced',
    'published',
    'Anjali Rajagopal',
    'Principal Applied AI Lead, MAGTAN',
    599900,
    7200,
    26,
    'Cohort 03 · Live Labs Sat',
    array[
      'Build typed function-calling loops with strict validation and timeouts',
      'Add human approval gates for destructive or billing actions',
      'Debug agent trajectories with structured traces and replay tests',
      'Cap step counts and token spend with graceful fallback handlers'
    ],
    array['AI Systems / LLM API familiarity', 'TypeScript or Python'],
    array['Agents', 'Tool Use', 'Sandboxes', 'Gemini API'],
    4.9,
    271,
    false,
    now() - interval '10 days'
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'cloud-native-kubernetes-sre',
    'Cloud-Native DevOps, Docker & Kubernetes',
    'Ship reproducible containers, CI/CD pipelines, autoscaling clusters, alerts, and incident runbooks from scratch.',
    'Practical infrastructure engineering without ceremony. Build lean multi-stage Docker images, write GitHub Actions pipelines, deploy services onto Kubernetes with zero-downtime rollouts, and wire OpenTelemetry metrics and on-call alerts.',
    'Cloud & DevOps',
    'Beginner',
    'published',
    'Karthik Balaji',
    'Lead Platform & SRE Architect, MAGTAN',
    349900,
    4200,
    18,
    'Cohort 08 · Live Labs Sun',
    array[
      'Author secure, minimal multi-stage Dockerfiles with non-root users',
      'Deploy rolling updates, health probes, and HPA autoscaling on Kubernetes',
      'Automate preview environments and checks in GitHub Actions',
      'Configure actionable SLO alerts, dashboards, and rollback playbooks'
    ],
    array['Basic Linux command line', 'Git fundamentals'],
    array['Docker', 'Kubernetes', 'CI/CD', 'Observability'],
    4.8,
    394,
    false,
    now() - interval '8 days'
  ),
  (
    '11111111-1111-4111-8111-111111111109',
    'modern-typescript-testing',
    'Type-Safe TypeScript & Automated Testing',
    'Write expressive strict TypeScript, runtime Zod schemas, Vitest suites, and reliable Playwright end-to-end tests.',
    'Move fast without shipping regressions. Master discriminated unions, generics, end-to-end schema validation, clean mocking boundaries, contract tests for APIs, and flake-free browser automation running on every pull request.',
    'Full-Stack & Edge',
    'Beginner',
    'published',
    'Divya Sundaram',
    'Senior Frontend Architect, MAGTAN',
    299900,
    3600,
    16,
    'Cohort 10 · Self-Paced + Clinics',
    array[
      'Model invalid states out of existence with strict discriminated unions',
      'Validate API inputs, env vars, and webhooks cleanly with Zod',
      'Build fast unit and integration suites with Vitest',
      'Eliminate flaky UI bugs using Playwright locators and trace viewers'
    ],
    array['Modern JavaScript (ES2022+)'],
    array['TypeScript', 'Zod', 'Vitest', 'Playwright'],
    4.9,
    462,
    false,
    now() - interval '5 days'
  )
on conflict (slug) do nothing;

-- Bundles (3-5 courses)
insert into public.bundles (
  id, slug, title, description, course_ids, discount_percent, min_courses, max_courses, price_inr, price_usd, is_active
) values
  (
    '22222222-2222-4222-8222-222222222201',
    'applied-ai-builder-bundle',
    'Applied AI Builder Track (3 Courses)',
    'AI Systems & RAG Engineering + LLM Evaluation & FinOps + Production Full-Stack Next.js on Edge. Save 20% off individual enrolment.',
    array[
      '11111111-1111-4111-8111-111111111101'::uuid,
      '11111111-1111-4111-8111-111111111104'::uuid,
      '11111111-1111-4111-8111-111111111102'::uuid
    ],
    20,
    3,
    3,
    1079800,
    13000,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'complete-magtan-fellowship',
    'Complete Engineering Fellowship (All 5 Courses)',
    'Every published MAGTAN course in one lifetime bundle—from AI Systems & RAG to Staff-Level System Design. Save 30%.',
    array[
      '11111111-1111-4111-8111-111111111101'::uuid,
      '11111111-1111-4111-8111-111111111102'::uuid,
      '11111111-1111-4111-8111-111111111103'::uuid,
      '11111111-1111-4111-8111-111111111104'::uuid,
      '11111111-1111-4111-8111-111111111105'::uuid
    ],
    30,
    5,
    5,
    1784600,
    21500,
    true
  )
on conflict (slug) do nothing;

-- Sample Modules for Course 1 (AI Systems & RAG Engineering)
insert into public.course_modules (id, course_id, position, title, description, is_free_preview)
values
  ('33333333-3333-4333-8333-333333333101', '11111111-1111-4111-8111-111111111101', 1, 'Module 1 · Foundations of Grounded Retrieval', 'Free after sign-up: chunking strategies, embeddings, and your first pgvector index.', true),
  ('33333333-3333-4333-8333-333333333102', '11111111-1111-4111-8111-111111111101', 2, 'Module 2 · Hybrid Search & Citation Faithfulness', 'Combine lexical and semantic ranking, prevent hallucinations, and verify citations.', false),
  ('33333333-3333-4333-8333-333333333103', '11111111-1111-4111-8111-111111111101', 3, 'Module 3 · Streaming Tutor, Hint Mode & Quotas', 'Capstone: ship a cost-capped Gemini 3.5 Flash-Lite tutor with atomic daily limits.', false)
on conflict (course_id, position) do nothing;

insert into public.lessons (
  id, module_id, course_id, position, title, summary, notes_markdown, duration_seconds, is_free_preview, captions
) values
  (
    '44444444-4444-4444-8444-444444444101',
    '33333333-3333-4333-8333-333333333101',
    '11111111-1111-4111-8111-111111111101',
    1,
    '1.1 · Anatomy of a Production RAG Pipeline',
    'Why naïve top-k vector lookup breaks on real course corpora—and how hybrid pipelines fix recall.',
    E'## Key Takeaways\n\n- Retrieval quality sets the ceiling for generation quality.\n- Always separate **ingestion time** (chunking, normalization, embedding) from **query time** (rewriting, HNSW lookup, reranking, streaming).\n- Track token budget explicitly: ~1,000 input + 300 output tokens per tutor question keeps Launch costs under $5/month for 5,000 questions.\n\n```sql\ncreate index idx_knowledge_chunks_embedding\n  on public.course_knowledge_chunks\n  using hnsw (embedding vector_cosine_ops);\n```',
    840,
    true,
    '[{"language":"en","label":"English (CC)","vtt_url":""}]'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444102',
    '33333333-3333-4333-8333-333333333101',
    '11111111-1111-4111-8111-111111111101',
    2,
    '1.2 · Semantic Chunking & 768-Dim Embeddings',
    'Choosing chunk windows with overlap and storing Matryoshka 768-dim Gemini embeddings in pgvector.',
    E'## Chunking Checklist\n\n1. Target **400–600 tokens** per chunk with 12–15% overlap.\n2. Prefix every chunk with `Course > Module > Lesson` metadata so retrieved snippets carry structural context.\n3. Use `gemini-embedding-001` with `outputDimensionality: 768` to balance recall and HNSW RAM footprint.',
    1020,
    true,
    '[{"language":"en","label":"English (CC)","vtt_url":""}]'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444103',
    '33333333-3333-4333-8333-333333333102',
    '11111111-1111-4111-8111-111111111101',
    1,
    '2.1 · Reciprocal Rank Fusion & Reranking',
    'Merge keyword exact hits with dense vector similarity to handle symbols, error codes, and SQL identifiers.',
    E'## Why RRF Works\n\nExact identifiers like `MAG-2026-8F4A` often miss dense embeddings. Reciprocal Rank Fusion combines ranks cleanly without score calibration drift.',
    1260,
    false,
    '[{"language":"en","label":"English (CC)","vtt_url":""}]'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444104',
    '33333333-3333-4333-8333-333333333103',
    '11111111-1111-4111-8111-111111111101',
    1,
    '3.1 · Hint-Only Assessment Guardrails & Atomic Quotas',
    'Enforce Socratic hints during quizzes and atomic Postgres daily limits (25 / 100 questions).',
    E'## Atomic Quota Pattern\n\nNever read-then-write quota counts in application code. Use a single `UPDATE ... WHERE question_count < p_daily_limit` statement inside a Postgres RPC.',
    1140,
    false,
    '[{"language":"en","label":"English (CC)","vtt_url":""}]'::jsonb
  )
on conflict (module_id, position) do nothing;

-- Sample Quiz
insert into public.quizzes (
  id, course_id, module_id, title, description, pass_score_percent, time_limit_minutes, questions
) values (
  '55555555-5555-4555-8555-555555555101',
  '11111111-1111-4111-8111-111111111101',
  '33333333-3333-4333-8333-333333333101',
  'Module 1 Checkpoint: Grounded Retrieval',
  'Score 70% or higher to advance. Unlimited retries are allowed. AI Tutor runs in Hints-Only mode during this quiz.',
  70,
  15,
  '[
    {
      "id": "q1",
      "prompt": "Which PostgreSQL operation makes daily AI question quotas race-condition free under concurrent requests?",
      "options": [
        {"id": "a", "text": "SELECT count first in Node.js, check in memory, then INSERT"},
        {"id": "b", "text": "Conditional atomic UPDATE ... WHERE question_count < limit returning the row"},
        {"id": "c", "text": "Storing the counter in browser localStorage"},
        {"id": "d", "text": "Running a cron job every midnight to check abuse"}
      ],
      "correct_option_id": "b",
      "explanation": "A conditional atomic UPDATE executes inside a single row lock in PostgreSQL, eliminating check-then-act races.",
      "hint": "Think about which database pattern prevents two simultaneous requests from reading the same old count before writing."
    },
    {
      "id": "q2",
      "prompt": "Why is prefixing each text chunk with Course > Module > Lesson metadata helpful before embedding?",
      "options": [
        {"id": "a", "text": "It reduces the number of vector dimensions to 128"},
        {"id": "b", "text": "It disambiguates pronouns and topic headers when chunks are retrieved in isolation"},
        {"id": "c", "text": "It removes the need for an HNSW index"},
        {"id": "d", "text": "It bypasses LLM output token charges"}
      ],
      "correct_option_id": "b",
      "explanation": "Isolated chunks lose document hierarchy; contextual prefixes preserve section meaning for both embeddings and the LLM.",
      "hint": "Consider what happens if a retrieved paragraph starts with \"This approach cuts latency in half\" without saying which approach."
    },
    {
      "id": "q3",
      "prompt": "When embedding course notes with gemini-embedding-001 for a Launch-tier pgvector index, which dimension keeps memory compact while retaining strong retrieval quality?",
      "options": [
        {"id": "a", "text": "768 dimensions"},
        {"id": "b", "text": "32 dimensions"},
        {"id": "c", "text": "16,384 dimensions"},
        {"id": "d", "text": "Unindexed text blobs"}
      ],
      "correct_option_id": "a",
      "explanation": "768 is the recommended compact Matryoshka dimension for gemini-embedding-001.",
      "hint": "Check the recommended compact output dimension listed in Lesson 1.2."
    }
  ]'::jsonb
) on conflict (id) do nothing;

-- Sample Project Brief
insert into public.projects (
  id, course_id, module_id, title, brief_markdown, deliverables, rubric, pass_score_points, max_file_mb, peer_reviews_required
) values (
  '66666666-6666-4666-8666-666666666101',
  '11111111-1111-4111-8111-111111111101',
  '33333333-3333-4333-8333-333333333103',
  'Capstone: Cost-Bounded Course AI Tutor',
  E'Build and deploy a grounded Q&A tutor over a 30-page technical handbook using pgvector + `gemini-3.5-flash-lite`.\n\nYour service must support:\n1. Streaming answers citing source section titles.\n2. Strict **quiz_hint** mode that refuses to give away multiple-choice answers.\n3. Atomic per-user daily limits (25 free / 100 pass) with clear 429 JSON error payloads.\n4. A one-page cost projection table comparing 5k, 30k, and 120k monthly questions.',
  array[
    'Public Git repository link or zipped source archive uploaded to R2',
    'Architecture & retrieval evaluation report (PDF, max 25 MB)',
    'Screenshot or trace log showing quiz_hint mode refusal behavior',
    'Complete 2 peer reviews for fellow cohort builders'
  ],
  '[
    {"id": "retrieval", "label": "Retrieval & Grounding", "description": "Hybrid chunking, citation accuracy, and zero hallucinated course claims.", "max_points": 30},
    {"id": "guardrails", "label": "Hint-Only Guardrails", "description": "Refuses direct answers during quiz attempts while still guiding reasoning.", "max_points": 25},
    {"id": "quotas", "label": "Atomic Quotas & Cost Model", "description": "Race-free daily limits and realistic token budget projections.", "max_points": 25},
    {"id": "clarity", "label": "Code & Documentation Quality", "description": "Clean TypeScript, typed env validation, and clear setup README.", "max_points": 20}
  ]'::jsonb,
  70,
  25,
  2
) on conflict (id) do nothing;

-- Sample Live Classes (Zoom Pro)
insert into public.live_classes (
  id, course_id, title, description, batch_name, instructor_name, starts_at, duration_minutes, capacity, registered_count, status
) values
  (
    '77777777-7777-4777-8777-777777777101',
    '11111111-1111-4111-8111-111111111101',
    'Live Architecture Lab: Hybrid pgvector Search & Eval Suites',
    'Walk through live SQL plans, tune HNSW ef_search, and benchmark Gemini 3.5 Flash-Lite latency from Mumbai.',
    'Cohort 09 · Sat Batch',
    'Dr. Arjun Menon',
    now() + interval '3 days',
    90,
    100,
    64,
    'scheduled'
  ),
  (
    '77777777-7777-4777-8777-777777777102',
    '11111111-1111-4111-8111-111111111102',
    'Live Code Clinic: Web Crypto Razorpay & Zoom Webhooks',
    'Step-by-step walkthrough of HMAC-SHA256 verification, idempotency tables, and zero-trust R2 certificate delivery.',
    'Cohort 11 · Sun Batch',
    'Kavya Krishnan',
    now() + interval '5 days',
    90,
    100,
    78,
    'scheduled'
  ),
  (
    '77777777-7777-4777-8777-777777777103',
    '11111111-1111-4111-8111-111111111103',
    'Replay: Outbox Patterns & Exactly-Once Payment Ledgers',
    'Recorded Zoom Pro session transferred to Bunny Stream with English captions.',
    'Cohort 06 · Archive',
    'Rohan Kulkarni',
    now() - interval '6 days',
    95,
    100,
    92,
    'replay_ready'
  ),
  (
    '77777777-7777-4777-8777-777777777104',
    '11111111-1111-4111-8111-111111111107',
    'Live Build Session: Bounded Tool Loops & Approval Gates',
    'Implement typed Zod tool schemas, step budgets, and human-in-the-loop checkpoints with structured traces.',
    'Cohort 03 · Wed Evening',
    'Anjali Rajagopal',
    now() + interval '8 days',
    90,
    100,
    53,
    'scheduled'
  ),
  (
    '77777777-7777-4777-8777-777777777105',
    '11111111-1111-4111-8111-111111111106',
    'Replay: Tuning EXPLAIN Buffers & HNSW Indexes Live',
    'Live teardown converting slow sequential scans into sub-20ms indexed queries with English captions.',
    'Cohort 07 · Archive',
    'Nikhil Deshmukh',
    now() - interval '10 days',
    85,
    100,
    86,
    'replay_ready'
  ),
  (
    '77777777-7777-4777-8777-777777777106',
    '11111111-1111-4111-8111-111111111104',
    'Replay: Cutting Gemini Token Costs Without Quality Loss',
    'Walkthrough of golden eval suites, semantic caching, and daily quota modeling across Launch to Large tiers.',
    'Cohort 04 · Archive',
    'Meera Subramanian',
    now() - interval '14 days',
    80,
    100,
    74,
    'replay_ready'
  )
on conflict (id) do nothing;
