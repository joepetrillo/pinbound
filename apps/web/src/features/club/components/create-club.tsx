import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getClub } from "@/features/club/club-queries";
import { SignOutButton } from "@/features/user/components/sign-out-button";
import { DASHBOARD_PATH, SETUP_PATH } from "@/features/user/user-routes";

import { CreateClubForm } from "./create-club-form";

export const CreateClub = async () => {
  const club = await getClub();

  if (club !== null) {
    redirect(DASHBOARD_PATH);
  }

  return <CreateClubForm leaveButton={<SignOutButton />} />;
};

export const CreateAnotherClub = async () => {
  const club = await getClub();

  if (club === null) {
    redirect(SETUP_PATH);
  }

  return (
    <CreateClubForm
      leaveButton={
        <Button
          nativeButton={false}
          render={<Link href={DASHBOARD_PATH} />}
          variant="secondary"
        >
          Cancel
        </Button>
      }
    />
  );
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
