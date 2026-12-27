"use client";

import {
  Home01Icon,
  Logout01Icon,
  PaintBoardIcon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useTransition } from "react";

import { ThemeSwitchMenuGroup } from "@/components/theme-switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { signOut } from "@/features/user/user-actions";

const SEGMENTER = new Intl.Segmenter();

interface UserMenuClientProps {
  email: string;
  name: string;
}

export const UserMenuClient = ({ email, name }: UserMenuClientProps) => {
  const [isSigningOut, startSignOut] = useTransition();
  const displayName = name.length > 0 ? name : email;

  const [first] = SEGMENTER.segment(displayName);
  const initial = first?.segment.toUpperCase();

  const handleSignOut = () => {
    startSignOut(async () => {
      await signOut();
    });
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                aria-busy={isSigningOut}
                disabled={isSigningOut}
                size="lg"
              />
            }
          >
            <Avatar>
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <span className="grid min-w-0 flex-1">
              <span className="truncate font-medium">{displayName}</span>
              <span className="truncate text-xs text-muted-foreground">
                {isSigningOut ? "Signing out…" : email}
              </span>
            </span>
            <HugeiconsIcon aria-hidden icon={UnfoldMoreIcon} strokeWidth={2} />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="wrap-anywhere">
                {email}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuItem render={<Link href="/home" />}>
              <HugeiconsIcon aria-hidden icon={Home01Icon} strokeWidth={2} />
              Home
            </DropdownMenuItem>
            <div className="flex items-center gap-2.5 py-1 pr-1.5 pl-3 text-sm font-medium">
              <HugeiconsIcon
                aria-hidden
                className="size-4"
                icon={PaintBoardIcon}
                strokeWidth={2}
              />
              <span className="flex-1">Theme</span>
              <ThemeSwitchMenuGroup />
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>
              <HugeiconsIcon aria-hidden icon={Logout01Icon} strokeWidth={2} />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};
