import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Changelog" };

export default function ChangelogPage() {
  return (
    <ComingSoonPage
      description="New features and fixes will be posted here."
      title="Changelog"
    />
  );
}
