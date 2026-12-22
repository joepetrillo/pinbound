import "server-only";
import { NEON_AUTH_SESSION_COOKIE_NAME } from "@neon/auth/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { SIGN_IN_PATH } from "./user-routes";

/**
 * The signed-in user, or null. The result is cached in the browser only.
 *
 * Checks for the cookie first, so signed-out visits never call Neon Auth.
 * Throws if Neon Auth is down, because treating that as signed out would bounce
 * people between the dashboard and the sign-in page.
 */
export const getCurrentUser = async () => {
  "use cache: private";

  const cookieStore = await cookies();

  if (!cookieStore.has(NEON_AUTH_SESSION_COOKIE_NAME)) {
    return null;
  }

  const { data, error } = await auth.getSession();

  if (error !== null) {
    throw new Error("Could not check the current session with Neon Auth");
  }

  if (!data?.user) {
    return null;
  }

  const { email, id, name } = data.user;

  return { email, id, name };
};

/** Use this in every dashboard read. The proxy redirect is only a shortcut. */
export const requireUser = async () => {
  const user = await getCurrentUser();

  if (user === null) {
    redirect(SIGN_IN_PATH);
  }

  return user;
};
