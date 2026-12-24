# Pinbound V1 — Architecture and milestone plan

Build a 24/7 voice receptionist for golf pro shops. Staff should be able to update daily conditions once, review calls and follow up on messages. Golfers should get accurate answers and a clear route to booking or staff.

**Current milestone** — M1 through M3 are implemented. M4 is in progress. See the [README](../README.md) for setup, commands and the call flow.

## 1. Stack and services

| Layer | Current implementation | V1 target |
| --- | --- | --- |
| Workspace | TypeScript, Bun 1.4.5 workspaces and catalog, Ultracite with Oxlint and Oxfmt | Keep shared versions in the root catalog |
| Web | Next.js 16 App Router, Cache Components, React 19, Tailwind 4, shadcn, landing page, Neon Auth accounts, club setup and dashboard shell | Vercel, Neon Auth, staff dashboard and public demo |
| Voice | Node.js 24, LiveKit Agents, Deepgram Nova 3, Silero, Cartesia Sonic 3 | LiveKit Cloud worker and telephone calls |
| Reasoning | LangGraph, Anthropic via LangChain, PostgresSaver, LangSmith | Trace each call across turns and audio events |
| Data | Neon Postgres, Drizzle, six application tables | Clubs with one or more courses, and one owner per club in V1 |
| Telephony | LiveKit SIP transfer helper, Twilio SMS client and simulated SMS previews | Verified inbound Twilio SIP trunk, transfers and live SMS |

## 2. Workspace and data ownership

- [apps/voice](../apps/voice/src/main.ts) owns sessions, audio, interruptions, room events, transfer execution and call finalization.
- [apps/web](../apps/web/src/app) serves the landing page, staff sign-in and the dashboard shell. Dashboard data and public calling interfaces remain planned.
- [packages/agent](../packages/agent/src) contains domain logic, graphs, model and checkpoint infrastructure, tool definitions and executors, and evaluations.
- [packages/db](../packages/db/src/schema.ts) owns the Drizzle schema, Neon HTTP client, migrations, seed script and Pinecrest demo data. Reads and writes live in [queries](../packages/db/src/queries), so apps and graphs don't build SQL themselves.
- [packages/shared](../packages/shared/src/types.ts) holds the types used across workspaces and the [messages](../packages/shared/src/room-events.ts) the voice worker and browser exchange.

The application tables are `clubs`, `club_members`, `courses`, `course_faqs`, `calls` and `callback_tickets`. The [Drizzle configuration](../packages/db/drizzle.config.ts) targets the public schema and excludes LangGraph's four checkpoint tables. Use the direct database connection for schema operations and checkpoint setup. Runtime Drizzle HTTP queries and the checkpointer's separate `pg.Pool` prefer the pooled URL.

## 3. Product and telephony rules

- V1 has no tee-sheet integration. Explain rates and policies, share posted conditions and offer the official booking link. Never promise availability or claim to have booked a tee time.
- A club has one or more courses that share a pro shop, phone numbers, hours, policies and booking link. Rates and daily conditions belong to each course.
- Clubs keep their published `publicPhone`. Plan for unconditional or conditional forwarding to an assigned `pinboundPhone`. New clubs can start with browser testing before a number is assigned.
- Keep `transferPhone` optional and separate from the forwarded number to avoid loops. Offer a callback when live transfer is unavailable.

| Tool | Current behavior | Before live rollout |
| --- | --- | --- |
| `send_booking_link_sms` | Checks the model's consent flag, destination, configured link and current count. Browser channels and disabled live SMS produce previews. | Enforce one send per call across simultaneous requests and retries. Distinguish preview, submission and delivery. |
| `transfer_to_pro_shop` | Checks phone channel, local opening status and destination. The worker schedules SIP transfer after the handoff speech. | Handle interrupted handoffs and failed transfers, and offer a spoken fallback. |
| `take_callback_message` | Validates contact details, category and notes. Creates or updates a Neon ticket for the call. | Isolate demo tickets and prevent duplicate creation. |

## 4. Reasoning, persistence and evaluation

### Live calls

[The live graph](../packages/agent/src/graphs/live-call.ts) uses the call ID as its checkpoint thread. The worker passes the latest caller text. Checkpoints supply earlier model messages and tool results.

1. `hydrateContext` loads the club, its courses and ordered FAQs on the first turn, then refreshes the courses on subsequent turns. It applies demo overrides and checks shop hours in the club timezone.
2. `voiceResponder` sends the system prompt, message history and tool definitions to the configured model. The default is `anthropic:claude-haiku-5-5`. The worker forwards text from this node to LiveKit.
3. A requested action runs through `policyGuard` and `executeTool`, then returns to the responder with a tool result. A response without tools ends the turn.

