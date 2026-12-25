import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import {
  VERIFY_EMAIL_COOKIE,
  getCodeEmail,
} from "@/features/user/user-queries";
import { SIGN_IN_PATH } from "@/features/user/user-routes";

import { VerifyEmailForm } from "./verify-email-form";

export const VerifyEmail = async () => {
  const email = await getCodeEmail(VERIFY_EMAIL_COOKIE);

  if (email === null) {
    redirect(SIGN_IN_PATH);
  }

  return <VerifyEmailForm email={email} />;
};

export const VerifyEmailSkeleton = () => (
  <div aria-hidden className="flex flex-col gap-7">
    <Skeleton className="h-22 w-full" />
    <Skeleton className="h-30 w-full" />
  </div>
);
