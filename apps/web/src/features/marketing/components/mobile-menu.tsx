"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Cancel01Icon, Menu01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { MARKETING_LINKS } from "@/features/marketing/marketing-links";

const LINK_STAGGER_MS = 35;

interface MobileMenuProps {
  /** The account buttons, which depend on who is signed in. */
  children: React.ReactNode;
}

/** Built on Dialog, because shadcn's Sheet always slides in over a backdrop. */
export const MobileMenu = ({ children }: MobileMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const closeOnLinkClick = (event: React.MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      setIsOpen(false);
    }
  };

  return (
    <Dialog.Root onOpenChange={setIsOpen} open={isOpen}>
      <Dialog.Trigger
        render={<Button aria-label="Open menu" size="icon" variant="ghost" />}
      >
        <HugeiconsIcon aria-hidden icon={Menu01Icon} strokeWidth={2} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Popup
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background px-4 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
          onClick={closeOnLinkClick}
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-13 shrink-0 items-center justify-end">
            <Dialog.Close
              render={
                <Button aria-label="Close menu" size="icon" variant="ghost" />
              }
            >
              <HugeiconsIcon aria-hidden icon={Cancel01Icon} strokeWidth={2} />
            </Dialog.Close>
          </div>
          <nav aria-label="Main" className="flex flex-1 flex-col py-10">
            {MARKETING_LINKS.map(({ href, label }, index) => (
              <Link
                className="animate-in py-2 text-3xl font-medium duration-200 fade-in-0 fill-mode-both slide-in-from-bottom-1 motion-reduce:animate-none"
                href={href}
                key={href}
                style={
                  {
                    "--link-delay": `${index * LINK_STAGGER_MS}ms`,
                  } as React.CSSProperties
                }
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
