import { NEON_AUTH_SESSION_COOKIE_NAME } from "@neon/auth/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  DASHBOARD_PATH,
  SIGN_IN_PATH,
  postSignInPathSchema,
  withNextPath,
} from "@/features/user/user-routes";
import { auth } from "@/lib/auth";

export const config = {
  matcher: [
    "/",
    "/home",
    "/features",
    "/pricing",
    "/blog",
    "/contact",
    "/how-it-works",
    "/help",
    "/changelog",
    "/about",
    "/privacy",
    "/terms",
    "/auth/:path*",
    "/setup/:path*",
    "/dashboard/:path*",
  ],
};

const renewOrRequireSession = auth.middleware({
  loginUrl: SIGN_IN_PATH,
  publicRoutes: config.matcher.filter((path) => !path.includes(":")),
});

const hasSession = async (request: NextRequest) => {
  if (!request.cookies.has(NEON_AUTH_SESSION_COOKIE_NAME)) {
    return false;
  }

  const { data } = await auth.getSession();

  return Boolean(data?.user);
};

/**
 * Decides redirects before a page renders:
 * - `/` and `/auth/*` send signed-in visitors to the dashboard. Form posts pass
 *   through, so they still reach their server action.
 * - `/dashboard/*` sends signed-out visitors to sign-in, with `?next=` set to
 *   the page they asked for.
 * - Marketing pages are open to everyone. They're in the matcher because only
 *   the proxy can renew the session cookie while a page loads.
 */
export const proxy = async (request: NextRequest) => {
  const { pathname, search, searchParams } = request.nextUrl;

  const isSignedOutPage = pathname === "/" || pathname.startsWith("/auth/");

  if (isSignedOutPage) {
    const isPageLoad = request.method === "GET";

    if (isPageLoad && (await hasSession(request))) {
      const destination = postSignInPathSchema.parse(searchParams.get("next"));

      return NextResponse.redirect(new URL(destination, request.url));
    }

    return NextResponse.next();
  }

  const response = await renewOrRequireSession(request);
  const location = response.headers.get("location");

  if (
    location !== null &&
    pathname.startsWith(DASHBOARD_PATH) &&
    new URL(location, request.url).pathname === SIGN_IN_PATH
  ) {
    const signInPath = withNextPath(SIGN_IN_PATH, `${pathname}${search}`);
    response.headers.set(
      "location",
      new URL(signInPath, request.url).toString()
    );
  }

  return response;
};
