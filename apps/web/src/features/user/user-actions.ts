"use server";

import { env } from "node:process";

import { findAccount } from "@pinbound/db/queries/accounts";
import { hasClub } from "@pinbound/db/queries/clubs";
import {
  countEmailCodeRequest,
  uncountEmailCodeRequest,
} from "@pinbound/db/queries/email-codes";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { isCertainlyUnsent } from "./code-sends";
import {
  RESET_EMAIL_COOKIE,
  VERIFY_EMAIL_COOKIE,
  getCodeEmail,
} from "./user-queries";
import type { CodeEmailCookie } from "./user-queries";
import {
  DASHBOARD_PATH,
  RESET_PASSWORD_PATH,
  SETUP_PATH,
  SIGN_IN_PATH,
  VERIFY_EMAIL_PATH,
} from "./user-routes";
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

const WRONG_PASSWORD_ERROR = "Wrong email or password.";

const ACCOUNT_EXISTS_ERROR =
  "That email already has an account. Sign in or reset your password.";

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

const getCodeRequest = async (
  email: string,
  purpose: "reset_password" | "verify_email"
) => {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for") ?? "unknown";
  const [ipAddress = forwardedFor] = forwardedFor.split(",");

  return { email, ipAddress, purpose };
};

const sendVerificationCode = async (email: string) => {
  const request = await getCodeRequest(email, "verify_email");

  if (!(await countEmailCodeRequest(request))) {
    return { error: TOO_MANY_CODES_ERROR };
  }

  const { error } = await auth.emailOtp.sendVerificationOtp({
    email,
    type: "email-verification",
  });

  if (error !== null && isCertainlyUnsent(error)) {
    await uncountEmailCodeRequest(request);
  }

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

  return code === "invalid_credentials" ? WRONG_PASSWORD_ERROR : GENERIC_ERROR;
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
 * Returns the message to show, or null once a code was asked for. An email
 * without an account gets the same answer.
 */
export const forgotPassword = async (values: ForgotPasswordValues) => {
  const parsed = forgotPasswordSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { email } = parsed.data;

  const request = await getCodeRequest(email, "reset_password");

  if (!(await countEmailCodeRequest(request))) {
    return { error: TOO_MANY_CODES_ERROR };
  }

  const { error } = await auth.emailOtp.sendVerificationOtp({
    email,
    type: "forget-password",
  });

  if (error !== null) {
    if (isCertainlyUnsent(error)) {
      await uncountEmailCodeRequest(request);
    }

    return { error: SEND_CODE_ERROR };
  }

  await rememberCodeEmail(RESET_EMAIL_COOKIE, email);

  return { error: null };
};

const getHomePath = async (userId: string) =>
  (await hasClub(userId)) ? DASHBOARD_PATH : SETUP_PATH;

const continueWithAccount = async ({ email, password }: SignInValues) => {
  const { error, needsCode } = await signIn({ email, password });

  if (needsCode) {
    return redirect(VERIFY_EMAIL_PATH);
  }

  if (error !== null && error !== WRONG_PASSWORD_ERROR) {
    return { error };
  }

  const account = await findAccount(email);

  if (account === null) {
    return { error: "Couldn’t create your account. Try again soon." };
  }

  if (error === null) {
    return redirect(await getHomePath(account.id));
  }

  if (account.isVerified) {
    return { error: ACCOUNT_EXISTS_ERROR };
  }

  const { error: resetError } = await forgotPassword({ email });

  return resetError === null
    ? redirect(RESET_PASSWORD_PATH)
    : { error: resetError };
};

/**
 * Opens the next page, or returns the message to show.
 *
 * With email verification on, Neon Auth reports success for a taken email too,
 * with a made-up user. Comparing IDs shows whether this sign-up made the account.
 *
 * For a taken email, the right password signs in as usual. An unverified account
 * could have been made by someone else, and verifying its email would leave their
 * password working. So its owner chooses a new password with the emailed code.
 */
export const signUp = async (values: SignUpValues) => {
  const parsed = signUpSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { email } = parsed.data;

  const request = await getCodeRequest(email, "verify_email");

  if (!(await countEmailCodeRequest(request))) {
    return { error: TOO_MANY_CODES_ERROR };
  }

  const { data, error } = await auth.signUp.email(parsed.data);

  if (error !== null && isCertainlyUnsent(error)) {
    await uncountEmailCodeRequest(request);
  }

  const account = data === null ? null : await findAccount(email);

  if (data === null || account?.id !== data.user.id) {
    return await continueWithAccount(parsed.data);
  }

  if (data.token !== null) {
    return redirect(SETUP_PATH);
  }

  await rememberCodeEmail(VERIFY_EMAIL_COOKIE, email);

  return redirect(VERIFY_EMAIL_PATH);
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

  const { data } = await auth.signIn.email({ email, password });

  return redirect(
    data === null ? SIGN_IN_PATH : await getHomePath(data.user.id)
  );
};

export const signOut = async () => {
  const { error } = await auth.signOut();

  if (error !== null) {
    throw new Error("Could not sign out");
  }

  redirect("/");
};
