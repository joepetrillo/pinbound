import type { Metadata } from "next";

import { MessagePage } from "@/components/message-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <MessagePage
      description="This page doesn’t exist or has moved."
      title="Page not found"
    />
  );
}
