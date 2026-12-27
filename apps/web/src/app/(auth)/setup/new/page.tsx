import type { Metadata } from "next";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import {
  CreateAnotherClub,
  CreateClubSkeleton,
} from "@/features/club/components/create-club";

export const metadata: Metadata = { title: "Create a club" };

export default function CreateClubPage() {
  return (
    <Card>
      <Suspense fallback={<CreateClubSkeleton />}>
        <CreateAnotherClub />
      </Suspense>
    </Card>
  );
}
