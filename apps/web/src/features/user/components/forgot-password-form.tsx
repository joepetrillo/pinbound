"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { forgotPassword } from "@/features/user/user-actions";
import { RESET_PASSWORD_PATH, SIGN_IN_PATH } from "@/features/user/user-routes";
import {
  GENERIC_ERROR,
  forgotPasswordSchema,
} from "@/features/user/user-schemas";
import type { ForgotPasswordValues } from "@/features/user/user-schemas";
import { useEarlyInput } from "@/hooks/use-early-input";

import { FormActions, FormLink } from "./form-actions";

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const ForgotPasswordForm = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<ForgotPasswordValues>({
    defaultValues: { email: "" },
    resolver: zodResolver(forgotPasswordSchema),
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

  const handleValid = (values: ForgotPasswordValues) => {
    startTransition(async () => {
      try {
        const { error } = await forgotPassword(values);

        if (error !== null) {
          setError("root", { message: error });

          return;
        }

        startTransition(() => {
          router.push(RESET_PASSWORD_PATH);
        });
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
      ref={formRef}
    >
      <FieldGroup>
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="forgot-password-email">Email</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoCapitalize="none"
                autoComplete="username"
                id="forgot-password-email"
                spellCheck={false}
                type="email"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <FormActions
          links={
            <FormLink>
              Remembered it? <Link href={SIGN_IN_PATH}>Sign in</Link>
            </FormLink>
          }
        >
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            Send code
          </Button>
        </FormActions>
      </FieldGroup>
    </form>
  );
};
