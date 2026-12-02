import { ThemeSwitch } from "@/components/theme-switch";

const CAPABILITIES = [
  {
    title: "Live daily conditions",
    description:
      "Flip frost delays, cart-path-only rules, or tournament notes once in the morning and every caller hears the update immediately.",
  },
  {
    title: "Booking link texts",
    description:
      "No tee-sheet integration required. Confirm the golfer's number and text them straight to your online booking page.",
  },
  {
    title: "Smart pro shop routing",
    description:
      "Transfers to your desk during open hours and captures structured callback tickets after hours or when staff is busy.",
  },
] as const;

const Home = () => (
  <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col justify-between px-6 py-10">
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="size-2.5 rounded-full bg-fairway" />
        <span className="text-base font-semibold tracking-tight">Pinbound</span>
      </div>
      <ThemeSwitch />
    </header>

    <section className="my-auto py-20">
      <p className="mb-4 font-mono text-xs tracking-wider text-muted-foreground uppercase">
        In development · Milestone 1 complete
      </p>
      <h1 className="max-w-2xl text-4xl leading-tight font-semibold tracking-tight sm:text-6xl">
        The 24/7 AI voice receptionist for golf pro shops.
      </h1>
      <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
        Answers common golfer calls around the clock, shares live morning course
        conditions, texts your online booking link, and logs callbacks when the
        shop is closed.
      </p>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {CAPABILITIES.map((item) => (
          <div
            className="rounded-xl border border-border bg-card p-5 text-card-foreground"
            key={item.title}
          >
            <h2 className="text-sm font-semibold">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>

    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-6 font-mono text-xs text-muted-foreground">
      <span>Pinecrest Golf Club demo coming in M5</span>
      <span>LiveKit · LangGraph · LangSmith · Neon</span>
    </footer>
  </main>
);

export default Home;
