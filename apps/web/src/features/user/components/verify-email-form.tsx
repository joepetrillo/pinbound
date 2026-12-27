"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { unstable_rethrow as rethrow } from "next/navigation";
import { useLayoutEffect, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  resendVerificationCode,
  verifyEmail,
} from "@/features/user/user-actions";
import { SIGN_IN_PATH } from "@/features/user/user-routes";
import { GENERIC_ERROR, verifyEmailSchema } from "@/features/user/user-schemas";
import type { VerifyEmailValues } from "@/features/user/user-schemas";
import { useEarlyInput } from "@/hooks/use-early-input";

import { FormActions, FormLink } from "./form-actions";
import { ResendCodeButton } from "./resend-code-button";

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const VerifyEmailForm = () => {
  const [isPending, startTransition] = useTransition();

  const form = useForm<VerifyEmailValues>({
    defaultValues: { code: "" },
    resolver: zodResolver(verifyEmailSchema),
  });

  const formRef = useEarlyInput(form);

  const { reset, setError } = form;
  const { root: rootError } = form.formState.errors;

  useLayoutEffect(
    () => () => {
      reset();
    },
    [reset]
  );

  const handleValid = (values: VerifyEmailValues) => {
    startTransition(async () => {
      try {
        const { error } = await verifyEmail(values);
        setError("root", { message: error });
      } catch (error) {
        rethrow(error);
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
      ref={formRef}
    >
      <FieldGroup>
        <Controller
          control={form.control}
          name="code"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="verify-email-code">Code</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoComplete="one-time-code"
                id="verify-email-code"
                inputMode="numeric"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <FormActions
          links={
            <FormLink>
              No email? <Link href={SIGN_IN_PATH}>Sign in</Link> if you already
              have an account.
            </FormLink>
          }
        >
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            Verify email
          </Button>
          <ResendCodeButton
            isDisabled={isPending}
            onResend={reset}
            resend={resendVerificationCode}
          />
        </FormActions>
      </FieldGroup>
    </form>
  );
};
