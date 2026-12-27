import type { ReactNode } from "react";

/** Rows of details, each with a name, a value and sometimes a control. */
export const DataList = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-col gap-3">{children}</dl>
);

export const DataListRow = ({
  action,
  children,
  label,
}: {
  action?: ReactNode;
  children: ReactNode;
  label: string;
}) => (
  <div className="flex min-h-9 items-center gap-4">
    <dt className="w-24 shrink-0 text-sm text-muted-foreground sm:w-40">
      {label}
    </dt>
    <dd className="flex min-w-0 flex-1 items-center justify-between gap-4 text-sm">
      <span className="min-w-0 wrap-anywhere">{children}</span>
      {action}
    </dd>
  </div>
);
