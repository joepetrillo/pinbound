import { NEON_AUTH_SESSION_COOKIE_NAME } from "@neon/auth/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { FOOTER_LINK_GROUPS } from "@/features/marketing/marketing-links";
import {
  DASHBOARD_PATH,
  SIGN_IN_PATH,
  postSignInPathSchema,
  withNextPath,
} from "@/features/user/user-routes";
import { auth } from "@/lib/auth";

const renewOrRequireSession = auth.middleware({
  loginUrl: SIGN_IN_PATH,
  publicRoutes: [
    "/home",
    ...FOOTER_LINK_GROUPS.flatMap(({ links }) => links.map(({ href }) => href)),
  ],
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
 * - `/home` and the other marketing pages are open to everyone. They're matched so the session cookie gets renewed.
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

export const config = {
  matcher: [
    "/",
    "/home",
    "/features",
    "/pricing",
    "/blog",
    "/contact",
    "/how-it-works",
    "/security",
    "/help",
    "/changelog",
    "/about",
    "/privacy",
    "/terms",
    "/auth/:path*",
    "/dashboard/:path*",
  ],
};
