import { Suspense } from "react";

import { Brand } from "@/components/brand";
import { HeaderMenu } from "@/features/marketing/components/header-menu";
import {
  AccountMenuItems,
  AccountMenuItemsSkeleton,
} from "@/features/user/components/account-menu-items";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-5xl flex-col px-4 md:px-6">
      <header className="flex h-14 items-center justify-between gap-2">
        <Brand href="/home" />
        <HeaderMenu>
          <Suspense fallback={<AccountMenuItemsSkeleton />}>
            <AccountMenuItems />
          </Suspense>
        </HeaderMenu>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-6 text-sm text-muted-foreground">
        Pinbound is in development.
      </footer>
    </div>
  );
}
