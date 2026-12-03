# Pinbound V1 — Architecture & Milestone Plan

> **Goal:** Build a production-ready, super-clean 24/7 Golf Pro Shop AI Voice Agent (multi-tenant SaaS + zero-login public landing-page demo) that also showcases deep, idiomatic **LangGraph** and **LangSmith** engineering.

---

## 1. Locked-In Stack & Services

| Layer | Choice | Notes |
| :-- | :-- | :-- |
| **Monorepo & Runtime** | All-TypeScript, Bun Workspaces (`bun@1.4.5`) | Shared types, Drizzle schema, and Ultracite (Oxlint + Oxfmt) across all workspaces |
| **Web App (`apps/web`)** | Next.js 16 (`cacheComponents: true`), React 19, Tailwind 4, shadcn (`base-luma` / `stone` / `hugeicons`) | Deployed on **Vercel**; custom semantic `--fairway` green token in `globals.css` |
| **Voice Worker (`apps/voice`)** | `@livekit/agents` (Node/TS) + custom `LangGraphLLM` streaming bridge + portable `Dockerfile` | Deployed on **LiveKit Cloud** (`lk agent deploy`), portable to Fly.io/Railway |
| **Agent Brain (`packages/agent`)** | `@langchain/langgraph` + `@langchain/langgraph-checkpoint-postgres` + Anthropic `claude-haiku-5-5` | Swappable via `initChatModel`; traced & evaluated in **LangSmith** |
| **Voice Models** | LiveKit Inference (`deepgram/nova-3` or `deepgram/flux` STT + `cartesia/sonic-3` TTS) | Single LiveKit Cloud billing/API key |
| **Telephony & SMS** | **Twilio** (Elastic SIP Trunk + SMS from same number) | 1 real dialable demo number; `pinboundPhone` is `null` by default on new signups |
| **Database & Auth (`packages/db`)** | **Neon Postgres** (US East 1) + **Drizzle ORM** + **Neon Auth** (Managed Better Auth with Organizations) | Direct `DATABASE_URL` for migrations/DDL; Pooled `DATABASE_URL_POOLED` for runtime queries; 1 owner per course in V1 |

---

## 2. Monorepo Layout

```text
apps/
  web/        # Next.js 16 landing demo + staff dashboard + Neon Auth (Vercel)
  voice/      # LiveKit Agents TS worker + LangGraphLLM bridge + Dockerfile (LiveKit Cloud)

packages/
  agent/      # Pure LangGraph live/post-call graphs, tools, guardrails & LangSmith evals
  db/         # Shared Drizzle ORM schema, Zod domain types, Neon client & seed script
```

### Database Conventions (`packages/db`)

- **4 tables in `public`:** `courses`, `course_faqs`, `calls`, `callback_tickets`
- **Protected external tables:** `drizzle.config.ts` filters to `schemaFilter: ["public"]` and excludes `!checkpoints`, `!checkpoint_blobs`, `!checkpoint_writes`, `!checkpoint_migrations` so `drizzle-kit push` never touches `neon_auth` or LangGraph `PostgresSaver` tables.
- **Connection split:**
  - `DATABASE_URL` (direct/unpooled) → `drizzle-kit push`, migrations, and `PostgresSaver.setup()`
  - `DATABASE_URL_POOLED` (`-pooler`) → runtime Drizzle HTTP queries (`@neondatabase/serverless`) and `PostgresSaver` runtime `pg.Pool`

---

## 3. Core Product & Telephony Rules

- **Zero 3rd-party tee-sheet integrations in V1:** Never invent tee-time availability; answer common pro shop questions, share live daily course conditions, text the online booking link, transfer when open, or log a callback ticket.
- **Keep Your Existing Number (Call Forwarding):**
  - Courses keep their published phone number (`publicPhone`) and forward (Always or Conditional No-Answer/After-Hours) to an assigned `pinboundPhone`.
  - `transferPhone` is **optional** (a direct desk extension, secondary line, or manager cell to prevent forwarding loops). If `transferPhone` is blank, the pro shop is closed, or the call is a browser demo, LangGraph deterministically skips SIP transfer and pivots to `take_callback_message`.
  - New signups get `pinboundPhone = null` and instant free browser WebRTC testing.
- **3 Core V1 LangGraph Tools:**
  1. `send_booking_link_sms` — verbal confirmation + E.164 check + max 1 SMS/call (simulated preview over LiveKit Data Channel in browser demo)
  2. `transfer_to_pro_shop` — deterministic open-hours + `transferPhone` check → LiveKit SIP transfer or callback fallback
  3. `take_callback_message` — structured `callback_tickets` row saved to Neon

---

## 4. LangGraph & LangSmith Architecture (`packages/agent`)

1. **Live Call Graph (`live-call-graph.ts`, compiled with Neon `PostgresSaver`, `thread_id = callId`):**
   - `hydrateContext` (pure code, ~5ms: refreshes live `dailyStatus`, timezone-aware open/closed shop state, demo overrides)
   - `voiceResponder` (`claude-haiku-5-5`, streams concise spoken English straight to Cartesia TTS — no markdown, no raw URLs read aloud)
   - `policyGuard` (deterministic business rules: SMS confirmation/limit, open-hours & `transferPhone`, demo simulation)
   - `executeTool` (Twilio SMS / SIP transfer signal / Neon callback insert)
