import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Security" };

export default function SecurityPage() {
  return (
    <ComingSoonPage
      description="How Pinbound protects your data will be explained here before launch."
      title="Security"
    />
  );
}
