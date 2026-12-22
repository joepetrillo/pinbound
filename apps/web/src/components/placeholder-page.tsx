import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

interface PlaceholderPageProps {
  description: string;
  emptyDescription: string;
  emptyTitle: string;
  icon: IconSvgElement;
  title: string;
}

/** Stands in for a dashboard page until its feature is built. */
export const PlaceholderPage = ({
  description,
  emptyDescription,
  emptyTitle,
  icon,
  title,
}: PlaceholderPageProps) => (
  <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HugeiconsIcon aria-hidden icon={icon} strokeWidth={2} />
        </EmptyMedia>
        <EmptyTitle>{emptyTitle}</EmptyTitle>
        <EmptyDescription>{emptyDescription}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
);
