import { GolfHoleIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";

import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = { title: "Course" };

export default function CoursePage() {
  return (
    <PlaceholderPage
      description="What Pinbound tells callers about your course."
      emptyDescription="Hours, rates, policies and common questions will be edited here."
      emptyTitle="No course details yet"
      icon={GolfHoleIcon}
      title="Course"
    />
  );
}
