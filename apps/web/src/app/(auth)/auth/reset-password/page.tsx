import type { Metadata } from "next";
import { Suspense } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ResetPassword,
  ResetPasswordSkeleton,
} from "@/features/user/components/reset-password";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Choose a new password</h1>
        </CardTitle>
        <CardDescription>
          Enter the 6-digit code from your email. It expires in 5 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<ResetPasswordSkeleton />}>
          <ResetPassword />
        </Suspense>
      </CardContent>
    </Card>
  );
}
