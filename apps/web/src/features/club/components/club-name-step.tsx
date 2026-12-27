"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { clubNameSchema } from "@/features/club/club-schemas";
import type { ClubNameValues } from "@/features/club/club-schemas";
import { useEarlyInput } from "@/hooks/use-early-input";

import { SetupStep } from "./setup-step";

export const ClubNameStep = ({
  children,
  isCurrent,
  onContinue,
}: {
  /** The button below "Continue", which leaves setup. */
  children: ReactNode;
  isCurrent: boolean;
  onContinue: (values: ClubNameValues) => void;
}) => {
  const titleId = useId();

  const form = useForm<ClubNameValues>({
    defaultValues: { name: "" },
    resolver: zodResolver(clubNameSchema),
  });

  const formRef = useEarlyInput(form);

  return (
    <SetupStep
      description="Callers hear this name. It can be a golf course or resort too."
      isCurrent={isCurrent}
      onSubmit={(event) => {
        void form.handleSubmit(onContinue)(event);
      }}
      ref={formRef}
      title="What’s your club called?"
      titleId={titleId}
    >
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <Input
              {...field}
              aria-invalid={fieldState.invalid}
              aria-labelledby={titleId}
              autoComplete="organization"
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Field>
        <Button type="submit">Continue</Button>
        {children}
      </Field>
    </SetupStep>
  );
};
