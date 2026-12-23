import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <ComingSoonPage
      description="Our terms of service will be published here before Pinbound launches."
      title="Terms"
    />
  );
}
