"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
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
import { signUp } from "@/features/user/user-actions";
import { SIGN_IN_PATH } from "@/features/user/user-routes";
import { GENERIC_ERROR, signUpSchema } from "@/features/user/user-schemas";
import type { SignUpValues } from "@/features/user/user-schemas";
import { useEarlyInput } from "@/hooks/use-early-input";

import { FormActions, FormLink } from "./form-actions";

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const SignUpForm = () => {
  const [isPending, startTransition] = useTransition();

  const form = useForm<SignUpValues>({
    defaultValues: { email: "", name: "", password: "" },
    resolver: zodResolver(signUpSchema),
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

  const handleValid = (values: SignUpValues) => {
    startTransition(async () => {
      try {
        const { error } = await signUp(values);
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
          name="name"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="sign-up-name">Name</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoComplete="name"
                id="sign-up-name"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="sign-up-email">Email</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
                type="email"
                id="sign-up-email"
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
              <FieldLabel htmlFor="sign-up-password">Password</FieldLabel>
              <Input
                {...field}
                aria-describedby="sign-up-password-hint"
                aria-invalid={fieldState.invalid}
                autoComplete="new-password"
                type="password"
                id="sign-up-password"
              />
              {fieldState.invalid ? (
                <FieldError
                  errors={[fieldState.error]}
                  id="sign-up-password-hint"
                />
              ) : (
                <FieldDescription id="sign-up-password-hint">
                  At least 8 characters.
                </FieldDescription>
              )}
            </Field>
          )}
        />
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <FormActions
          links={
            <FormLink>
              Already have an account? <Link href={SIGN_IN_PATH}>Sign in</Link>
            </FormLink>
          }
        >
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            Create account
          </Button>
        </FormActions>
      </FieldGroup>
    </form>
  );
};
