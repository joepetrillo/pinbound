"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { unstable_rethrow as rethrow } from "next/navigation";
import { useId, useState, useTransition } from "react";
import type { ReactElement, ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { addCourse, renameCourse } from "@/features/club/club-actions";
import { courseNameSchema } from "@/features/club/club-schemas";
import type { CourseNameValues } from "@/features/club/club-schemas";
import { GENERIC_ERROR } from "@/features/user/user-schemas";
import { usePageDialog } from "@/hooks/use-page-dialog";

interface CourseNameFormProps {
  name: string;
  save: (name: string) => Promise<{ error: string | null }>;
  saveLabel: string;
}

const CourseNameForm = ({
  name,
  onSaved,
  save,
  saveLabel,
}: CourseNameFormProps & { onSaved: () => void }) => {
  const inputId = useId();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CourseNameValues>({
    defaultValues: { name },
    resolver: zodResolver(courseNameSchema),
  });

  const submit = (values: CourseNameValues) => {
    setError(null);

    startTransition(async () => {
      try {
        const result = await save(values.name);

        if (result.error === null) {
          onSaved();
        } else {
          setError(result.error);
        }
      } catch (caughtError) {
        rethrow(caughtError);
        setError(GENERIC_ERROR);
      }
    });
  };

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit(submit)(event);
      }}
    >
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || error !== null}>
            <FieldLabel htmlFor={inputId}>Name</FieldLabel>
            <Input
              {...field}
              aria-invalid={fieldState.invalid || error !== null}
              autoComplete="off"
              id={inputId}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            {error !== null && <FieldError>{error}</FieldError>}
          </Field>
        )}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button aria-busy={isPending} disabled={isPending} type="submit">
          {isPending && <Spinner data-icon="inline-start" />}
          {saveLabel}
        </Button>
      </DialogFooter>
    </form>
  );
};

const CourseNameDialog = ({
  children,
  description,
  title,
  trigger,
  ...formProps
}: CourseNameFormProps & {
  children: ReactNode;
  description: string;
  title: string;
  trigger: ReactElement;
}) => {
  const { isOpen, key, setIsOpen } = usePageDialog();

  return (
    <Dialog key={key} onOpenChange={setIsOpen} open={isOpen}>
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <CourseNameForm
          {...formProps}
          onSaved={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};

export const AddCourseDialog = ({ clubId }: { clubId: string }) => (
  <CourseNameDialog
    description="Use the name your callers know."
    name=""
    save={async (name) => await addCourse({ clubId, name })}
    saveLabel="Add course"
    title="Add a course"
    trigger={<Button variant="secondary" />}
  >
    Add course
  </CourseNameDialog>
);

export const RenameCourseDialog = ({
  clubId,
  courseId,
  name,
}: {
  clubId: string;
  courseId: string;
  name: string;
}) => (
  <CourseNameDialog
    description="Use the name your callers know."
    name={name}
    save={async (newName) =>
      await renameCourse({ clubId, courseId, name: newName })
    }
    saveLabel="Save"
    title="Rename course"
    trigger={<Button size="sm" variant="secondary" />}
  >
    Edit<span className="sr-only"> {name}</span>
  </CourseNameDialog>
);
