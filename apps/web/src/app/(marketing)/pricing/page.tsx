import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <ComingSoonPage
      description="Plans for Pinbound will be listed here soon."
      title="Pricing"
    />
  );
}
