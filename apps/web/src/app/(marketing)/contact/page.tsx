import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <ComingSoonPage
      description="Ways to reach us will be listed here soon."
      title="Contact"
    />
  );
}
