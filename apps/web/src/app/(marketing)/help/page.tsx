import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Help" };

export default function HelpPage() {
  return (
    <ComingSoonPage
      description="Guides for setting up and running Pinbound will live here."
      title="Help"
    />
  );
}
