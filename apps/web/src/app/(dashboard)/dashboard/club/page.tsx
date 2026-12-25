import type { Metadata } from "next";
import { Suspense } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CourseList,
  CourseListSkeleton,
} from "@/features/club/components/course-list";

export const metadata: Metadata = { title: "Club" };

export default function ClubPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Club</h1>
        <p className="text-sm text-muted-foreground">
          What Pinbound tells callers about your club.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Courses</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<CourseListSkeleton />}>
            <CourseList />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
