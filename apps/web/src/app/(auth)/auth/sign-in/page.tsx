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
  AuthForm,
  AuthFormFooter,
  AuthFormFooterFallback,
} from "@/features/user/components/auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Sign in to Pinbound</h1>
        </CardTitle>
        <CardDescription>Use your email and password.</CardDescription>
      </CardHeader>
      <CardContent>
        <AuthForm mode="sign-in">
          <Suspense fallback={<AuthFormFooterFallback mode="sign-in" />}>
            <AuthFormFooter mode="sign-in" />
          </Suspense>
        </AuthForm>
      </CardContent>
    </Card>
  );
}
