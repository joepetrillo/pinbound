"use client";

import { Menu01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { ThemeMenuItem } from "@/components/theme-menu-item";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderMenuProps {
  /** The account links, which depend on who is signed in. */
  children: React.ReactNode;
}

export const HeaderMenu = ({ children }: HeaderMenuProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={<Button aria-label="Open menu" size="icon" variant="ghost" />}
    >
      <HugeiconsIcon aria-hidden icon={Menu01Icon} strokeWidth={2} />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {children}
      <DropdownMenuSeparator />
      <ThemeMenuItem />
    </DropdownMenuContent>
  </DropdownMenu>
);
