"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { signOut } from "@/features/user/user-actions";

export const SignOutButton = () => {
  const [isSigningOut, startSignOut] = useTransition();

  const handleSignOut = () => {
    startSignOut(async () => {
      await signOut();
    });
  };

  return (
    <Button
      aria-busy={isSigningOut}
      disabled={isSigningOut}
      onClick={handleSignOut}
      type="button"
      variant="secondary"
    >
      {isSigningOut && <Spinner data-icon="inline-start" />}
      Sign out
    </Button>
  );
};
