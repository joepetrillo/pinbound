import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/user/user-queries";
import {
  DASHBOARD_PATH,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "@/features/user/user-routes";

export const HeaderActions = async () => {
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

export const HeaderActionsSkeleton = () => <Skeleton className="h-9 w-24" />;
