import { z } from "zod";

const DIGITS_REGEX = /^\d+$/u;
const WHITESPACE_REGEX = /\s/gu;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;
const MAX_NAME_LENGTH = 80;

const CODE_LENGTH = 6;

export const GENERIC_ERROR = "Something went wrong. Try again.";

const emailSchema = z.email("Enter a valid email address.");

const codeSchema = z
  .string()
  .transform((code) => code.replaceAll(WHITESPACE_REGEX, ""))
  .pipe(
    z
      .string()
      .length(CODE_LENGTH, "Enter the 6-digit code.")
      .regex(DIGITS_REGEX, "Enter the 6-digit code.")
  );

const newPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(MAX_PASSWORD_LENGTH, `Use at most ${MAX_PASSWORD_LENGTH} characters.`);

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  email: emailSchema,
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(MAX_NAME_LENGTH, `Use at most ${MAX_NAME_LENGTH} characters.`),
  password: newPasswordSchema,
});

/** Codes may contain spaces, because some mail apps copy "123 456". */
export const verifyEmailSchema = z.object({ code: codeSchema });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  code: codeSchema,
  password: newPasswordSchema,
});

export type SignInValues = z.infer<typeof signInSchema>;

export type SignUpValues = z.infer<typeof signUpSchema>;

export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>;

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
