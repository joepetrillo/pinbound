import Link from "next/link";
import { Suspense } from "react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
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
    <div className="mx-auto flex min-h-svh w-full max-w-5xl flex-col px-4 md:px-6">
      <header className="flex h-14 items-center gap-6">
        <Brand href="/home" />
        <nav aria-label="Main" className="hidden md:flex">
          {MARKETING_LINKS.map(({ href, label }) => (
            <Link
              className={buttonVariants({ variant: "ghost" })}
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Suspense fallback={<HeaderAccountLinksSkeleton />}>
            <HeaderAccountLinks />
          </Suspense>
          <MobileMenu>
            <Suspense fallback={<MobileMenuAccountLinksSkeleton />}>
              <MobileMenuAccountLinks />
            </Suspense>
          </MobileMenu>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t py-6 text-sm text-muted-foreground">
        Pinbound is in development.
        <ThemeToggle />
      </footer>
    </div>
  );
}
