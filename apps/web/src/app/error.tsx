"use client";

import { startTransition } from "react";

import { MessagePage } from "@/components/message-page";

/**
 * Going home also clears the error. Next.js only does that when the address
 * changes, and signed-in people who start on `/dashboard` end up there again.
 */
export default function ErrorPage({ reset }: { reset: () => void }) {
  const clearError = () => {
    startTransition(() => {
      reset();
    });
  };

  return (
    <MessagePage
      description="Please try again later."
      onHomeClick={clearError}
      title="Something went wrong"
    />
  );
}
