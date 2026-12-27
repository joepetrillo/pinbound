"use client";

import { useEffect, useRef } from "react";
import type { ComponentProps } from "react";

import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";

/**
 * One question of club setup. The others stay on the page but hidden, so going
 * back never loses what was typed.
 */
export const SetupStep = ({
  children,
  description,
  isCurrent,
  onSubmit,
  ref,
  title,
  titleId,
}: Pick<ComponentProps<"form">, "children" | "onSubmit" | "ref"> & {
  description?: string;
  isCurrent: boolean;
  title: string;
  titleId: string;
}) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wasCurrentRef = useRef(isCurrent);

  useEffect(() => {
    if (isCurrent && !wasCurrentRef.current) {
      titleRef.current?.focus();
    }

    wasCurrentRef.current = isCurrent;
  }, [isCurrent]);

  return (
    <form
      className="flex flex-col gap-(--card-spacing)"
      hidden={!isCurrent}
      method="post"
      noValidate
      onSubmit={onSubmit}
      ref={ref}
    >
      <CardHeader>
        <CardTitle>
          <h1
            className="wrap-anywhere outline-none"
            id={titleId}
            ref={titleRef}
            tabIndex={-1}
          >
            {title}
          </h1>
        </CardTitle>
        {description !== undefined && (
          <CardDescription>{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </form>
  );
};
