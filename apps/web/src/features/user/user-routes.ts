import { z } from "zod";

export const SIGN_IN_PATH = "/auth/sign-in";
export const SIGN_UP_PATH = "/auth/sign-up";
export const VERIFY_EMAIL_PATH = "/auth/verify-email";
export const FORGOT_PASSWORD_PATH = "/auth/forgot-password";
export const RESET_PASSWORD_PATH = "/auth/reset-password";
export const SETUP_PATH = "/setup";
export const CREATE_CLUB_PATH = "/setup/new";
export const DASHBOARD_PATH = "/dashboard";

const PLACEHOLDER_ORIGIN = "http://localhost";

/**
 * Where to send someone after they sign in, read from `?next=`. Anything other
 * than a dashboard page becomes `/dashboard`, so a crafted link can't send
 * people to another site.
 */
export const postSignInPathSchema = z
  .string()
  .refine((next) => URL.canParse(next, PLACEHOLDER_ORIGIN))
  .transform((next) => new URL(next, PLACEHOLDER_ORIGIN))
  .refine(
    ({ origin, pathname }) =>
      origin === PLACEHOLDER_ORIGIN &&
      (pathname === DASHBOARD_PATH || pathname.startsWith(`${DASHBOARD_PATH}/`))
  )
  .transform(({ pathname, search }) => `${pathname}${search}`)
  .catch(DASHBOARD_PATH);

/** Adds `?next=` to a sign-in or sign-up link, unless it's the default page. */
export const withNextPath = (path: string, next: string) =>
  next === DASHBOARD_PATH ? path : `${path}?${new URLSearchParams({ next })}`;
