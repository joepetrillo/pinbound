import type { Metadata } from "next";
import { Suspense } from "react";

import { DataList, DataListRow } from "@/components/data-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ClubDetails,
  ClubDetailsSkeleton,
  DeleteClub,
} from "@/features/club/components/club-settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Details for the club you’re viewing.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Club details</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<ClubDetailsSkeleton />}>
            <ClubDetails />
          </Suspense>
        </CardContent>
      </Card>
      <Card variant="destructive">
        <CardHeader>
          <CardTitle>
            <h2>Danger zone</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataList>
            <DataListRow
              action={
                <Suspense
                  fallback={<Skeleton aria-hidden className="h-8 w-16.5" />}
                >
                  <DeleteClub />
                </Suspense>
              }
              label="Delete club"
            >
              Removes all its data.
            </DataListRow>
          </DataList>
        </CardContent>
      </Card>
    </div>
  );
}
