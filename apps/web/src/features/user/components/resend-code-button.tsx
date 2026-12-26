"use client";

import { useLayoutEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { GENERIC_ERROR } from "@/features/user/user-schemas";

/** Clears its message when left, because Next.js keeps hidden pages. */
export const ResendCodeButton = ({
  isDisabled,
  onResend,
  resend,
}: {
  isDisabled: boolean;
  onResend: () => void;
  resend: () => Promise<{ error: string | null }>;
}) => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [wasSent, setWasSent] = useState(false);

  useLayoutEffect(
    () => () => {
      setError(null);
      setWasSent(false);
    },
    []
  );

  const handleClick = () => {
    setError(null);
    setWasSent(false);
    onResend();

    startTransition(async () => {
      try {
        const result = await resend();
        setError(result.error);
        setWasSent(result.error === null);
      } catch {
        setError(GENERIC_ERROR);
      }
    });
  };

  return (
    <>
      <Button
        aria-busy={isPending}
        disabled={isPending || isDisabled}
        onClick={handleClick}
        type="button"
        variant="secondary"
      >
        {isPending && <Spinner data-icon="inline-start" />}
        Send a new code
      </Button>
      {error !== null && <FieldError className="mt-2">{error}</FieldError>}
      <div aria-live="polite" className="not-empty:mt-2 empty:-mt-3">
        {wasSent && (
          <FieldDescription className="text-center">
            New code sent. Older codes no longer work.
          </FieldDescription>
        )}
      </div>
    </>
  );
};
