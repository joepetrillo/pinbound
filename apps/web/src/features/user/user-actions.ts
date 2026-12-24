"use server";

import { env } from "node:process";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { PENDING_EMAIL_COOKIE, getPendingEmail } from "./user-queries";
import {
  GENERIC_ERROR,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from "./user-schemas";
import type {
  SignInValues,
  SignUpValues,
  VerifyEmailValues,
} from "./user-schemas";

const PENDING_EMAIL_MAX_AGE_SECONDS = 60 * 60;
const FIRST_SERVER_ERROR_STATUS = 500;

const rememberPendingEmail = async (email: string) => {
  const cookieStore = await cookies();

  cookieStore.set(PENDING_EMAIL_COOKIE, email, {
    httpOnly: true,
    maxAge: PENDING_EMAIL_MAX_AGE_SECONDS,
    path: "/auth",
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
  });
};

/**
 * Returns the message to show, or null if the password was right. An unverified
 * account isn't signed in yet. Neon Auth emails it a new code instead.
 */
export const signIn = async (values: SignInValues) => {
  const parsed = signInSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR, needsCode: false };
  }

  const { error } = await auth.signIn.email(parsed.data);

  if (error?.code === "email_not_confirmed") {
    await rememberPendingEmail(parsed.data.email);

    return { error: null, needsCode: true };
  }

  if (error !== null) {
    return {
      needsCode: false,
      error:
        error.code === "invalid_credentials"
          ? "Wrong email or password."
          : GENERIC_ERROR,
    };
  }

  return { error: null, needsCode: false };
};

/**
 * Returns the message to show, or null once the account exists.
 *
 * With email verification on, a taken email also looks like a success, so the
 * form never reveals who has an account. Only new accounts get a code.
 */
export const signUp = async (values: SignUpValues) => {
  const parsed = signUpSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR, needsCode: false };
  }

  const { data, error } = await auth.signUp.email(parsed.data);

  if (error !== null) {
    return {
      error: "Couldn’t create your account. Try again or sign in.",
      needsCode: false,
    };
  }

  const needsCode = data.token === null;

  if (needsCode) {
    await rememberPendingEmail(parsed.data.email);
  }

  return { error: null, needsCode };
};

/** Returns the message to show, or null once verified and signed in. */
export const verifyEmail = async (values: VerifyEmailValues) => {
  const parsed = verifyEmailSchema.safeParse(values);
  const email = await getPendingEmail();

  if (!parsed.success || email === null) {
    return { error: GENERIC_ERROR };
  }

  const { error } = await auth.emailOtp.verifyEmail({
    email,
    otp: parsed.data.code,
  });

  if (error === null) {
    return { error: null };
  }

  return {
    error:
      error.status >= FIRST_SERVER_ERROR_STATUS
        ? GENERIC_ERROR
        : "That code is wrong or has expired. Try again or get a new one.",
  };
};

/** Returns the message to show, or null once a new code is on its way. */
export const resendCode = async () => {
  const email = await getPendingEmail();

  if (email === null) {
    return { error: GENERIC_ERROR };
  }

  const { error } = await auth.emailOtp.sendVerificationOtp({
    email,
    type: "email-verification",
  });

  return {
    error: error === null ? null : "Couldn’t send a new code. Try again soon.",
  };
};

export const signOut = async () => {
  const { error } = await auth.signOut();

  if (error !== null) {
    throw new Error("Could not sign out");
  }

  redirect("/");
};
