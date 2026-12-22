import { DashboardSquare01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";

import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <PlaceholderPage
      description="Today’s conditions and recent activity."
      emptyDescription="Today’s course conditions, recent calls and open callbacks will appear here."
      emptyTitle="Nothing to show yet"
      icon={DashboardSquare01Icon}
      title="Overview"
    />
  );
}
