"use client";

import { unstable_rethrow as rethrow } from "next/navigation";
import { useState, useTransition } from "react";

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
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { deleteCourse } from "@/features/club/club-actions";
import { GENERIC_ERROR } from "@/features/user/user-schemas";
import { usePageDialog } from "@/hooks/use-page-dialog";

export const RemoveCourseDialog = ({
  clubId,
  courseId,
  name,
}: {
  clubId: string;
  courseId: string;
  name: string;
}) => {
  const { isOpen, key, setIsOpen } = usePageDialog();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (isOpening: boolean) => {
    setError(null);
    setIsOpen(isOpening);
  };

  const removeCourse = () => {
    setError(null);

    startTransition(async () => {
      try {
        const result = await deleteCourse({ clubId, courseId });

        if (result.error === null) {
          setIsOpen(false);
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
    <AlertDialog key={key} onOpenChange={handleOpenChange} open={isOpen}>
      <AlertDialogTrigger render={<Button size="sm" variant="secondary" />}>
        Remove<span className="sr-only"> {name}</span>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto data-[size=default]:max-w-[calc(100%-2rem)]">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle className="wrap-anywhere">
            Remove {name}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This deletes its rates and today’s conditions. You can’t undo it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error !== null && <FieldError>{error}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} variant="secondary">
            Cancel
          </AlertDialogCancel>
          <Button
            aria-busy={isPending}
            disabled={isPending}
            onClick={removeCourse}
            variant="destructive"
          >
            {isPending && <Spinner data-icon="inline-start" />}
            Remove course
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
