import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { SIGN_UP_PATH } from "@/features/user/user-routes";
import { cn } from "@/lib/utils";

export const LandingPage = () => (
  <section className="flex flex-1 flex-col items-center justify-center gap-6 py-16 text-center">
    <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance md:text-5xl">
      The AI receptionist for golf pro shops
    </h1>
    <p className="max-w-md text-lg text-balance text-muted-foreground">
      Pinbound answers every call, day or night, so your staff can look after
      the golfers in front of them.
    </p>
    <div className="flex flex-wrap justify-center gap-2">
      <Link className={buttonVariants({ size: "lg" })} href={SIGN_UP_PATH}>
        Get started
      </Link>
      <Link
        className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
        href="/contact"
      >
        Contact us
      </Link>
    </div>
  </section>
);