2. **Async Post-Call Analysis Graph (`post-call-graph.ts`, runs after hangup):**
   - `analyzeTranscript` (Zod structured output: `summary`, `primaryIntent`, `sentiment`, `knowledgeGaps`)
   - `persistAndScore` (updates `calls` row in Neon + logs LangSmith run feedback)
3. **LangSmith Observability & Eval Suite (`bun run eval`):**
   - Full call traces grouped by `thread_id` with `courseId`, `channel`, and LiveKit STT/LLM/TTS latency metadata.
   - 25–30 curated golf pro shop scenarios scored with deterministic trajectory evaluators, voice-conciseness checks, and LLM-as-a-judge groundedness evaluators (supports `--model` comparison across `claude-haiku-5-5`, `GPT-6 Luna`, and `gemini-3.8-flash`).

---

## 5. Web App Routes (`apps/web`)

Built with **Next.js 16 Feature-Sliced RSC + Cache Components** (`src/features/<domain>/` with `<domain>-queries.ts`, `<domain>-actions.ts`, `<domain>-cache.ts`, synchronous pages with `<Suspense>` and sibling `*Skeleton` exports).

- `/` — Public Landing Page + Interactive **Pinecrest Golf Club** WebRTC Demo (3-min cap, IP rate limit, session-scoped Live Condition Toggles over LiveKit Data Channel, simulated SMS preview toast, 1 real dialable Twilio number, Post-Call Summary Card)
- `/auth/[path]` — Neon Auth Sign-In / Sign-Up (auto-creates course org + starter course on first entry)
- `/dashboard` — Overview & 5-second Daily Status toggles + KPI strip + _"Test Your Agent"_ WebRTC drawer
- `/dashboard/calls` & `/dashboard/calls/[callId]` — Call Log, Transcripts, Latency Breakdown, Knowledge Gap Alerts (1-click _"Add to FAQs"_)
- `/dashboard/callbacks` — Callback Ticket Inbox (Open/Resolved)
- `/dashboard/course` — Lean Course Profile (core fields + structured text sections for rates/policies + Q&A FAQ list)
- `/dashboard/settings` — Phone & Call Forwarding Settings (`publicPhone`, optional `transferPhone`, forwarding guide)

---

## 6. Milestone Tracker

- [x] **M1 — Monorepo & Database Foundation**
  - Bun Workspaces (`apps/web`, `apps/voice`, `packages/agent`, `packages/db`), Ultracite Oxlint/Oxfmt, Next.js 16 migrated to `apps/web` with Pinbound placeholder homepage & `--fairway` token.
  - Drizzle schema pushed to Neon Postgres (`us-east-1`) and seeded with **Pinecrest Golf Club** (10 FAQs, 2 analyzed sample calls, 1 open callback ticket).
- [x] **M2 — LangGraph Core & LangSmith Eval Suite (`packages/agent`)**
  - Live Call `StateGraph` (`hydrateContext → voiceResponder → policyGuard → executeTool`, Neon `PostgresSaver`), 3 tools, async Post-Call Analysis Graph (`analyzeTranscript → persistAndScore`), and 26-scenario LangSmith eval suite (`bun run eval`).
  - Verified against `anthropic:claude-haiku-5-5` (`thinking: disabled`): **100% `voice_formatting`**, **100% `tool_trajectory`**, **100% `fact_constraints`**, **87.6% `groundedness_and_helpfulness`**; `PostgresSaver` tables provisioned on Neon.
- [ ] **M3 — LiveKit Voice Worker (`apps/voice`)**
  - Custom `LangGraphLLM` streaming adapter (node-filtered for TTS), LiveKit Inference (`deepgram` + `cartesia/sonic-3`), Data Channel demo bridge, latency collector, post-call hook, and portable `Dockerfile`.
  - _Required env:_ `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`.
- [ ] **M4 — Neon Auth & Staff Dashboard (`apps/web`)**
  - Neon Auth integration + auto-org/course provisioning + all 5 lean dashboard routes + _"Test Your Agent"_ WebRTC drawer.
  - _Required env:_ `NEXT_PUBLIC_LIVEKIT_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.
- [ ] **M5 — Public Landing Page Demo (`apps/web`)**
  - Rate-limited Pinecrest Golf Club browser call (3-min cap), live session-scoped Condition Toggles over Data Channel, simulated SMS preview, and Post-Call Summary Card.
- [ ] **M6 — Twilio SIP Telephony & Real SMS**
  - 1 Twilio phone number → Elastic SIP Trunk → LiveKit Dispatch Rule mapped to Pinecrest Demo Course; live phone call, SIP transfer, after-hours callback fallback, and Twilio SMS booking link.
  - _Required env:_ `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_SMS_ENABLED`.
- [ ] **M7 — Production Deployment & Portfolio Polish**
  - Deploy `apps/web` to Vercel and `apps/voice` to LiveKit Cloud (`lk agent deploy`); finalize README architecture diagram and LangSmith eval benchmark results.

---

## 7. Explicitly Deferred to V2

- Uploaded PDF/Markdown document RAG (`pgvector` on Neon)
- Live Course Weather tool (Open-Meteo + lat/lon)
- Call audio recording & playback (LiveKit Egress → R2/S3)
- Team invites & RBAC member-management UI
- Stripe billing & self-serve automated Twilio number purchasing
