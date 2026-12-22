import { Suspense } from "react";

import { Brand } from "@/components/brand";
import { ThemeSwitch } from "@/components/theme-switch";
import {
  HeaderActions,
  HeaderActionsSkeleton,
} from "@/features/user/components/header-actions";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-5xl flex-col px-4 md:px-6">
      <header className="flex h-14 items-center justify-between gap-2">
        <Brand href="/home" />
        <div className="flex items-center gap-1">
          <ThemeSwitch />
          <Suspense fallback={<HeaderActionsSkeleton />}>
            <HeaderActions />
          </Suspense>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-6 text-sm text-muted-foreground">
        Pinbound is in development.
      </footer>
    </div>
  );
}
