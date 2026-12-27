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
import { signIn } from "@/features/user/user-actions";
import {
  FORGOT_PASSWORD_PATH,
  SIGN_UP_PATH,
  VERIFY_EMAIL_PATH,
  postSignInPathSchema,
} from "@/features/user/user-routes";
import { GENERIC_ERROR, signInSchema } from "@/features/user/user-schemas";
import type { SignInValues } from "@/features/user/user-schemas";
import { useEarlyInput } from "@/hooks/use-early-input";

import { FormActions, FormLink } from "./form-actions";

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const SignInForm = () => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<SignInValues>({
    defaultValues: { email: "", password: "" },
    resolver: zodResolver(signInSchema),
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

  const handleValid = (values: SignInValues) => {
    const next = new URLSearchParams(window.location.search).get("next");

    startTransition(async () => {
      try {
        const { error, needsCode } = await signIn(values);

        if (error !== null) {
          setError("root", { message: error });

          return;
        }

        startTransition(() => {
          router.push(
            needsCode ? VERIFY_EMAIL_PATH : postSignInPathSchema.parse(next)
          );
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
              <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
                type="email"
                id="sign-in-email"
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
              <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoComplete="current-password"
                type="password"
                id="sign-in-password"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <FormActions
          links={
            <>
              <FormLink>
                <Link href={FORGOT_PASSWORD_PATH}>Forgot your password?</Link>
              </FormLink>
              <FormLink>
                Don’t have an account? <Link href={SIGN_UP_PATH}>Sign up</Link>
              </FormLink>
            </>
          }
        >
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            Sign in
          </Button>
        </FormActions>
      </FieldGroup>
    </form>
  );
};
