"use server";

import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { GENERIC_ERROR, signInSchema, signUpSchema } from "./user-schemas";
import type { SignInValues, SignUpValues } from "./user-schemas";

/** Returns the message to show, or null once signed in. */
export const signIn = async (values: SignInValues) => {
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

  return { error: null };
};

/** Returns the message to show, or null once the account exists. */
export const signUp = async (values: SignUpValues) => {
  const parsed = signUpSchema.safeParse(values);

  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const { error } = await auth.signUp.email(parsed.data);

  if (error !== null) {
    return { error: "Couldn’t create your account. Try again or sign in." };
  }

  return { error: null };
};

export const signOut = async () => {
  const { error } = await auth.signOut();

  if (error !== null) {
    throw new Error("Could not sign out");
  }

  redirect("/");
};
