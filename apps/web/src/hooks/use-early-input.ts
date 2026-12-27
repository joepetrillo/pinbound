import { useLayoutEffect, useRef } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

/**
 * Keeps what someone typed, or a password manager filled in, before the page
 * became interactive. The form starts out empty and would otherwise clear it.
 * Pass the returned ref to the `<form>`.
 */
export const useEarlyInput = <Values extends FieldValues>({
  getValues,
  reset,
}: Pick<UseFormReturn<Values>, "getValues" | "reset">) => {
  const formRef = useRef<HTMLFormElement>(null);

  useLayoutEffect(() => {
    const typedValues: Record<string, string> = {};

    for (const element of formRef.current?.elements ?? []) {
      if (element instanceof HTMLInputElement && element.value !== "") {
        typedValues[element.name] = element.value;
      }
    }

    if (Object.keys(typedValues).length > 0) {
      reset({ ...getValues(), ...typedValues }, { keepDefaultValues: true });
    }
  }, [getValues, reset]);

  return formRef;
};
