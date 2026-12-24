import { z } from "zod";

const DIGITS_REGEX = /^\d+$/u;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

export const CODE_LENGTH = 6;

export const GENERIC_ERROR = "Something went wrong. Try again.";

const emailSchema = z.email("Enter a valid email address.");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1, "Enter your name."),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
    .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`),
});

export const verifyEmailSchema = z.object({
  code: z
    .string()
    .trim()
    .length(CODE_LENGTH, "Enter the 6-digit code.")
    .regex(DIGITS_REGEX, "Enter the 6-digit code."),
});

export type SignInValues = z.infer<typeof signInSchema>;

export type SignUpValues = z.infer<typeof signUpSchema>;

export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;
