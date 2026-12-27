import type { ReactNode } from "react";

/** Rows of details, each with a name, a value and sometimes a control. */
export const DataList = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-col divide-y">{children}</dl>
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
  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 py-4 text-sm first:pt-0 last:pb-0">
    <dt className="font-medium">{label}</dt>
    <dd className="wrap-anywhere text-muted-foreground">{children}</dd>
    {action !== undefined && (
      <dd className="col-start-2 row-span-2 row-start-1">{action}</dd>
    )}
  </div>
);
