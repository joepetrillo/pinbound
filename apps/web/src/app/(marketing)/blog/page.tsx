import type { Metadata } from "next";

import { ComingSoonPage } from "@/features/marketing/components/coming-soon-page";

export const metadata: Metadata = { title: "Blog" };

export default function BlogPage() {
  return (
    <ComingSoonPage
      description="Posts from Pinbound will appear here soon."
      title="Blog"
    />
  );
}
