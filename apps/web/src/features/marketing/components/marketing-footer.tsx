import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeSwitch } from "@/components/theme-switch";
import { FOOTER_LINK_GROUPS } from "@/features/marketing/marketing-links";

export const MarketingFooter = () => (
  <footer className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 pt-12 pb-8 text-sm md:flex-row md:justify-between md:px-6 md:py-16">
    <div className="flex items-center justify-between gap-6 text-muted-foreground max-md:order-last md:flex-col md:items-start">
      <div className="flex flex-col gap-2">
        <div className="text-base text-foreground">
          <Brand href="/home" />
        </div>
        Pinbound is in development.
      </div>
      <ThemeSwitch />
    </div>
    <nav
      aria-label="Footer"
      className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-10 lg:gap-x-16"
    >
      {FOOTER_LINK_GROUPS.map(({ links, title }) => (
        <div className="flex flex-col gap-1" key={title}>
          <h2 className="py-1 text-muted-foreground">{title}</h2>
          <ul className="flex flex-col gap-1">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  className="inline-block py-1 hover:text-muted-foreground active:text-muted-foreground"
                  href={href}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  </footer>
);
