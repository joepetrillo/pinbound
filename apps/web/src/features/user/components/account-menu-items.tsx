import Link from "next/link";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/features/user/user-queries";
import {
  DASHBOARD_PATH,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "@/features/user/user-routes";

export const AccountMenuItems = async () => {
  const user = await getCurrentUser();

  if (user !== null) {
    return (
      <DropdownMenuItem render={<Link href={DASHBOARD_PATH} />}>
        Dashboard
      </DropdownMenuItem>
    );
  }

  return (
    <>
      <DropdownMenuItem render={<Link href={SIGN_IN_PATH} />}>
        Sign in
      </DropdownMenuItem>
      <DropdownMenuItem render={<Link href={SIGN_UP_PATH} />}>
        Sign up
      </DropdownMenuItem>
    </>
  );
};

export const AccountMenuItemsSkeleton = () => (
  <DropdownMenuItem disabled>
    <Skeleton className="h-5 w-24" />
  </DropdownMenuItem>
);
