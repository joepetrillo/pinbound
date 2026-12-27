import { env } from "node:process";

import {
  NEON_AUTH_SESSION_COOKIE_NAME,
  serializeSetCookie,
} from "@neon/auth/server";
import { hasClub } from "@pinbound/db/queries/clubs";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { CLUB_OWNER_COOKIE } from "@/features/club/club-cookies";
import {
  DASHBOARD_PATH,
  SETUP_PATH,
  SIGN_IN_PATH,
  postSignInPathSchema,
  withNextPath,
} from "@/features/user/user-routes";
import { auth } from "@/lib/auth";
import { addCookies } from "@/lib/response-cookies";
import { isServerAction } from "@/lib/server-actions";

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

const requireClubSetup = async (
  request: NextRequest,
  response: NextResponse
) => {
  const { data } = await auth.getSession();
  const userId = data?.user.id;

  if (
    userId === undefined ||
    request.cookies.get(CLUB_OWNER_COOKIE)?.value === userId
  ) {
    return response;
  }

  try {
    if (!(await hasClub(userId))) {
      const redirect = NextResponse.redirect(new URL(SETUP_PATH, request.url));
      addCookies(redirect, response.headers.getSetCookie());

      return redirect;
    }
  } catch (error) {
    console.error("Could not check for a club", error);

    return response;
  }

  addCookies(response, [
    serializeSetCookie({
      httpOnly: true,
      name: CLUB_OWNER_COOKIE,
      path: DASHBOARD_PATH,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      value: userId,
    }),
  ]);

  return response;
};

/**
 * Decides redirects before a page renders:
 * - `/` and `/auth/*` send signed-in visitors to the dashboard. Form posts pass
 *   through, so they still reach their server action.
 * - `/dashboard/*` sends signed-out visitors to sign-in, with `?next=` set to
 *   the page they asked for. Server actions pass through, because a page can't
 *   follow a redirect sent in their place. Each one that needs an account calls
 *   `requireUser` or `findOwnClub` first, which send people to sign-in.
 * - `/dashboard/*` also sends accounts without a club to setup, before the
 *   dashboard's outline shows. A cookie remembers who has a club, so later pages
 *   skip the database. `requireClub` still checks every dashboard read.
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

  const isDashboard = pathname.startsWith(DASHBOARD_PATH);

  if (location === null) {
    return isDashboard && request.method === "GET"
      ? await requireClubSetup(request, response)
      : response;
  }

  const isSignedOut = new URL(location, request.url).pathname === SIGN_IN_PATH;

  if (isSignedOut && isServerAction(request)) {
    const actionResponse = NextResponse.next();
    addCookies(actionResponse, response.headers.getSetCookie());

    return actionResponse;
  }

  if (isDashboard && isSignedOut) {
    const signInPath = withNextPath(SIGN_IN_PATH, `${pathname}${search}`);
    response.headers.set(
      "location",
      new URL(signInPath, request.url).toString()
    );
  }

  return response;
};
