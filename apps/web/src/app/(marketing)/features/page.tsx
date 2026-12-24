import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Features" };

export default function FeaturesPage() {
  return (
    <ComingSoonPage
      description="What Pinbound does for your pro shop. More on this page soon."
      title="Features"
    />
  );
}
