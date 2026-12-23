import Link from "next/link";

import { Brand } from "@/components/brand";
import { ThemeSwitch } from "@/components/theme-switch";
import { FOOTER_LINK_GROUPS } from "@/features/marketing/marketing-links";

export const MarketingFooter = () => (
  <footer className="px-4 pb-4 md:px-6 md:pb-6">
    <div className="mx-auto grid max-w-4xl grid-cols-[1fr_auto] gap-y-8 rounded-3xl bg-sidebar p-6 text-sm md:grid-rows-[auto_1fr_auto] md:gap-x-16 md:gap-y-2 md:p-8">
      <div className="flex items-center text-base">
        <Brand href="/home" />
      </div>
      <div className="md:col-start-1 md:row-start-3">
        <ThemeSwitch />
      </div>
      <nav
        aria-label="Footer"
        className="col-span-2 grid grid-cols-3 gap-x-4 md:col-span-1 md:col-start-2 md:row-span-3 md:row-start-1 md:gap-x-16"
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
      <p className="col-span-2 text-muted-foreground md:col-span-1 md:col-start-1 md:row-start-2">
        Pinbound is in development.
      </p>
    </div>
  </footer>
);
