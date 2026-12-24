"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { unstable_rethrow as rethrow } from "next/navigation";
import { useLayoutEffect, useTransition } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { createClub } from "@/features/club/club-actions";
import { MAX_COURSES, createClubSchema } from "@/features/club/club-schemas";
import type { CreateClubValues } from "@/features/club/club-schemas";
import { signOut } from "@/features/user/user-actions";
import { GENERIC_ERROR } from "@/features/user/user-schemas";

const DATE_FORMAT = new Intl.DateTimeFormat();

/** Clears itself when left, because Next.js keeps hidden pages and their state. */
export const CreateClubForm = () => {
  const [isPending, startTransition] = useTransition();
  const [isSigningOut, startSignOut] = useTransition();

  const form = useForm<CreateClubValues>({
    defaultValues: {
      courses: [{ name: "" }],
      name: "",
      timezone: DATE_FORMAT.resolvedOptions().timeZone,
    },
    resolver: zodResolver(createClubSchema),
  });

  const { append, fields, remove } = useFieldArray({
    control: form.control,
    name: "courses",
  });

  const { reset, setError } = form;
  const { root: rootError } = form.formState.errors;

  useLayoutEffect(
    () => () => {
      reset();
    },
    [reset]
  );

  const handleValid = (values: CreateClubValues) => {
    const { timeZone: timezone } = DATE_FORMAT.resolvedOptions();

    startTransition(async () => {
      try {
        const { error } = await createClub({ ...values, timezone });
        setError("root", { message: error });
      } catch (error) {
        rethrow(error);
        setError("root", { message: GENERIC_ERROR });
      }
    });
  };

  const handleSignOut = () => {
    startSignOut(async () => {
      await signOut();
    });
  };

  return (
    <form
      method="post"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit(handleValid)(event);
      }}
    >
      <FieldGroup>
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="club-name">Club name</FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                autoComplete="organization"
                id="club-name"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <FieldSet>
          <FieldLegend variant="label">Courses</FieldLegend>
          <FieldDescription>
            Only have one? You can use your club’s name.
          </FieldDescription>
          <div className="flex flex-col gap-3">
            {fields.map(({ id }, index) => (
              <Controller
                control={form.control}
                key={id}
                name={`courses.${index}.name`}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <div className="flex gap-2">
                      <Input
                        {...field}
                        aria-invalid={fieldState.invalid}
                        aria-label={`Course ${index + 1} name`}
                        autoComplete="off"
                      />
                      {fields.length > 1 && (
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
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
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
          </div>
        </FieldSet>
        {rootError !== undefined && <FieldError errors={[rootError]} />}
        <Field>
          <Button aria-busy={isPending} disabled={isPending} type="submit">
            {isPending && <Spinner data-icon="inline-start" />}
            Continue
          </Button>
          <Button
            aria-busy={isSigningOut}
            disabled={isSigningOut || isPending}
            onClick={handleSignOut}
            type="button"
            variant="secondary"
          >
            Sign out
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
};
