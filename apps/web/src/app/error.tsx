"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const [isRetrying, startRetry] = useTransition();

  const handleRetry = () => {
    startRetry(() => {
      retry();
    });
  };

  return (
    <main className="flex min-h-svh flex-col">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            <h1>Something went wrong</h1>
          </EmptyTitle>
          <EmptyDescription>
            Pinbound couldn’t load this page. Try again in a moment.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            aria-busy={isRetrying}
            disabled={isRetrying}
            onClick={handleRetry}
          >
            Try again
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  );
}
