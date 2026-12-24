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
  VerifyEmail,
  VerifyEmailSkeleton,
} from "@/features/user/components/verify-email";

export const metadata: Metadata = { title: "Check your email" };

export default function VerifyEmailPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Check your email</h1>
        </CardTitle>
        <CardDescription>
          Enter the 6-digit code we sent you. It expires in 5 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<VerifyEmailSkeleton />}>
          <VerifyEmail />
        </Suspense>
      </CardContent>
    </Card>
  );
}
