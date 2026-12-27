"use client";

import { unstable_rethrow as rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { SyntheticEvent } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { deleteClub } from "@/features/club/club-actions";
import { isSameName } from "@/features/club/club-schemas";
import { GENERIC_ERROR } from "@/features/user/user-schemas";
import { usePageDialog } from "@/hooks/use-page-dialog";

interface DeleteClubProps {
  clubId: string;
  name: string;
}

const DeleteClubForm = ({ clubId, name }: DeleteClubProps) => {
  const [isPending, startTransition] = useTransition();
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const result = await deleteClub({ clubId, confirmation });

        setError(result.error);
      } catch (caughtError) {
        rethrow(caughtError);
        setError(GENERIC_ERROR);
      }
    });
  };

  return (
    <form className="flex flex-col gap-6" noValidate onSubmit={handleSubmit}>
      <Field data-invalid={error !== null}>
        <FieldLabel className="block" htmlFor="delete-club">
          Type <strong className="wrap-anywhere">{name}</strong> to confirm
        </FieldLabel>
        <Input
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          id="delete-club"
          onChange={(event) => {
            setConfirmation(event.target.value);
          }}
          spellCheck={false}
          value={confirmation}
        />
        {error !== null && <FieldError>{error}</FieldError>}
      </Field>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={isPending} variant="secondary">
          Cancel
        </AlertDialogCancel>
        <Button
          aria-busy={isPending}
          disabled={isPending || !isSameName(confirmation, name)}
          type="submit"
          variant="destructive"
        >
          {isPending && <Spinner data-icon="inline-start" />}
          Delete club
        </Button>
      </AlertDialogFooter>
    </form>
  );
};

export const DeleteClubDialog = ({ clubId, name }: DeleteClubProps) => {
  const { isOpen, key, setIsOpen } = usePageDialog();

  return (
    <AlertDialog key={key} onOpenChange={setIsOpen} open={isOpen}>
      <AlertDialogTrigger render={<Button size="sm" variant="destructive" />}>
        Delete<span className="sr-only"> club</span>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this club?</AlertDialogTitle>
          <AlertDialogDescription>
            This deletes its courses, calls and callbacks for everyone. You
            can’t undo it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <DeleteClubForm clubId={clubId} name={name} />
      </AlertDialogContent>
    </AlertDialog>
  );
};
