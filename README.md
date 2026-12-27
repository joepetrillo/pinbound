# Pinbound

Pinbound answers golf pro shop calls using a speech-to-text → language model → text-to-speech pipeline. The voice worker can answer questions about a club and its courses, offer a booking link, record a callback and request a staff transfer. It has no live tee sheet and cannot reserve a tee time.

**Current status** — The worker runs locally against LiveKit Cloud. The Next.js app has a landing page, staff accounts with email verification, club setup and a dashboard shell. Dashboard data, public browser calls, live telephone validation and production deployment are [next in the plan](docs/plan.md#6-path-to-the-first-mvp).

## Run locally

Use Bun 1.4.5 for installation and workspace scripts, Node.js 24 for the voice worker, and the [LiveKit CLI](https://docs.livekit.io/reference/developer-tools/livekit-cli/) for voice development. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
cp -n .env.example .env
```

For the web app alone, fill in the two Neon Auth settings below, run `bun run dev` and open [localhost:3000](http://localhost:3000). It doesn't start the voice worker.

### Configure the worker

Keep credentials in the untracked root `.env`. The voice, web, database and agent scripts explicitly load that file.

| Purpose | Settings |
| --- | --- |
| Neon | Set `DATABASE_URL` to the direct connection and `DATABASE_URL_POOLED` to the pooled connection. Runtime clients fall back to the direct URL if the pooled variable is absent. |
| Language model | Set `ANTHROPIC_API_KEY` for the default model. Optional `PINBOUND_LLM_MODEL` selects a model with a compatible installed provider. |
| Voice | Optionally set `CARTESIA_VOICE_ID` and `LIVEKIT_AGENT_NAME`. The default worker name is `pinbound-receptionist`. |
| LiveKit | Sign in locally using the CLI. The SIP transfer helper separately requires `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`. |
| LangSmith | Set `LANGSMITH_TRACING`, `LANGSMITH_API_KEY` and `LANGSMITH_PROJECT` for tracing. For local testing without LangSmith, set tracing to false and leave the key empty. Post-call feedback checks for the key separately. |
| SMS | Keep `TWILIO_SMS_ENABLED=false` for development and evaluations. Live sends require Twilio credentials and a sender number. |
| Web | Set `NEON_AUTH_BASE_URL` to the Auth URL of the Neon `dev` branch and `NEON_AUTH_COOKIE_SECRET` to the output of `openssl rand -base64 32`. `NEXT_PUBLIC_LIVEKIT_URL` is a placeholder for future web work. Keep all secrets server-side. |

Use a dedicated development database. For a new database, review the target before running the following commands. They create the application tables, initialize LangGraph tables and seed Pinecrest. Re-seeding updates the demo club and its first course, and replaces the club's FAQs.

```sh
bun run db:migrate
bun run checkpointer:setup
bun run db:seed
```

Check the project subdomain in [livekit.toml](apps/voice/livekit.toml). Sign in once, then start the worker.

```sh
lk cloud auth
bun run dev:voice
```

Bun runs `lk agent dev` from `apps/voice`. The CLI finds [src/main.ts](apps/voice/src/main.ts), launches Node.js, reloads changes and refreshes the [worker token](https://docs.livekit.io/reference/developer-tools/livekit-cli/auth/). Look for `registered worker` and open the Agent Console link printed for that development deployment. Registration verifies connectivity. A test call also exercises the database, model and audio providers.

Try asking “Can I walk on Saturday morning?” Pinecrest allows weekend walking after 1 PM. Use fictional caller details. Demo calls and callbacks can write to Neon.

## Where things live

| Folder | What it does |
| --- | --- |
| [apps/voice](apps/voice/src) | The always-on worker that handles call audio with LiveKit |
| [apps/web](apps/web/src) | The Next.js site, sign-in and staff dashboard |
| [packages/agent](packages/agent/src) | The agent's decisions, prompt, tools and evaluations, with no audio code |
| [packages/db](packages/db/src) | Tables, migrations, queries and demo data |
| [packages/shared](packages/shared/src) | Types that the other folders share |

## How a turn works

```mermaid
flowchart LR
    Caller <--> Room[LiveKit room]
    Room --> STT[Deepgram Nova 3]
    STT --> Adapter[LangGraphLLMStream]
    Adapter --> Graph[Live call graph]
    Graph <--> Model[Claude]
    Graph <--> DB[(Neon)]
    Graph -->|Response text| Adapter
    Adapter --> TTS[Cartesia Sonic 3]
    TTS --> Room
```

1. [Call lifecycle](apps/voice/src/call-lifecycle.ts) resolves the club and creates a call. LiveKit speaks the stored greeting directly.
2. [The adapter](apps/voice/src/langgraph-llm-stream.ts) passes the latest caller text to [the live graph](packages/agent/src/graphs/live-call.ts). The call ID identifies its checkpoint thread.
3. The graph loads the club and its courses, checks local hours and builds [the prompt](packages/agent/src/domain/prompts.ts). Later turns refresh daily conditions. Tool requests go through [policy checks](packages/agent/src/domain/policy-guard.ts) and [executors](packages/agent/src/tools/executors.ts) before the model responds again.
4. The adapter forwards responder text to LiveKit for playback. At shutdown, the worker saves the transcript and awaits [post-call analysis](packages/agent/src/graphs/post-call.ts).

## Web app routes

| Route | Signed out | Signed in |
| --- | --- | --- |
| `/` | Landing page | Redirects to `/dashboard` |
| `/home` | Landing page | Landing page with a Dashboard button |
| `/auth/sign-in` and `/auth/sign-up` | Form | Redirects to `/dashboard` |
| `/auth/verify-email` | Asks for the emailed code | Redirects to `/dashboard` |
| `/auth/forgot-password` and `/auth/reset-password` | Emails a code, then takes a new password | Redirects to `/dashboard` |
| `/setup` | Redirects to sign-in | Names the club and its courses, once |
| `/dashboard` and below | Redirects to sign-in, then back | Dashboard, or `/setup` before there's a club |

[proxy.ts](apps/web/src/proxy.ts) makes these redirects before a page renders. It's a shortcut, not the security check. Dashboard reads and actions must also call `requireClub` from [club-queries.ts](apps/web/src/features/club/club-queries.ts), and load only rows with that club's ID.

Each Neon branch has its own users and Auth URL. Vercel production uses the Neon `production` branch. Local development and Vercel previews use `dev`. Neon Auth rejects sign-ins from sites it doesn't know, so add each new preview or production address to that branch's trusted domains. The Auth settings also decide whether new accounts must verify their email. The app works with that setting on or off. Turn on `revoke_sessions_on_password_reset` for each branch, so a new password signs out every other device. Turn off `send_verification_email_on_sign_in`, because the app sends that code itself.

Neon Auth limits how often people can try. When tested in December 2026 with one repeated email address, it allowed five sign-ins and five sign-ups every 10 seconds, and three emailed codes a minute. Neon doesn't publish these numbers, so they can change. It probably counts each email and IP address together, but Neon hasn't confirmed that. Neon only sees our server's IP address. Its support team found that different emails from one IP address didn't use up each other's limit, but didn't test a large burst.

## Clubs and courses

A club is one pro shop with one or more courses. For example, a club with a North and a South course answers one phone line for both. The [schema](packages/db/src/schema.ts) splits the details this way.

| Belongs to the club | Belongs to each course |
| --- | --- |
| Name, phone numbers, hours, time zone, greeting, booking link, policies, FAQs, calls and callbacks | Name, rates and daily conditions |

`club_members` links a Neon Auth user to a club. An account can run several clubs, and a cookie remembers which one its dashboard shows. The voice agent finds the club by the number dialed, then gets every course in its prompt and asks which one the caller means when the answer differs.

## Database changes

The database code uses the [Drizzle v1 release candidate](https://orm.drizzle.team/docs/upgrade-v1). Tables live in [schema.ts](packages/db/src/schema.ts) and the links between them in [relations.ts](packages/db/src/relations.ts). Every change to a table ships as a migration folder in [packages/db/drizzle](packages/db/drizzle), holding its SQL and a snapshot of the schema. Keep both files, and don't rename the folder.

1. Edit `schema.ts`, then run `bun run db:generate` and read the SQL it writes.
2. Run `bun run db:migrate` to apply it to the database in your `.env`. Check that `.env` points at the Neon `dev` branch.
3. Commit the schema and the migration together. A check on the PR fails if the migration is missing.

Vercel applies new migrations at the start of each build. Previews change the shared `dev` database, and merging to `main` changes production. If a migration fails, the build stops and the site stays on its last version.

The old version keeps serving while a build runs, so a migration must work with the code already live. Add columns and tables first, and remove old ones in a later PR once nothing uses them. After a migration has run on a shared database, don't edit it. Write a new one.

Neon Auth creates and updates the `neon_auth` tables itself, and LangGraph owns the `checkpoint` tables. Don't add either to `schema.ts`.

## Development conventions

Shared versions live in the root [Bun catalog](https://bun.com/docs/pm/catalogs). Each workspace still declares the packages it uses with `catalog:`. Use explicit `.ts` extensions for relative imports in the worker and shared packages so Node and Bun can resolve them. Keep package exports such as `@pinbound/db/client` and existing Next.js imports unchanged.

| Command | Purpose |
| --- | --- |
| `bun run check` / `bun run fix` | Check formatting and lint rules or apply automatic fixes |
| `bun run typecheck` | Type-check every workspace |
| `bun run test` | Run the unit tests, which need no keys or network |
| `bun run build` / `bun run start` | Build or serve the Next.js production app |
| `bun run db:generate` / `bun run db:migrate` | Write a migration from schema changes or apply new ones |
| `bun run db:check` | Check the migration history for conflicts |
| `bun run db:studio` | Inspect the configured database |
| `bun run eval` | Run the 26 text scenarios against LangSmith and the configured model |

**Before running evaluations**, use a disposable LangSmith dataset and disable live SMS. The runner deletes existing examples in the selected dataset before uploading the local suite, even when limiting the number of test cases. Model calls can incur charges.

Build the voice image from the repository root so Docker can access the workspace manifests and shared source.

```sh
docker build -f apps/voice/Dockerfile -t pinbound-voice .
```

The container runs `node apps/voice/src/main.ts start`. Supply runtime credentials through the hosting environment. The image does not use your local CLI sign-in.
