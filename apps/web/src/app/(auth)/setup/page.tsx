import type { Metadata } from "next";
import { Suspense } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CreateClub,
  CreateClubSkeleton,
} from "@/features/club/components/create-club";

export const metadata: Metadata = { title: "Set up your club" };

export default function SetupPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Set up your club</h1>
        </CardTitle>
        <CardDescription>
          Pinbound answers calls for every course your pro shop runs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<CreateClubSkeleton />}>
          <CreateClub />
        </Suspense>
      </CardContent>
    </Card>
  );
}
