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
  AuthFormSkeleton,
} from "@/features/user/components/auth-form";
import { postSignInPathSchema } from "@/features/user/user-routes";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({
  searchParams,
}: PageProps<"/auth/sign-in">) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Sign in to Pinbound</h1>
        </CardTitle>
        <CardDescription>Use your email and password.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<AuthFormSkeleton mode="sign-in" />}>
          {searchParams.then((query) => (
            <AuthForm
              mode="sign-in"
              next={postSignInPathSchema.parse(query.next)}
            />
          ))}
        </Suspense>
      </CardContent>
    </Card>
  );
}
