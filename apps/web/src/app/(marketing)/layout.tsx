import Link from "next/link";
import { Suspense } from "react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileMenu } from "@/features/marketing/components/mobile-menu";
import { MARKETING_LINKS } from "@/features/marketing/marketing-links";
import {
  HeaderAccountLinks,
  HeaderAccountLinksSkeleton,
  MobileMenuAccountLinks,
  MobileMenuAccountLinksSkeleton,
} from "@/features/user/components/account-links";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-7xl flex-col px-4 md:px-6">
      <header className="flex h-13 items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr]">
        <div className="flex">
          <Brand href="/home" />
        </div>
        <nav aria-label="Main" className="hidden md:flex">
          {MARKETING_LINKS.map(({ href, label }) => (
            <Link
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center justify-end gap-2 md:flex">
          <Suspense fallback={<HeaderAccountLinksSkeleton />}>
            <HeaderAccountLinks />
          </Suspense>
        </div>
        <div className="md:hidden">
          <MobileMenu>
            <Suspense fallback={<MobileMenuAccountLinksSkeleton />}>
              <MobileMenuAccountLinks />
            </Suspense>
          </MobileMenu>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t py-6 text-sm text-muted-foreground">
        Pinbound is in development.
        <ThemeToggle />
      </footer>
    </div>
  );
}
