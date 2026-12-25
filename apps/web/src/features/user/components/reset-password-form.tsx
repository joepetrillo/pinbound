"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { unstable_rethrow as rethrow } from "next/navigation";
import { useLayoutEffect, useTransition } from "react";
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
import { forgotPassword, resetPassword } from "@/features/user/user-actions";
import {
  GENERIC_ERROR,
  resetPasswordSchema,
} from "@/features/user/user-schemas";
import type { ResetPasswordValues } from "@/features/user/user-schemas";

import { ResendCodeButton } from "./resend-code-button";

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const ResetPasswordForm = ({ email }: { email: string }) => {
  const [isPending, startTransition] = useTransition();

  const form = useForm<ResetPasswordValues>({
    defaultValues: { code: "", password: "" },
    resolver: zodResolver(resetPasswordSchema),
  });

  const { clearErrors, reset, resetField, setError } = form;
  const { root: rootError } = form.formState.errors;

  useLayoutEffect(
    () => () => {
      reset();
    },
    [reset]
  );

  const handleResend = () => {
    clearErrors();
    resetField("code");
  };

  const handleValid = (values: ResetPasswordValues) => {
    startTransition(async () => {
      try {
        const { error } = await resetPassword(values);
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
    >
      <FieldGroup>
        <Controller
          control={form.control}
          name="code"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="reset-password-code">Code</FieldLabel>
              <FieldDescription
                className="wrap-anywhere"
                id="reset-password-address"
              >
                Sent to {email} if it has an account.
              </FieldDescription>
              <Input
                {...field}
                aria-describedby="reset-password-address"
                aria-invalid={fieldState.invalid}
                autoComplete="one-time-code"
                id="reset-password-code"
                inputMode="numeric"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="reset-password-new">New password</FieldLabel>
              <Input
                {...field}
                aria-describedby="reset-password-hint"
                aria-invalid={fieldState.invalid}
                autoComplete="new-password"
                id="reset-password-new"
                type="password"
              />
              {fieldState.invalid ? (
                <FieldError
                  errors={[fieldState.error]}
                  id="reset-password-hint"
                />
              ) : (
                <FieldDescription id="reset-password-hint">
                  At least 8 characters.
                </FieldDescription>
              )}
            </Field>
          )}
        />
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <Field>
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            Save password
          </Button>
          <ResendCodeButton
            isDisabled={isPending}
            onResend={handleResend}
            resend={async () => await forgotPassword({ email })}
          />
        </Field>
      </FieldGroup>
    </form>
  );
};
