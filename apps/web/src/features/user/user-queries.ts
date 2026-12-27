import "server-only";
import {
  NEON_AUTH_SESSION_COOKIE_NAME,
  NEON_AUTH_SESSION_DATA_COOKIE_NAME,
} from "@neon/auth/server";
import { cacheLife } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { SIGN_IN_PATH } from "./user-routes";

/** Remember which address a code page is for. Neither proves who someone is. */
export const VERIFY_EMAIL_COOKIE = "pinbound_pending_email";
export const RESET_EMAIL_COOKIE = "pinbound_reset_email";

const USER_STALE_SECONDS = 60 * 5;

export type CodeEmailCookie =
  | typeof RESET_EMAIL_COOKIE
  | typeof VERIFY_EMAIL_COOKIE;

/** The email waiting for a code, or null if there isn't one. */
export const getCodeEmail = async (cookie: CodeEmailCookie) => {
  const cookieStore = await cookies();

  return cookieStore.get(cookie)?.value ?? null;
};

const readUser = async (query: { disableCookieCache?: "true" }) => {
  const cookieStore = await cookies();

  if (!cookieStore.has(NEON_AUTH_SESSION_COOKIE_NAME)) {
    return null;
  }

  const { data, error } = await auth.getSession({ query });

  if (error !== null) {
    throw new Error("Could not check the current session with Neon Auth");
  }

  if (!data?.user) {
    return null;
  }

  const { email, id, name } = data.user;

  return { email, id, name };
};

/**
 * The signed-in user, or null. Cached for a few minutes, in the browser only.
 *
 * Checks for the cookie first, so signed-out visits never call Neon Auth.
 * Throws if the check fails, so an outage is never cached as signed out.
 */
export const getCurrentUser = async () => {
  "use cache: private";
  cacheLife({ stale: USER_STALE_SECONDS });

  return await readUser({});
};

/** Use this in every dashboard read. The proxy redirect is only a shortcut. */
export const requireUser = async () => {
  const user = await getCurrentUser();

  if (user === null) {
    redirect(SIGN_IN_PATH);
  }

  return user;
};

/**
 * Use this first in risky actions. It always asks Neon Auth, because a session
 * that was ended on another device keeps its signed cookie for up to 5 minutes.
 * Throws if Neon Auth can't answer, so the action doesn't run.
 *
 * Only works in actions. It deletes the cookies of an ended session, or the
 * proxy would trust them and send people from sign-in back to the dashboard.
 */
export const requireLiveSession = async () => {
  const user = await readUser({ disableCookieCache: "true" });

  if (user === null) {
    const cookieStore = await cookies();

    for (const name of [
      NEON_AUTH_SESSION_COOKIE_NAME,
      NEON_AUTH_SESSION_DATA_COOKIE_NAME,
    ]) {
      cookieStore.delete({ name, path: "/", secure: true });
    }

    redirect(SIGN_IN_PATH);
  }

  return user;
};
