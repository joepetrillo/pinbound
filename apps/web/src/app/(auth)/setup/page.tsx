import type { Metadata } from "next";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import {
  CreateClub,
  CreateClubSkeleton,
} from "@/features/club/components/create-club";

export const metadata: Metadata = { title: "Set up your club" };

export default function SetupPage() {
  return (
    <Card>
      <Suspense fallback={<CreateClubSkeleton />}>
        <CreateClub />
      </Suspense>
    </Card>
  );
}
