import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { RESET_EMAIL_COOKIE, getCodeEmail } from "@/features/user/user-queries";
import { FORGOT_PASSWORD_PATH } from "@/features/user/user-routes";

import { ResetPasswordForm } from "./reset-password-form";

export const ResetPassword = async () => {
  const email = await getCodeEmail(RESET_EMAIL_COOKIE);

  if (email === null) {
    redirect(FORGOT_PASSWORD_PATH);
  }

  return <ResetPasswordForm email={email} />;
};

export const ResetPasswordSkeleton = () => (
  <div aria-hidden className="flex flex-col gap-7">
    <Skeleton className="h-22 w-full" />
    <Skeleton className="h-22 w-full" />
    <Skeleton className="h-21 w-full" />
  </div>
);
