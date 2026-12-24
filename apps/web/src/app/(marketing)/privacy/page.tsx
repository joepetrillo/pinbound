import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <ComingSoonPage
      description="Our privacy policy will be published here before Pinbound launches."
      title="Privacy"
    />
  );
}
