import Link from "next/link";
import { Suspense } from "react";

import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { MarketingFooter } from "@/features/marketing/components/marketing-footer";
import { MobileMenu } from "@/features/marketing/components/mobile-menu";
import { MARKETING_LINKS } from "@/features/marketing/marketing-links";
import {
  HeaderAccountLinks,
  HeaderAccountLinksSkeleton,
  MobileMenuAccountLinks,
  MobileMenuAccountLinksSkeleton,
} from "@/features/user/components/account-links";
import { AccountLinksBoundary } from "@/features/user/components/account-links-boundary";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 md:px-6">
        <header className="flex h-13 items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr]">
          <Brand href="/home" />
          <nav aria-label="Main" className="hidden md:flex">
            {MARKETING_LINKS.map(({ href, label }) => (
              <Link
                className={buttonVariants({
                  className: "text-muted-foreground",
                  variant: "ghost",
                })}
                href={href}
                key={href}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center justify-end gap-2 md:flex">
            <AccountLinksBoundary>
              <Suspense fallback={<HeaderAccountLinksSkeleton />}>
                <HeaderAccountLinks />
              </Suspense>
            </AccountLinksBoundary>
          </div>
          <div className="md:hidden">
            <MobileMenu>
              <AccountLinksBoundary>
                <Suspense fallback={<MobileMenuAccountLinksSkeleton />}>
                  <MobileMenuAccountLinks />
                </Suspense>
              </AccountLinksBoundary>
            </MobileMenu>
          </div>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
      <MarketingFooter />
    </div>
  );
}
