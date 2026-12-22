"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { signIn, signUp } from "@/features/user/user-actions";
import {
  SIGN_IN_PATH,
  SIGN_UP_PATH,
  withNextPath,
} from "@/features/user/user-routes";

const INITIAL_STATE = { email: "", error: null, name: "" };
const ERROR_ID = "auth-form-error";

const FORMS = {
  "sign-in": {
    action: signIn,
    otherLabel: "Sign up",
    otherPath: SIGN_UP_PATH,
    otherPrompt: "Don’t have an account?",
    passwordAutoComplete: "current-password",
    submitLabel: "Sign in",
  },
  "sign-up": {
    action: signUp,
    otherLabel: "Sign in",
    otherPath: SIGN_IN_PATH,
    otherPrompt: "Already have an account?",
    passwordAutoComplete: "new-password",
    submitLabel: "Create account",
  },
} as const;

interface AuthFormProps {
  mode: keyof typeof FORMS;
  /** The dashboard page to open afterwards. */
  next: string;
}

export const AuthForm = ({ mode, next }: AuthFormProps) => {
  const form = FORMS[mode];
  const isSignUp = mode === "sign-up";

  const [state, formAction, isPending] = useActionState(
    form.action,
    INITIAL_STATE
  );

  const errorId = state.error === null ? undefined : ERROR_ID;

  return (
    <form action={formAction}>
      <input name="next" type="hidden" value={next} />
      <FieldGroup>
        {isSignUp && (
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input
              autoComplete="name"
              defaultValue={state.name}
              id="name"
              name="name"
              required
            />
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            aria-describedby={errorId}
            autoCapitalize="none"
            autoComplete="username"
            defaultValue={state.email}
            id="email"
            name="email"
            required
            spellCheck={false}
            type="email"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            aria-describedby={isSignUp ? "password-hint" : errorId}
            autoComplete={form.passwordAutoComplete}
            id="password"
            minLength={isSignUp ? 8 : undefined}
            name="password"
            required
            type="password"
          />
          {isSignUp && (
            <FieldDescription id="password-hint">
              At least 8 characters.
            </FieldDescription>
          )}
        </Field>
        {state.error !== null && (
          <FieldError id={ERROR_ID}>{state.error}</FieldError>
        )}
        <Field>
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            {form.submitLabel}
          </Button>
          <FieldDescription className="text-center">
            {form.otherPrompt}{" "}
            <Link href={withNextPath(form.otherPath, next)}>
              {form.otherLabel}
            </Link>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  );
};

const FieldSkeleton = () => (
  <div className="flex flex-col gap-3">
    <Skeleton className="h-5 w-16" />
    <Skeleton className="h-9 w-full" />
  </div>
);

export const AuthFormSkeleton = ({ mode }: Pick<AuthFormProps, "mode">) => (
  <div aria-hidden className="flex flex-col gap-7">
    {mode === "sign-up" && <FieldSkeleton />}
    <FieldSkeleton />
    <div className="flex flex-col gap-3">
      <FieldSkeleton />
      {mode === "sign-up" && <Skeleton className="h-5 w-40" />}
    </div>
    <div className="flex flex-col items-center gap-3">
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-5 w-48" />
    </div>
  </div>
);
