import { redirect } from "next/navigation";

import { CardContent } from "@/components/ui/card";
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
  <CardContent aria-hidden>
    <div className="flex flex-col gap-6">
      <Skeleton className="h-12.5 w-full" />
      <div className="flex flex-col gap-7">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-21 w-full" />
      </div>
    </div>
  </CardContent>
);
