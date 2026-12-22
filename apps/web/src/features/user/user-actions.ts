"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";

import { postSignInPathSchema } from "./user-routes";

/** What a rejected form gets back, so people don't have to retype it. */
export interface AuthFormState {
  email: string;
  error: string | null;
  name: string;
}

const MIN_PASSWORD_LENGTH = 8;

const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

const signUpSchema = z.object({
  email: z.email("Enter a valid email address."),
  name: z.string().trim().min(1, "Enter your name."),
  password: z
    .string()
    .min(
      MIN_PASSWORD_LENGTH,
      `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`
    ),
});

const textSchema = z.string().catch("");

const reject = (formData: FormData, error: string | undefined) => {
  const state: AuthFormState = {
    email: textSchema.parse(formData.get("email")),
    error: error ?? "Something went wrong. Try again.",
    name: textSchema.parse(formData.get("name")),
  };

  return state;
};

export const signIn = async (
  _previousState: AuthFormState,
  formData: FormData
) => {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return reject(formData, parsed.error.issues.at(0)?.message);
  }

  const { error } = await auth.signIn.email(parsed.data);

  if (error !== null) {
    return reject(
      formData,
      error.code === "invalid_credentials"
        ? "That email and password don’t match. Try again."
        : error.message
    );
  }

  return redirect(postSignInPathSchema.parse(formData.get("next")));
};

export const signUp = async (
  _previousState: AuthFormState,
  formData: FormData
) => {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return reject(formData, parsed.error.issues.at(0)?.message);
  }

  const { error } = await auth.signUp.email(parsed.data);

  if (error !== null) {
    return reject(formData, error.message);
  }

  return redirect(postSignInPathSchema.parse(formData.get("next")));
};

export const signOut = async () => {
  const { error } = await auth.signOut();

  if (error !== null) {
    throw new Error("Could not sign out");
  }

  redirect("/");
};
