import Link from "next/link";

import { ThemeSwitch } from "@/components/theme-switch";
import { FOOTER_LINK_GROUPS } from "@/features/marketing/marketing-links";

export const MarketingFooter = () => (
  <footer className="bg-sidebar">
    <div className="mx-auto flex max-w-7xl flex-col gap-16 px-4 pt-12 pb-8 text-sm md:gap-24 md:px-6 md:pt-16">
      <nav
        aria-label="Footer"
        className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4"
      >
        {FOOTER_LINK_GROUPS.map(({ links, title }) => (
          <div className="flex flex-col gap-1" key={title}>
            <h2 className="py-1 text-muted-foreground">{title}</h2>
            <ul className="flex flex-col gap-1">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    className="inline-block py-1 transition-colors hover:text-muted-foreground"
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
      <div className="flex flex-wrap items-center justify-between gap-4 text-muted-foreground">
        Pinbound is in development.
        <ThemeSwitch />
      </div>
    </div>
  </footer>
);
