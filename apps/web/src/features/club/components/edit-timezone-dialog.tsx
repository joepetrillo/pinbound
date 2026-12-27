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
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { updateClubTimezone } from "@/features/club/club-actions";
import { clubTimezoneSchema } from "@/features/club/club-schemas";
import type { ClubTimezoneValues } from "@/features/club/club-schemas";
import { getTimezoneGroups } from "@/features/club/club-timezones";
import { GENERIC_ERROR } from "@/features/user/user-schemas";
import { usePageDialog } from "@/hooks/use-page-dialog";

interface EditTimezoneProps {
  clubId: string;
  timezone: string;
}

const EditTimezoneForm = ({
  clubId,
  onSaved,
  timezone,
}: EditTimezoneProps & { onSaved: () => void }) => {
  const groups = getTimezoneGroups(timezone);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ClubTimezoneValues>({
    defaultValues: { timezone },
    resolver: zodResolver(clubTimezoneSchema),
  });

  const save = (values: ClubTimezoneValues) => {
    setError(null);

    startTransition(async () => {
      try {
        const result = await updateClubTimezone({
          clubId,
          timezone: values.timezone,
        });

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
        name="timezone"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || error !== null}>
            <FieldLabel htmlFor="edit-timezone">Time zone</FieldLabel>
            <NativeSelect
              {...field}
              aria-invalid={fieldState.invalid}
              className="w-full"
              id="edit-timezone"
            >
              {groups.map(({ label, options }) => (
                <NativeSelectOptGroup key={label} label={label}>
                  {options.map((option) => (
                    <NativeSelectOption key={option.value} value={option.value}>
                      {option.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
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

export const EditTimezoneDialog = ({ clubId, timezone }: EditTimezoneProps) => {
  const { isOpen, key, setIsOpen } = usePageDialog();

  return (
    <Dialog key={key} onOpenChange={setIsOpen} open={isOpen}>
      <DialogTrigger render={<Button size="sm" variant="secondary" />}>
        Edit<span className="sr-only"> time zone</span>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Change time zone</DialogTitle>
          <DialogDescription>
            Pinbound uses it to know when your pro shop is open.
          </DialogDescription>
        </DialogHeader>
        <EditTimezoneForm
          clubId={clubId}
          onSaved={() => {
            setIsOpen(false);
          }}
          timezone={timezone}
        />
      </DialogContent>
    </Dialog>
  );
};
