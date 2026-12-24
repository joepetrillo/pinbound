import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/features/user/user-queries";

import { UserMenuClient } from "./user-menu-client";

export const UserMenu = async () => {
  const user = await requireUser();

  return <UserMenuClient email={user.email} name={user.name} />;
};

export const UserMenuSkeleton = () => (
  <div aria-hidden className="flex h-14 items-center gap-2 px-3">
    <Skeleton className="size-8 shrink-0" />
    <div className="flex flex-1 flex-col gap-2">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-3 w-36" />
    </div>
  </div>
);
