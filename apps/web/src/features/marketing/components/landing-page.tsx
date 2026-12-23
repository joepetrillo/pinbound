import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SIGN_UP_PATH } from "@/features/user/user-routes";

const CAPABILITIES = [
  {
    title: "Live daily conditions",
    description:
      "Flip frost delays, cart-path-only rules, or tournament notes once in the morning and every caller hears the update immediately.",
  },
  {
    title: "Booking link texts",
    description:
      "No tee-sheet integration required. Confirm the golfer’s number and text them straight to your online booking page.",
  },
  {
    title: "Smart pro shop routing",
    description:
      "Transfers to your desk during open hours and captures structured callback tickets after hours or when staff is busy.",
  },
] as const;

export const LandingPage = () => (
  <div className="flex flex-col gap-12 py-12 md:gap-16 md:py-20">
    <section className="flex flex-col items-start gap-6">
      <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        The 24/7 AI voice receptionist for golf pro shops
      </h1>
      <p className="max-w-xl text-lg text-pretty text-muted-foreground">
        Answers common golfer calls around the clock, shares live morning course
        conditions, texts your online booking link, and logs callbacks when the
        shop is closed.
      </p>
      <Link className={buttonVariants({ size: "lg" })} href={SIGN_UP_PATH}>
        Get started
      </Link>
    </section>
    <section
      aria-label="Features"
      id="features"
      className="grid gap-4 md:grid-cols-3"
    >
      {CAPABILITIES.map(({ description, title }) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle>
              <h2>{title}</h2>
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </section>
  </div>
);
