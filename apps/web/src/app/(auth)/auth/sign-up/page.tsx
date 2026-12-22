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

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage({
  searchParams,
}: PageProps<"/auth/sign-up">) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Create your account</h1>
        </CardTitle>
        <CardDescription>Set up Pinbound for your pro shop.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<AuthFormSkeleton mode="sign-up" />}>
          {searchParams.then((query) => (
            <AuthForm
              mode="sign-up"
              next={postSignInPathSchema.parse(query.next)}
            />
          ))}
        </Suspense>
      </CardContent>
    </Card>
  );
}
