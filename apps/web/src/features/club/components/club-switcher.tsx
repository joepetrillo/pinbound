import { Skeleton } from "@/components/ui/skeleton";
import { getClubs, requireClub } from "@/features/club/club-queries";

import { ClubSwitcherClient } from "./club-switcher-client";

export const ClubSwitcher = async () => {
  const selectedClub = await requireClub();
  const clubs = await getClubs();

  return (
    <ClubSwitcherClient
      clubs={clubs.map(({ id, name }) => ({ id, name }))}
      selectedId={selectedClub.id}
    />
  );
};

export const ClubSwitcherSkeleton = () => (
  <div aria-hidden className="flex h-9 items-center px-3">
    <Skeleton className="h-4 w-36" />
  </div>
);
