import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";

interface MessagePageProps {
  description: string;
  onHomeClick?: () => void;
  title: string;
}

/** The full-screen message shared by the 404 and error pages. */
export const MessagePage = ({
  description,
  onHomeClick,
  title,
}: MessagePageProps) => (
  <main className="flex min-h-svh flex-col">
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h1>{title}</h1>
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link className={buttonVariants()} href="/" onClick={onHomeClick}>
          Go home
        </Link>
      </EmptyContent>
    </Empty>
  </main>
);
