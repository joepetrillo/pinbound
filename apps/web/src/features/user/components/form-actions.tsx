import type { ReactNode } from "react";

import { Field, FieldDescription } from "@/components/ui/field";

/**
 * The buttons that end an account form, with any links below them. Every
 * account form uses this, so the spacing stays the same on all of them.
 */
export const FormActions = ({
  children,
  links,
}: {
  children: ReactNode;
  links?: ReactNode;
}) => (
  <div className="flex flex-col gap-5">
    <Field>{children}</Field>
    {links !== undefined && <div className="flex flex-col gap-3">{links}</div>}
  </div>
);

export const FormLink = ({ children }: { children: ReactNode }) => (
  <FieldDescription className="text-center nth-last-2:mt-0">
    {children}
  </FieldDescription>
);
