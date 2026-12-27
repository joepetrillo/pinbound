"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  MAX_COURSES,
  courseNamesSchema,
  isSameName,
} from "@/features/club/club-schemas";
import type { CourseNamesValues } from "@/features/club/club-schemas";

import { SetupStep } from "./setup-step";

const FIRST_COURSE = "courses.0.name";

/**
 * Starts with one empty box and never fills in the club's name by itself,
 * because people keep a wrong name they didn't type. Adding a second course
 * empties a box that holds the club's name, so that course gets its own.
 */
export const CourseNamesStep = ({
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
  onContinue: (values: CourseNamesValues) => void;
}) => {
  const titleId = useId();
  const lastClubName = useRef(clubName);
  const [isFirstCleared, setIsFirstCleared] = useState(false);

  const { clearErrors, control, getValues, handleSubmit, setFocus, setValue } =
    useForm<CourseNamesValues>({
      defaultValues: { courses: [{ name: "" }] },
      resolver: zodResolver(courseNamesSchema),
    });

  const { append, fields, remove } = useFieldArray({
    control,
    name: "courses",
  });

  const courses = useWatch({ control, name: "courses" });
  const isOnlyCourse = fields.length === 1;

  const isNamedLikeClub = (index: number) =>
    isSameName(getValues(`courses.${index}.name`), clubName);

  useEffect(() => {
    const previousName = lastClubName.current;
    lastClubName.current = clubName;

    const names = getValues("courses");
    const [firstCourse] = names;

    if (
      names.length === 1 &&
      firstCourse !== undefined &&
      previousName !== "" &&
      isSameName(firstCourse.name, previousName)
    ) {
      setValue(FIRST_COURSE, clubName);
    }
  }, [clubName, getValues, setValue]);

  const copyClubName = () => {
    setValue(FIRST_COURSE, clubName);
    clearErrors();
  };

  const addCourse = () => {
    if (isOnlyCourse && isNamedLikeClub(0)) {
      setIsFirstCleared(true);
      setValue(FIRST_COURSE, "");
      append({ name: "" }, { shouldFocus: false });
      setFocus(FIRST_COURSE);

      return;
    }

    append({ name: "" });
  };

  const removeCourse = (index: number) => {
    setFocus(`courses.${index === 0 ? 1 : index - 1}.name`);
    remove(index);
  };

  const needsOwnName = (index: number) => {
    const name = courses.at(index)?.name ?? "";
    const wasCleared = isFirstCleared && index === 0 && name === "";

    return !isOnlyCourse && (wasCleared || isSameName(name, clubName));
  };

  return (
    <SetupStep
      description="Use the names your callers know. For 27 holes, add each nine."
      isCurrent={isCurrent}
      onSubmit={(event) => {
        void handleSubmit(onContinue)(event);
      }}
      title="What are your courses called?"
      titleId={titleId}
    >
      {fields.map(({ id }, index) => (
        <Controller
          control={control}
          key={id}
          name={`courses.${index}.name`}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={id}>Course {index + 1}</FieldLabel>
              <div className="flex gap-2">
                <Input
                  {...field}
                  aria-describedby={
                    needsOwnName(index) && !fieldState.invalid
                      ? `${id}-hint`
                      : undefined
                  }
                  aria-invalid={fieldState.invalid}
                  autoComplete="off"
                  id={id}
                />
                {!isOnlyCourse && (
                  <Button
                    aria-label={`Remove course ${index + 1}`}
                    onClick={() => {
                      removeCourse(index);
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
              {needsOwnName(index) && !fieldState.invalid && (
                <FieldDescription id={`${id}-hint`}>
                  With more than one course, give each its own name.
                </FieldDescription>
              )}
              {isOnlyCourse && (
                <div>
                  <Button
                    onClick={copyClubName}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    Same name as the club
                  </Button>
                </div>
              )}
            </Field>
          )}
        />
      ))}
      {fields.length < MAX_COURSES && (
        <Button onClick={addCourse} type="button" variant="secondary">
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
