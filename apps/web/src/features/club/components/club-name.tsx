import { Skeleton } from "@/components/ui/skeleton";
import { requireClub } from "@/features/club/club-queries";

export const ClubName = async () => {
  const club = await requireClub();

  return <span className="truncate">{club.name}</span>;
};

export const ClubNameSkeleton = () => <Skeleton className="h-3 w-32" />;
