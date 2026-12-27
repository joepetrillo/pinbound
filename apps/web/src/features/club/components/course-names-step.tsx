"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { MAX_COURSES, courseNamesSchema } from "@/features/club/club-schemas";
import type { CourseNamesValues } from "@/features/club/club-schemas";

import { SetupStep } from "./setup-step";

const MIN_COURSES = 2;

export const CourseNamesStep = ({
  error,
  isCurrent,
  isPending,
  onBack,
  onContinue,
}: {
  error: string | null;
  isCurrent: boolean;
  isPending: boolean;
  onBack: () => void;
  onContinue: (values: CourseNamesValues) => void;
}) => {
  const titleId = useId();

  const form = useForm<CourseNamesValues>({
    defaultValues: { courses: [{ name: "" }, { name: "" }] },
    resolver: zodResolver(courseNamesSchema),
  });

  const { append, fields, remove } = useFieldArray({
    control: form.control,
    name: "courses",
  });

  return (
    <SetupStep
      description="Use the names your callers know."
      isCurrent={isCurrent}
      onSubmit={(event) => {
        void form.handleSubmit(onContinue)(event);
      }}
      title="What are your courses called?"
      titleId={titleId}
    >
      {fields.map(({ id }, index) => (
        <Controller
          control={form.control}
          key={id}
          name={`courses.${index}.name`}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={id}>Course {index + 1}</FieldLabel>
              <div className="flex gap-2">
                <Input
                  {...field}
                  aria-invalid={fieldState.invalid}
                  autoComplete="off"
                  id={id}
                />
                {fields.length > MIN_COURSES && (
                  <Button
                    aria-label={`Remove course ${index + 1}`}
                    onClick={() => {
                      remove(index);
                    }}
                    size="icon"
                    type="button"
                    variant="secondary"
                  >
                    <HugeiconsIcon
                      aria-hidden
                      icon={Cancel01Icon}
                      strokeWidth={2}
                    />
                  </Button>
                )}
              </div>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      ))}
      {fields.length < MAX_COURSES && (
        <Button
          onClick={() => {
            append({ name: "" });
          }}
          type="button"
          variant="secondary"
        >
          Add another course
        </Button>
      )}
      {error !== null && <FieldError>{error}</FieldError>}
      <Field>
        <Button aria-busy={isPending} disabled={isPending} type="submit">
          {isPending && <Spinner data-icon="inline-start" />}
          Finish setup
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
