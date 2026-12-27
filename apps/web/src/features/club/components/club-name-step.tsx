"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { clubNameSchema } from "@/features/club/club-schemas";
import type { ClubNameValues } from "@/features/club/club-schemas";
import { signOut } from "@/features/user/user-actions";
import { useEarlyInput } from "@/hooks/use-early-input";

import { SetupStep } from "./setup-step";

export const ClubNameStep = ({
  isCurrent,
  onContinue,
}: {
  isCurrent: boolean;
  onContinue: (values: ClubNameValues) => void;
}) => {
  const [isSigningOut, startSignOut] = useTransition();

  const form = useForm<ClubNameValues>({
    defaultValues: { name: "" },
    resolver: zodResolver(clubNameSchema),
  });

  const formRef = useEarlyInput(form);

  const handleSignOut = () => {
    startSignOut(async () => {
      await signOut();
    });
  };

  return (
    <SetupStep
      description="Callers hear it when Pinbound answers."
      isCurrent={isCurrent}
      onSubmit={(event) => {
        void form.handleSubmit(onContinue)(event);
      }}
      ref={formRef}
      title="What’s your golf club called?"
      titleId="club-name-title"
    >
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <Input
              {...field}
              aria-invalid={fieldState.invalid}
              aria-labelledby="club-name-title"
              autoComplete="organization"
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Field>
        <Button type="submit">Continue</Button>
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
      </Field>
    </SetupStep>
  );
};
