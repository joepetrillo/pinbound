import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/user/user-queries";
import {
  DASHBOARD_PATH,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "@/features/user/user-routes";
import { cn } from "@/lib/utils";

export const HeaderAccountLinks = async () => {
  const user = await getCurrentUser();

  if (user !== null) {
    return (
      <Link className={buttonVariants()} href={DASHBOARD_PATH}>
        Dashboard
      </Link>
    );
  }

  return (
    <>
      <Link
        className={buttonVariants({ variant: "ghost" })}
        href={SIGN_IN_PATH}
      >
        Sign in
      </Link>
      <Link className={buttonVariants()} href={SIGN_UP_PATH}>
        Sign up
      </Link>
    </>
  );
};

/** The same links as full-width buttons, for the phone menu. */
export const MobileMenuAccountLinks = async () => {
  const user = await getCurrentUser();

  if (user !== null) {
    return (
      <Link className={buttonVariants({ size: "lg" })} href={DASHBOARD_PATH}>
        Dashboard
      </Link>
    );
  }

  return (
    <>
      <Link className={buttonVariants({ size: "lg" })} href={SIGN_UP_PATH}>
        Sign up
      </Link>
      <Link
        className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
        href={SIGN_IN_PATH}
      >
        Sign in
      </Link>
    </>
  );
};

/** Sized like the Dashboard button, the smaller of the two results. */
export const HeaderAccountLinksSkeleton = () => (
  <Skeleton className="h-9 w-24.5" />
);

export const MobileMenuAccountLinksSkeleton = () => (
  <Skeleton className="h-10 w-full" />
);
