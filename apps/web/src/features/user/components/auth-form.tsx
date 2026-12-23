"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { Spinner } from "@/components/ui/spinner";
import { signIn, signUp } from "@/features/user/user-actions";
import {
  DASHBOARD_PATH,
  postSignInPathSchema,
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
  /** The `AuthFormFooter`, which depends on the URL. */
  children: React.ReactNode;
  mode: keyof typeof FORMS;
}

export const AuthForm = ({ children, mode }: AuthFormProps) => {
  const form = FORMS[mode];
  const isSignUp = mode === "sign-up";

  const [state, formAction, isPending] = useActionState(
    form.action,
    INITIAL_STATE
  );

  const errorId = state.error === null ? undefined : ERROR_ID;

  return (
    <form action={formAction}>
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
          {children}
        </Field>
      </FieldGroup>
    </form>
  );
};

type AuthFormFooterProps = Pick<AuthFormProps, "mode">;

interface NextPathFieldsProps extends AuthFormFooterProps {
  next: string;
}

const NextPathFields = ({ mode, next }: NextPathFieldsProps) => {
  const { otherLabel, otherPath, otherPrompt } = FORMS[mode];

  return (
    <>
      <input name="next" type="hidden" value={next} />
      <FieldDescription className="text-center">
        {otherPrompt}{" "}
        <Link href={withNextPath(otherPath, next)}>{otherLabel}</Link>
      </FieldDescription>
    </>
  );
};

export const AuthFormFooter = ({ mode }: AuthFormFooterProps) => {
  const searchParams = useSearchParams();

  return (
    <NextPathFields
      mode={mode}
      next={postSignInPathSchema.parse(searchParams.get("next"))}
    />
  );
};

/** Looks the same as `AuthFormFooter`, so the form never shows a skeleton. */
export const AuthFormFooterFallback = ({ mode }: AuthFormFooterProps) => (
  <NextPathFields mode={mode} next={DASHBOARD_PATH} />
);
