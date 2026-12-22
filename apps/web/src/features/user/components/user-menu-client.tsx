"use client";

import {
  Home01Icon,
  Logout01Icon,
  Moon02Icon,
  Sun03Icon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "@wrksz/themes/client";
import Link from "next/link";
import { useTransition } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { signOut } from "@/features/user/user-actions";

interface UserMenuClientProps {
  email: string;
  name: string;
}

export const UserMenuClient = ({ email, name }: UserMenuClientProps) => {
  const [isSigningOut, startSignOut] = useTransition();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const displayName = name.length > 0 ? name : email;

  const handleThemeChange = () => {
    setTheme(isDark ? "light" : "dark");
  };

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
              <AvatarFallback>
                {displayName.slice(0, 1).toUpperCase()}
              </AvatarFallback>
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
            <DropdownMenuItem onClick={handleThemeChange}>
              <HugeiconsIcon
                aria-hidden
                icon={isDark ? Sun03Icon : Moon02Icon}
                strokeWidth={2}
              />
              {isDark ? "Light mode" : "Dark mode"}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/home" />}>
              <HugeiconsIcon aria-hidden icon={Home01Icon} strokeWidth={2} />
              Home page
            </DropdownMenuItem>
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
