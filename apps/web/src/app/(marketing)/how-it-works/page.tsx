import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return (
    <ComingSoonPage
      description="A walk through a call, from first ring to follow-up, will be shown here soon."
      title="How it works"
    />
  );
}
