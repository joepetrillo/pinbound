import { CallIncoming01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";

import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = { title: "Calls" };

export default function CallsPage() {
  return (
    <PlaceholderPage
      description="Every call Pinbound has answered."
      emptyDescription="Calls will appear here with a summary and the full transcript."
      emptyTitle="No calls yet"
      icon={CallIncoming01Icon}
      title="Calls"
    />
  );
}
