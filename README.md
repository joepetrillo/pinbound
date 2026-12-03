# Pinbound

A multi-tenant, 24/7 AI voice receptionist platform built for golf pro shops. Pinbound answers common golfer questions, shares live daily course conditions (_Frost Delay_, _Cart Path Only_, _Aerification_, tournaments), texts online booking links, transfers calls during open pro shop hours, and captures structured callback tickets — without requiring tee-sheet PMS integrations.

## How It Works

Instead of relying on fragile prompt-response wrappers or serverless functions that time out, Pinbound uses a persistent, stateful architecture designed for low-latency audio and strict operational reliability.

### 1. Telephony & Audio Pipeline

Calls enter either via **Twilio Elastic SIP Trunking** (standard phone calls) or directly from the browser via **WebRTC** (for the zero-login landing-page demo and staff testing). **LiveKit Cloud** routes real-time audio to a dedicated, long-running voice worker (`apps/voice`), which streams speech-to-text (**Deepgram**) and text-to-speech (**Cartesia**) through **LiveKit Inference**.

### 2. Stateful Agent & Guardrails (LangGraph)

Inside the voice worker, a **LangGraph** `StateGraph` backed by **Neon Postgres** (`PostgresSaver`) orchestrates every turn of the conversation (`hydrateContext → voiceResponder → policyGuard → executeTool`). To prevent hallucinations or unauthorized side effects on sensitive actions (such as live call transfers or sending SMS), deterministic business rules — open hours, caller confirmation, E.164 validation, and rate limits — are enforced in pure TypeScript by the `policyGuard` node before any tool executes. LLM generation is isolated to a single `voiceResponder` node (`claude-haiku-5-5` with thinking disabled for low TTFT) so token streaming to TTS stays fast, clean, and free of internal tool or guardrail chatter.

### 3. Post-Call Intelligence & Staff Dashboard

When a caller hangs up, an asynchronous post-call LangGraph workflow runs off the live audio path to analyze the transcript, generate structured call summaries, flag unanswered **Knowledge Gaps** for staff to turn into FAQs, and log feedback and trace telemetry to **LangSmith**. Everything feeds into a multi-tenant **Next.js 16** dashboard (secured with **Neon Auth** and backed by **Neon Postgres + Drizzle ORM**) where pro shop staff can toggle daily course conditions, review transcripts and latency breakdowns, and resolve callback tickets.

## Monorepo Layout

```text
apps/
  web/        # Next.js 16 landing demo + multi-tenant staff dashboard (Vercel)
  voice/      # LiveKit Agents TypeScript voice worker (LiveKit Cloud)

packages/
  agent/      # LangGraph live & post-call graphs, tools, guardrails & LangSmith evals
  db/         # Shared Drizzle ORM schema, Zod domain types, Neon client & seed script
```

## Getting Started

Copy `.env.example` to `.env`, populate your Neon, Anthropic, LangSmith, and LiveKit credentials, then run:

```bash
bun install
bun run db:push
bun run db:seed
bun run checkpointer:setup
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Common Commands

- `bun dev` — Start the Next.js web app (`apps/web`)
- `bun run eval` — Sync scenarios and run the 26-case LangSmith evaluation suite (`--model <provider:model>` to benchmark models)
- `bun run check` / `bun run fix` — Run Ultracite (Oxlint + Oxfmt) checks and auto-fixes
- `bun run typecheck` — Typecheck all workspaces
- `bun run build` — Create a production Next.js build
