import { InboxIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";

import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = { title: "Callbacks" };

export default function CallbacksPage() {
  return (
    <PlaceholderPage
      description="Golfers waiting to hear back from the shop."
      emptyDescription="Messages from callers will appear here until someone follows up."
      emptyTitle="No callbacks yet"
      icon={InboxIcon}
      title="Callbacks"
    />
  );
}
