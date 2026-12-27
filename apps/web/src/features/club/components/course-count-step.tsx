"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { courseCountSchema } from "@/features/club/club-schemas";
import type { CourseCount } from "@/features/club/club-schemas";

import { SetupStep } from "./setup-step";

const OPTIONS: { label: string; value: CourseCount }[] = [
  { label: "One course", value: "one" },
  { label: "More than one", value: "several" },
];

export const CourseCountStep = ({
  clubName,
  error,
  isCurrent,
  isPending,
  onBack,
  onContinue,
}: {
  clubName: string;
  error: string | null;
  isCurrent: boolean;
  isPending: boolean;
  onBack: () => void;
  onContinue: (courseCount: CourseCount) => void;
}) => {
  const titleId = useId();
  const optionId = useId();

  const form = useForm<
    z.input<typeof courseCountSchema>,
    unknown,
    z.output<typeof courseCountSchema>
  >({
    defaultValues: { courseCount: null },
    resolver: zodResolver(courseCountSchema),
  });

  const courseCount = useWatch({ control: form.control, name: "courseCount" });

  return (
    <SetupStep
      isCurrent={isCurrent}
      onSubmit={(event) => {
        void form.handleSubmit((values) => {
          onContinue(values.courseCount);
        })(event);
      }}
      title={`How many courses does ${clubName} have?`}
      titleId={titleId}
    >
      <Controller
        control={form.control}
        name="courseCount"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <RadioGroup
              aria-invalid={fieldState.invalid}
              aria-labelledby={titleId}
              name={field.name}
              onValueChange={(value) => {
                field.onChange(value);
              }}
              value={field.value}
            >
              {OPTIONS.map(({ label, value }) => (
                <FieldLabel htmlFor={`${optionId}-${value}`} key={value}>
                  <Field orientation="horizontal">
                    <FieldTitle>{label}</FieldTitle>
                    <RadioGroupItem
                      aria-invalid={fieldState.invalid}
                      id={`${optionId}-${value}`}
                      value={value}
                    />
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      {error !== null && <FieldError>{error}</FieldError>}
      <Field>
        <Button aria-busy={isPending} disabled={isPending} type="submit">
          {isPending && <Spinner data-icon="inline-start" />}
          {courseCount === "one" ? "Finish setup" : "Continue"}
        </Button>
        <Button
          disabled={isPending}
          onClick={onBack}
          type="button"
          variant="secondary"
        >
          Back
        </Button>
      </Field>
    </SetupStep>
  );
};
