import { Settings01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";

import { PlaceholderPage } from "@/components/placeholder-page";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <PlaceholderPage
      description="Phone numbers and call forwarding."
      emptyDescription="Your Pinbound number and forwarding steps will appear here."
      emptyTitle="No settings yet"
      icon={Settings01Icon}
      title="Settings"
    />
  );
}
