"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { resendCode, verifyEmail } from "@/features/user/user-actions";
import { SETUP_PATH, SIGN_IN_PATH } from "@/features/user/user-routes";
import {
  CODE_LENGTH,
  GENERIC_ERROR,
  verifyEmailSchema,
} from "@/features/user/user-schemas";
import type { VerifyEmailValues } from "@/features/user/user-schemas";

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const VerifyEmailForm = ({ email }: { email: string }) => {
  const router = useRouter();
  const [isVerifying, startVerifying] = useTransition();
  const [isResending, startResending] = useTransition();
  const [wasResent, setWasResent] = useState(false);

  const form = useForm<VerifyEmailValues>({
    defaultValues: { code: "" },
    resolver: zodResolver(verifyEmailSchema),
  });

  const { clearErrors, reset, setError } = form;
  const { root: rootError } = form.formState.errors;

  useLayoutEffect(
    () => () => {
      reset();
      setWasResent(false);
    },
    [reset]
  );

  const handleValid = (values: VerifyEmailValues) => {
    setWasResent(false);

    startVerifying(async () => {
      try {
        const { error } = await verifyEmail(values);

        if (error !== null) {
          setError("root", { message: error });

          return;
        }

        startVerifying(() => {
          router.push(SETUP_PATH);
        });
      } catch {
        setError("root", { message: GENERIC_ERROR });
      }
    });
  };

  const handleResend = () => {
    setWasResent(false);
    clearErrors();

    startResending(async () => {
      try {
        const { error } = await resendCode();

        if (error !== null) {
          setError("root", { message: error });

          return;
        }

        reset();
        setWasResent(true);
      } catch {
        setError("root", { message: GENERIC_ERROR });
      }
    });
  };

  return (
    <form
      method="post"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit(handleValid)(event);
      }}
    >
      <FieldGroup>
        <Controller
          control={form.control}
          name="code"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="verify-email-code">Code</FieldLabel>
              <FieldDescription
                className="wrap-anywhere"
                id="verify-email-address"
              >
                Sent to {email}
              </FieldDescription>
              <Input
                {...field}
                aria-describedby="verify-email-address"
                aria-invalid={fieldState.invalid}
                autoComplete="one-time-code"
                id="verify-email-code"
                inputMode="numeric"
                maxLength={CODE_LENGTH}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <Field>
          <Button aria-busy={isVerifying} disabled={isVerifying} type="submit">
            {isVerifying && <Spinner data-icon="inline-start" />}
            Verify email
          </Button>
          <Button
            aria-busy={isResending}
            disabled={isResending || isVerifying}
            onClick={handleResend}
            type="button"
            variant="secondary"
          >
            {isResending && <Spinner data-icon="inline-start" />}
            Send a new code
          </Button>
          <FieldDescription aria-live="polite" className="text-center">
            {wasResent ? "New code sent. Older codes no longer work." : null}
          </FieldDescription>
          <FieldDescription className="text-center">
            No email? <Link href={SIGN_IN_PATH}>Sign in</Link> if you already
            have an account.
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  );
};
