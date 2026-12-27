# Pinbound plan

Build a 24/7 voice receptionist for golf pro shops. Staff should be able to update daily conditions once, review calls and follow up on messages. Golfers should get accurate answers and a clear route to booking or staff.

**Now:** accounts and clubs are built. Next is the first phone call to the demo club, [step 3](#6-path-to-the-first-mvp). See the [README](../README.md) for setup, commands and the call flow.

## 1. Stack and services

| Layer | Current implementation | MVP target |
| --- | --- | --- |
| Workspace | TypeScript, Bun 1.4.5 workspaces and catalog, Ultracite with Oxlint and Oxfmt | Keep shared versions in the root catalog |
| Web | Next.js 16 App Router, Cache Components, React 19, Tailwind 4, shadcn, landing page, Neon Auth accounts, club setup and dashboard shell | Staff dashboard and public demo |
| Voice | Node.js 24, LiveKit Agents, Deepgram Nova 3, Silero, Cartesia Sonic 3 | LiveKit Cloud worker and telephone calls |
| Reasoning | LangGraph, Anthropic via LangChain, PostgresSaver, LangSmith | Trace each call across turns and audio events |
| Data | Neon Postgres, Drizzle, six application tables | Clubs with one or more courses, and one account per club |
| Telephony | LiveKit SIP transfer helper, Twilio SMS client and simulated SMS previews | Verified inbound Twilio SIP trunk, transfers and live SMS |

## 2. Workspace and data ownership

- [apps/voice](../apps/voice/src/main.ts) owns sessions, audio, interruptions, room events, transfer execution and call finalization.
- [apps/web](../apps/web/src/app) serves the landing page, staff sign-in, club setup and the dashboard shell. Dashboard data and public calling interfaces remain planned.
- [packages/agent](../packages/agent/src) contains domain logic, graphs, model and checkpoint infrastructure, tool definitions and executors, and evaluations.
- [packages/db](../packages/db/src/schema.ts) owns the Drizzle schema, Neon HTTP client, migrations, seed script and Pinecrest demo data. Reads and writes live in [queries](../packages/db/src/queries), so apps and graphs don't build SQL themselves.
- [packages/shared](../packages/shared/src/types.ts) holds the types used across workspaces and the [messages](../packages/shared/src/room-events.ts) the voice worker and browser exchange.

The application tables are `clubs`, `club_members`, `courses`, `course_faqs`, `calls` and `callback_tickets`. The [Drizzle configuration](../packages/db/drizzle.config.ts) targets the public schema and excludes LangGraph's four checkpoint tables. Use the direct database connection for schema operations and checkpoint setup. Runtime Drizzle HTTP queries and the checkpointer's separate `pg.Pool` prefer the pooled URL.

## 3. Product and telephony rules

- The MVP has no tee-sheet integration. Explain rates and policies, share posted conditions and offer the official booking link. Never promise availability or claim to have booked a tee time.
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

1. `hydrateContext` loads the club, its courses and ordered FAQs on the first turn, then refreshes the courses on subsequent turns. Hours, policies and FAQs stay as they were when the call began. It applies demo overrides and checks shop hours in the club timezone.
2. `voiceResponder` sends the system prompt, message history and tool definitions to the configured model. The default is `anthropic:claude-haiku-5-5`. The worker forwards text from this node to LiveKit.
3. A requested action runs through `policyGuard` and `executeTool`, then returns to the responder with a tool result. A response without tools ends the turn.

### After hangup

The shutdown callback saves the LiveKit transcript, actions, duration, latency estimates and latest captured run ID. It then awaits [the post-call graph](../packages/agent/src/graphs/post-call.ts). `analyzeTranscript` uses the club and course names, FAQ questions and transcript. `persistAndScore` saves summary, intent, sentiment and knowledge gaps, then sends optional LangSmith feedback.

### Evaluation and observability

The [evaluation runner](../packages/agent/src/evals/run-evals.ts) exercises 26 text scenarios using a Pinecrest fixture and in-memory checkpoints. It checks voice formatting, tool usage and factual constraints, with an optional groundedness judge. Use `--skip-judge` to omit that judge. Model calls still run.

Two follow-ups remain open. The current runner replaces examples in its selected LangSmith dataset, and phone scenarios can reach Twilio if live SMS is enabled. Use a disposable dataset and keep SMS disabled until both safeguards are implemented.

Call metrics currently summarize independent timing events. Add per-turn playback timings and link all turn runs to the call before treating these values as measured end-to-end latency. Test whether interruptions leave the model remembering words the caller never heard. A tool interrupted before it reports back is marked `interrupted` in the model's history, but it may still have finished in the background.

## 5. Planned web routes

Use Server Components for reads, server-side authorization for every club operation and feature folders as the dashboard grows. Keep per-club cache entries isolated.

| Route | Scope |
| --- | --- |
| `/` and `/home` | Existing landing page. `/` sends signed-in staff to the dashboard and `/home` doesn't. Add a rate-limited three-minute Pinecrest call, condition controls, simulated SMS preview and post-call summary. |
| `/auth/sign-in`, `/auth/sign-up`, `/auth/verify-email`, `/auth/forgot-password` and `/auth/reset-password` | Built |
| `/setup` | Built. Names the club and its courses on first use |
| `/dashboard` | Status updates in a few seconds, call metrics and a staff test call |
| `/dashboard/calls` and `/dashboard/calls/[callId]` | History, transcripts, latency, knowledge gaps and staff-reviewed FAQ suggestions |
| `/dashboard/callbacks` | Open and resolved tickets |
| `/dashboard/club` | Lists the courses. Add editing for the club's name, courses, hours, rates, policies and ordered FAQs |
| `/dashboard/settings` | Telephone numbers and forwarding instructions |

## 6. Path to the first MVP

The MVP is one demo club that a golfer can really call. The agent answers, transfers or takes a message, and texts a booking link. Staff see the call and follow up in the dashboard. Each step below is about one pull request.

- [x] **Foundation.** Database, live and post-call graphs, voice worker, text evaluations, sign-in and the dashboard shell.
  - Claude Haiku once scored 100% for formatting, tool use and facts, and 87.6% for groundedness and helpfulness. Those runs predate several changes, so re-run them before quoting the numbers.
- [x] **1. Safe database changes.** Migrations that run on deploy, and checks on every pull request.
- [x] **2. Accounts and clubs.** Email codes, club setup, and clubs with one or more courses.
- [ ] **3. First phone call to the demo club.** The live audio is the least proven part, so test it before building more around it.
  - Deploy the worker to LiveKit Cloud against the Neon `dev` branch, using the demo club.
  - Attach LiveKit's [free US number](https://docs.livekit.io/telephony/start/phone-numbers). It can't transfer calls, so staff transfers wait for step 7. Check that the worker receives the dialed number.
  - Stop unknown numbers from reaching the demo club by accident, and limit the length of every call. Only `web_demo` calls have a limit today.
  - Re-run the evaluations, then call it with noise, interruptions and a two-course club. Write down what fails.
- [ ] **4. Dashboard, reading.** Real calls, transcripts, callbacks and an overview.
  - Drop the unused `email_code_requests` table, the `courses` columns that moved to `clubs`, and `course_id` on FAQs, calls and callbacks.
- [ ] **5. Dashboard, editing.** Daily conditions, hours, rates, policies and FAQs. Staff can also resolve callbacks.
  - Let staff change anything they entered at setup: the club's name, and adding, renaming or removing courses. Let people change their own name too.
  - Update the greeting when the club's name changes, because setup writes the name into it.
  - Expire daily conditions at the end of the club's day. Today a frost delay stays until someone clears it.
  - Give each course its own controls, and let staff correct the default hours and time zone.
- [ ] **6. Browser calls.** Staff test calls, and a public three-minute demo.
  - Issue short-lived room tokens on the server, limit use per visitor, and keep demo tickets apart from real ones.
- [ ] **7. Real calls.** A Twilio number, transfers to the shop, and the worker on the Neon `production` branch.
  - Handle failed and interrupted transfers with a spoken fallback, and block duplicate callback tickets.
  - Say at the start of every call that this is an AI assistant and the call is transcribed. Keep that line in code, so editing the greeting can't remove it. Some states restrict secret recording, so get legal advice before a real club's callers use it.
  - Publish real privacy and terms pages. Decide how long to keep transcripts, and delete the matching LangGraph checkpoints and LangSmith traces too.
  - Use a LiveKit plan with cold start prevention. On the free plan an idle worker can take [10 to 20 seconds](https://docs.livekit.io/deploy/admin/quotas-and-limits) to answer.
  - Give `production` its own database password, and run `checkpointer:setup` there.
  - Start the Twilio texting registration here. It needs the public privacy page and [proof of how callers agree to texts](https://www.twilio.com/docs/messaging/compliance/a2p-10dlc/quickstart), and review can take days or longer.
- [ ] **8. Real texts.** One booking link per call, even with retries or two requests at once.
  - Keep evaluations from ever reaching Twilio. Tell a preview, a sent text and a delivered text apart.
- [ ] **9. Launch.** Browser tests, error alerts, measured call latency and the `pinbound.golf` domain.
  - Move off Vercel's Hobby plan before any commercial use.

### Sign-in: what stays on Neon Auth and what changes

Stay on [Neon Auth](https://neon.com/docs/auth/overview) for accounts, passwords, codes and sessions. These parts need to move or change:

| Change | Why | When |
| --- | --- | --- |
| Send the code emails ourselves, through Neon's [`send.otp` webhook](https://neon.com/docs/auth/guides/webhooks) | Neon allowed three codes a minute when we repeated one email from one IP address, and more from several IP addresses, so someone could still flood an inbox. The webhook lets us limit codes for each email address, and use our own address and design | Before real customers sign up. Until then, keep sign-up for testing |
| Finish Neon's [production checklist](https://neon.com/docs/auth/production-checklist): set the app name that emails show, and turn off localhost access | The defaults are meant for development | Before real customers sign up |
| Keep the Auth settings in a script | They're set by hand on each Neon branch, so one can drift from another | When a setting next changes, or a new branch needs them |
| Add two-step sign-in | Neon's [roadmap](https://neon.com/docs/auth/roadmap) says it's coming soon | When a club asks for it |

Move off Neon Auth only if it can't do something customers need. It runs on [Better Auth](https://www.better-auth.com), so hosting that ourselves is the closest replacement. Most sign-in code is in `apps/web/src/features/user` and `apps/web/src/lib/auth.ts`. The proxy and the user IDs in `club_members` depend on it too.

## 7. After the MVP

Other golf phone agents already book into live tee sheets, such as [CourseRev with Club Caddie](https://www.prweb.com/releases/courserevai-and-clubcaddie-partner-to-bring-ai-powered-tee-time-booking-to-golf-courses-302370457.html). A booking link is enough to prove the calls work, but probably not enough to win a shop that has seen one of those. Show the MVP to a real pro shop before choosing what comes next.

| Later feature | What it builds on | What changes |
| --- | --- | --- |
| Tee sheet booking | Tools pass through `policyGuard` before they run | Add tools and a connection per club. Start with one provider |
| Team invites and roles | `club_members` already allows several accounts per club | Add a role column and invites |
| One account, several clubs | Every dashboard read goes through `requireClub` | Change the key on `club_members` and add a club switcher |
| Text or web chat | `packages/agent` has no LiveKit code | Add a channel and an app that calls the same graph |
| Billing and buying numbers | The club owns its numbers and calls | Add a plan to `clubs` and count usage from `calls` |
| Call recordings | Each call has its own row and room | Add LiveKit Egress, storage, and consent wording |
| Uploaded documents and live weather | The prompt is built from the club each turn | Add retrieval or a weather lookup when FAQs stop being enough |

None of these need the MVP's tables or graphs replaced. Don't build for them early.
