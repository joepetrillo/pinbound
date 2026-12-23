"use client";

import { Menu01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MARKETING_LINKS } from "@/features/marketing/marketing-links";

interface MobileMenuProps {
  /** The account buttons, which depend on who is signed in. */
  children: React.ReactNode;
}

export const MobileMenu = ({ children }: MobileMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const closeOnLinkClick = (event: React.MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      setIsOpen(false);
    }
  };

  return (
    <Sheet onOpenChange={setIsOpen} open={isOpen}>
      <SheetTrigger
        render={
          <Button
            aria-label="Open menu"
            className="md:hidden"
            size="icon"
            variant="ghost"
          />
        }
      >
        <HugeiconsIcon aria-hidden icon={Menu01Icon} strokeWidth={2} />
      </SheetTrigger>
      <SheetContent
        className="data-[side=right]:w-full"
        onClick={closeOnLinkClick}
      >
        <SheetHeader>
          <SheetTitle className="sr-only">Menu</SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Main"
          className="flex flex-1 flex-col justify-center gap-6 px-6"
        >
          {MARKETING_LINKS.map(({ href, label }) => (
            <Link className="text-3xl font-medium" href={href} key={href}>
              {label}
            </Link>
          ))}
        </nav>
        <SheetFooter>{children}</SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