### After hangup

The shutdown callback saves the LiveKit transcript, actions, duration, latency estimates and latest captured run ID. It then awaits [the post-call graph](../packages/agent/src/graphs/post-call.ts). `analyzeTranscript` uses the course name, FAQ questions and transcript. `persistAndScore` saves summary, intent, sentiment and knowledge gaps, then sends optional LangSmith feedback.

### Evaluation and observability

The [evaluation runner](../packages/agent/src/evals/run-evals.ts) exercises 26 text scenarios using a Pinecrest fixture and in-memory checkpoints. It checks voice formatting, tool usage and factual constraints, with an optional groundedness judge. Use `--skip-judge` to omit that judge. Model calls still run.

Two follow-ups remain open. The current runner replaces examples in its selected LangSmith dataset, and phone scenarios can reach Twilio if live SMS is enabled. Use a disposable dataset and keep SMS disabled until both safeguards are implemented.

Call metrics currently summarize independent timing events. Add per-turn playback timings and link all turn runs to the call before treating these values as measured end-to-end latency. Test whether interruptions leave the model remembering words the caller never heard. A tool interrupted before it reports back is marked `interrupted` in the model's history, but it may still have finished in the background.

## 5. Planned web routes

Use Server Components for reads, server-side authorization for every club operation and feature folders as the dashboard grows. Keep per-club cache entries isolated.

| Route | Scope |
| --- | --- |
| `/` and `/home` | Existing landing page. `/` sends signed-in staff to the dashboard and `/home` doesn't. Add a rate-limited three-minute Pinecrest call, condition controls, simulated SMS preview and post-call summary. |
| `/auth/sign-in`, `/auth/sign-up` and `/auth/verify-email` | Built |
| `/setup` | Built. Names the club and its courses on first use |
| `/dashboard` | Status updates in a few seconds, call metrics and a staff test call |
| `/dashboard/calls` and `/dashboard/calls/[callId]` | History, transcripts, latency, knowledge gaps and staff-reviewed FAQ suggestions |
| `/dashboard/callbacks` | Open and resolved tickets |
| `/dashboard/club` | Lists the courses. Add hours, rates, policies and ordered FAQs |
| `/dashboard/settings` | Telephone numbers and forwarding instructions |

## 6. Milestone tracker

- [x] **M1 — Workspace and database foundation**
  - Four original workspaces, landing page, shared database schema and Pinecrest seed. The current fixture has 15 FAQs. The seed adds two sample calls and an open ticket when the course has no calls.
- [x] **M2 — LangGraph and LangSmith**
  - Live and post-call graphs, PostgreSQL checkpoints, three tools and the text evaluation suite.
  - Historical M2 results for Claude Haiku were 100% for formatting, tool trajectory and fact constraints, and 87.6% for groundedness and helpfulness. Re-run before publishing updated benchmarks.
- [x] **M3 — Voice worker**
  - Node.js 24, LiveKit Agents 1.12.1 in the lockfile, streaming adapter, interruption signal, data channels, metrics, call lifecycle, SIP helper and Dockerfile.
  - Local registration verified with `lk cloud auth` and `bun run dev:voice`. Test through the current development deployment's Agent Console link.
- [ ] **M4 — Neon Auth and staff dashboard**
  - Done: sign-in, sign-up, email verification, club setup and ownership, redirects and the dashboard shell with placeholder pages.
  - Drop the unused `courses` columns that moved to `clubs`, and `course_id` on FAQs, calls and callbacks.
  - Implement the planned staff routes and authorized test calls. Validate local dates, hours and daily status expiration.
  - Configure server-side LiveKit credentials. Decide whether to return the room URL with the token or supply a public URL at build time.
- [ ] **M5 — Public browser demo**
  - Issue short-lived room access, enforce rate limits, isolate demo data and controls, and connect the worker's existing three-minute cap and preview events to the UI.
- [ ] **M6 — Twilio SIP and SMS**
  - Provision one demo number, map inbound calls to Pinecrest and verify open-hours transfers and after-hours callbacks. Reject unmatched production calls before falling back to demo data.
  - Isolate evaluation SMS first. Validate consent, retries and provider outcomes before enabling live SMS.
- [ ] **M7 — Production deployment and portfolio**
  - Deploy the web app to Vercel and the voice worker to LiveKit Cloud. Verify a clean Linux image, real audio latency, interrupted calls, post-call recovery, data retention and benchmark results.

## 7. Deferred to V2

- Uploaded PDF and Markdown retrieval using pgvector
- Live weather via Open-Meteo
- Audio recording and playback via LiveKit Egress and object storage
- Team invites and role management
- Stripe billing and self-service Twilio number purchasing
