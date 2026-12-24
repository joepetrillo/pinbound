import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <ComingSoonPage
      description="The story behind Pinbound will be told here soon."
      title="About"
    />
  );
}
