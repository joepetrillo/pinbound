"use client";

import { catchError } from "next/error";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/features/user/user-routes";

const SignInFallback = () => (
  <Link
    className={buttonVariants({ variant: "secondary" })}
    href={SIGN_IN_PATH}
  >
    Sign in
  </Link>
);

/** Keeps marketing pages up when the session check fails. */
export const AccountLinksBoundary = catchError(SignInFallback);
