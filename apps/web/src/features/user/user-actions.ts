"use server";

import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { DASHBOARD_PATH, postSignInPathSchema } from "./user-routes";
import { GENERIC_ERROR, signInSchema, signUpSchema } from "./user-schemas";
import type { SignInValues, SignUpValues } from "./user-schemas";

const ALREADY_REGISTERED_STATUS = 422;

/** Signs in, then opens `next`. Returns only if it was rejected. */
export const signIn = async (values: SignInValues, next: string | null) => {
  const parsed = signInSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { error } = await auth.signIn.email(parsed.data);

  if (error !== null) {
    return {
      error:
        error.code === "invalid_credentials"
          ? "Wrong email or password."
          : GENERIC_ERROR,
    };
  }

  return redirect(postSignInPathSchema.parse(next));
};

/** Creates an account, then opens the dashboard. Returns only if rejected. */
export const signUp = async (values: SignUpValues) => {
  const parsed = signUpSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { error } = await auth.signUp.email(parsed.data);

  if (error !== null) {
    return {
      error:
        error.status === ALREADY_REGISTERED_STATUS
          ? "This email already has an account. Sign in instead."
          : GENERIC_ERROR,
    };
  }

  return redirect(DASHBOARD_PATH);
};

export const signOut = async () => {
  const { error } = await auth.signOut();

  if (error !== null) {
    throw new Error("Could not sign out");
  }

  redirect("/");
};
