import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { getClub } from "@/features/club/club-queries";
import { DASHBOARD_PATH } from "@/features/user/user-routes";

import { CreateClubForm } from "./create-club-form";

export const CreateClub = async () => {
  const club = await getClub();

  if (club !== null) {
    redirect(DASHBOARD_PATH);
  }

  return <CreateClubForm />;
};

export const CreateClubSkeleton = () => (
  <div aria-hidden className="flex flex-col gap-7">
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-36 w-full" />
    <Skeleton className="h-9 w-full" />
  </div>
);
