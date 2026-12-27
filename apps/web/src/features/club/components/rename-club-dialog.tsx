"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { unstable_rethrow as rethrow } from "next/navigation";
import { useState, useTransition } from "react";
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
import { renameClub } from "@/features/club/club-actions";
import { clubNameSchema } from "@/features/club/club-schemas";
import type { ClubNameValues } from "@/features/club/club-schemas";
import { GENERIC_ERROR } from "@/features/user/user-schemas";
import { usePageDialog } from "@/hooks/use-page-dialog";

interface RenameClubProps {
  clubId: string;
  name: string;
}

interface RenameClubDialogProps extends RenameClubProps {
  /** Renaming the club renames its only course too, if their names match. */
  isCourseRenamed: boolean;
}

const RenameClubForm = ({
  clubId,
  name,
  onSaved,
}: RenameClubProps & { onSaved: () => void }) => {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ClubNameValues>({
    defaultValues: { name },
    resolver: zodResolver(clubNameSchema),
  });

  const save = (values: ClubNameValues) => {
    setError(null);

    startTransition(async () => {
      try {
        const result = await renameClub({ clubId, name: values.name });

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
        void form.handleSubmit(save)(event);
      }}
    >
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || error !== null}>
            <FieldLabel htmlFor="rename-club">Name</FieldLabel>
            <Input
              {...field}
              aria-invalid={fieldState.invalid}
              autoComplete="off"
              id="rename-club"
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
          Save
        </Button>
      </DialogFooter>
    </form>
  );
};

export const RenameClubDialog = ({
  clubId,
  isCourseRenamed,
  name,
}: RenameClubDialogProps) => {
  const { isOpen, key, setIsOpen } = usePageDialog();

  return (
    <Dialog key={key} onOpenChange={setIsOpen} open={isOpen}>
      <DialogTrigger render={<Button size="sm" variant="secondary" />}>
        Edit<span className="sr-only"> name</span>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Rename club</DialogTitle>
          <DialogDescription>
            Callers hear the new name on their next call.
            {isCourseRenamed &&
              " Your course has the same name, so it changes too."}
          </DialogDescription>
        </DialogHeader>
        <RenameClubForm
          clubId={clubId}
          name={name}
          onSaved={() => {
            setIsOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
};
