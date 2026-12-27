"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Cancel01Icon, Menu01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useLayoutEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { MARKETING_LINKS } from "@/features/marketing/marketing-links";

interface MobileMenuProps {
  /** The account buttons, which depend on who is signed in. */
  children: React.ReactNode;
}

/**
 * Built on Dialog, because shadcn's Sheet always slides in over a backdrop.
 *
 * The menu closes together with the page change, so the old page never shows.
 * Comparing pathnames covers the browser's back button.
 *
 * Next.js hides pages instead of removing them, so an open menu would still be
 * there on return. The layout effect closes it, and the new `key` removes it
 * right away, so nobody comes back to a closing animation.
 */
export const MobileMenu = ({ children }: MobileMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [timesHidden, setTimesHidden] = useState(0);
  const pathname = usePathname();
  const [menuPathname, setMenuPathname] = useState(pathname);

  if (pathname !== menuPathname) {
    setMenuPathname(pathname);
    setIsOpen(false);
  }

  useLayoutEffect(
    () => () => {
      setIsOpen(false);
      setTimesHidden((count) => count + 1);
    },
    []
  );

  const closeOnLinkClick = (event: React.MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      startTransition(() => {
        setIsOpen(false);
      });
    }
  };

  return (
    <Dialog.Root key={timesHidden} onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger
        render={
          <Button aria-label="Open menu" size="icon" variant="secondary" />
        }
      >
        <HugeiconsIcon aria-hidden icon={Menu01Icon} strokeWidth={2} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-background px-4 transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:opacity-0 motion-reduce:transition-none"
          onClick={closeOnLinkClick}
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-13 shrink-0 items-center justify-end">
            <Dialog.Close
              render={
                <Button
                  aria-label="Close menu"
                  size="icon"
                  variant="secondary"
                />
              }
            >
              <HugeiconsIcon aria-hidden icon={Cancel01Icon} strokeWidth={2} />
            </Dialog.Close>
          </div>
          <nav aria-label="Main" className="flex flex-1 flex-col py-10">
            {MARKETING_LINKS.map(({ href, label }) => (
              <Link
                className="animate-in py-2 text-3xl font-medium duration-200 ease-out fade-in-0 fill-mode-both slide-in-from-bottom-1 active:text-muted-foreground nth-2:delay-35 nth-3:delay-70 nth-4:delay-105 motion-reduce:animate-none"
                href={href}
                key={href}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-2 pb-6">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
