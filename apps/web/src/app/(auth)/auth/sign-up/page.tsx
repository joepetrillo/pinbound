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

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Create your account</h1>
        </CardTitle>
        <CardDescription>Set up Pinbound for your pro shop.</CardDescription>
      </CardHeader>
      <CardContent>
        <AuthForm mode="sign-up">
          <Suspense fallback={<AuthFormFooterFallback mode="sign-up" />}>
            <AuthFormFooter mode="sign-up" />
          </Suspense>
        </AuthForm>
      </CardContent>
    </Card>
  );
}
