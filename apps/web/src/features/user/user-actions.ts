"use server";

import { env } from "node:process";

import { countEmailCodeRequest } from "@pinbound/db/queries/email-codes";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import {
  RESET_EMAIL_COOKIE,
  VERIFY_EMAIL_COOKIE,
  getCodeEmail,
} from "./user-queries";
import type { CodeEmailCookie } from "./user-queries";
import { DASHBOARD_PATH, SETUP_PATH, SIGN_IN_PATH } from "./user-routes";
import {
  GENERIC_ERROR,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from "./user-schemas";
import type {
  ForgotPasswordValues,
  ResetPasswordValues,
  SignInValues,
  SignUpValues,
  VerifyEmailValues,
} from "./user-schemas";

const CODE_EMAIL_MAX_AGE_SECONDS = 60 * 60;
const TOO_MANY_REQUESTS_STATUS = 429;
const FIRST_SERVER_ERROR_STATUS = 500;

const TOO_MANY_TRIES_ERROR = "Too many tries. Wait a minute, then try again.";

const TOO_MANY_CODES_ERROR =
  "You’ve asked for too many codes. Try again in an hour.";

const SEND_CODE_ERROR = "Couldn’t send a new code. Try again soon.";

const rememberCodeEmail = async (cookie: CodeEmailCookie, email: string) => {
  const cookieStore = await cookies();

  cookieStore.set(cookie, email, {
    httpOnly: true,
    maxAge: CODE_EMAIL_MAX_AGE_SECONDS,
    path: "/auth",
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
  });
};

const forgetCodeEmail = async (cookie: CodeEmailCookie) => {
  const cookieStore = await cookies();

  cookieStore.delete({ name: cookie, path: "/auth" });
};

const isCodeAllowed = async (
  email: string,
  purpose: "reset_password" | "verify_email"
) => {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for") ?? "unknown";
  const [ipAddress = forwardedFor] = forwardedFor.split(",");

  return await countEmailCodeRequest({ email, ipAddress, purpose });
};

const sendVerificationCode = async (email: string) => {
  if (!(await isCodeAllowed(email, "verify_email"))) {
    return { error: TOO_MANY_CODES_ERROR };
  }

  const { error } = await auth.emailOtp.sendVerificationOtp({
    email,
    type: "email-verification",
  });

  return { error: error === null ? null : SEND_CODE_ERROR };
};

const getCodeError = (status: number) => {
  if (status === TOO_MANY_REQUESTS_STATUS) {
    return TOO_MANY_TRIES_ERROR;
  }

  return status >= FIRST_SERVER_ERROR_STATUS
    ? GENERIC_ERROR
    : "That code is wrong or has expired. Try again or get a new one.";
};

const getSignInError = ({
  code,
  status,
}: {
  code?: string;
  status: number;
}) => {
  if (status === TOO_MANY_REQUESTS_STATUS) {
    return TOO_MANY_TRIES_ERROR;
  }

  return code === "invalid_credentials"
    ? "Wrong email or password."
    : GENERIC_ERROR;
};

/**
 * Returns the message to show, or null if the password was right. An unverified
 * account isn't signed in yet. It gets a new code instead, counted before it's
 * sent. Neon Auth's own email on sign-in must stay off, or it skips the limit.
 */
export const signIn = async (values: SignInValues) => {
  const parsed = signInSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR, needsCode: false };
  }

  const { email } = parsed.data;

  const { error } = await auth.signIn.email(parsed.data);

  if (error?.code === "email_not_confirmed") {
    const { error: sendError } = await sendVerificationCode(email);

    if (sendError !== null) {
      return { error: sendError, needsCode: false };
    }

    await rememberCodeEmail(VERIFY_EMAIL_COOKIE, email);

    return { error: null, needsCode: true };
  }

  if (error !== null) {
    return { error: getSignInError(error), needsCode: false };
  }

  await forgetCodeEmail(VERIFY_EMAIL_COOKIE);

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

  const { email } = parsed.data;

  if (!(await isCodeAllowed(email, "verify_email"))) {
    return { error: TOO_MANY_CODES_ERROR, needsCode: false };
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
    await rememberCodeEmail(VERIFY_EMAIL_COOKIE, email);
  }

  return { error: null, needsCode };
};

/** Signs the account in and opens club setup, or returns the message to show. */
export const verifyEmail = async (values: VerifyEmailValues) => {
  const parsed = verifyEmailSchema.safeParse(values);
  const email = await getCodeEmail(VERIFY_EMAIL_COOKIE);

  if (!parsed.success || email === null) {
    return { error: GENERIC_ERROR };
  }

  const { error } = await auth.emailOtp.verifyEmail({
    email,
    otp: parsed.data.code,
  });

  if (error !== null) {
    return { error: getCodeError(error.status) };
  }

  await forgetCodeEmail(VERIFY_EMAIL_COOKIE);

  return redirect(SETUP_PATH);
};

/** Returns the message to show, or null once a new code is on its way. */
export const resendVerificationCode = async () => {
  const email = await getCodeEmail(VERIFY_EMAIL_COOKIE);

  return email === null
    ? { error: GENERIC_ERROR }
    : await sendVerificationCode(email);
};

/**
 * Returns the message to show, or null once a code was asked for. An email
 * without an account gets the same answer, so this never reveals who has one.
 */
export const forgotPassword = async (values: ForgotPasswordValues) => {
  const parsed = forgotPasswordSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { email } = parsed.data;

  if (!(await isCodeAllowed(email, "reset_password"))) {
    return { error: TOO_MANY_CODES_ERROR };
  }

  const { error } = await auth.emailOtp.sendVerificationOtp({
    email,
    type: "forget-password",
  });

  if (error !== null) {
    return { error: SEND_CODE_ERROR };
  }

  await rememberCodeEmail(RESET_EMAIL_COOKIE, email);

  return { error: null };
};

/** Saves the new password and signs in, or returns the message to show. */
export const resetPassword = async (values: ResetPasswordValues) => {
  const parsed = resetPasswordSchema.safeParse(values);
  const email = await getCodeEmail(RESET_EMAIL_COOKIE);

  if (!parsed.success || email === null) {
    return { error: GENERIC_ERROR };
  }

  const { code, password } = parsed.data;

  const { error } = await auth.emailOtp.resetPassword({
    email,
    password,
    otp: code,
  });

  if (error !== null) {
    return { error: getCodeError(error.status) };
  }

  await forgetCodeEmail(RESET_EMAIL_COOKIE);

  const { error: signInError } = await auth.signIn.email({ email, password });

  return redirect(signInError === null ? DASHBOARD_PATH : SIGN_IN_PATH);
};

export const signOut = async () => {
  const { error } = await auth.signOut();

  if (error !== null) {
    throw new Error("Could not sign out");
  }

  redirect("/");
};
