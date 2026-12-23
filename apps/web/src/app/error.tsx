"use client";

import { MessagePage } from "@/components/message-page";

export default function ErrorPage() {
  return (
    <MessagePage
      description="Please try again later."
      title="Something went wrong"
    />
  );
}
