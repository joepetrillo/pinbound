"use client";

import {
  CallIncoming01Icon,
  DashboardSquare01Icon,
  GolfHoleIcon,
  InboxIcon,
  Settings01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  { href: "/dashboard", icon: DashboardSquare01Icon, label: "Overview" },
  { href: "/dashboard/calls", icon: CallIncoming01Icon, label: "Calls" },
  { href: "/dashboard/callbacks", icon: InboxIcon, label: "Callbacks" },
  { href: "/dashboard/course", icon: GolfHoleIcon, label: "Course" },
  { href: "/dashboard/settings", icon: Settings01Icon, label: "Settings" },
] as const;

const isActivePage = (pathname: string, href: string) =>
  href === "/dashboard" ? pathname === href : pathname.startsWith(href);

/**
 * On phones the menu closes together with the page change, so the old page
 * never shows. Comparing pathnames covers the browser's back button. The second
 * layout effect closes it when Next.js hides the dashboard, because hidden pages
 * keep their state.
 */
export const DashboardSidebar = ({ userMenu }: { userMenu: ReactNode }) => {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const menuPathname = useRef(pathname);

  useLayoutEffect(() => {
    if (menuPathname.current !== pathname) {
      menuPathname.current = pathname;
      setOpenMobile(false);
    }
  }, [pathname, setOpenMobile]);

  useLayoutEffect(
    () => () => {
      setOpenMobile(false);
    },
    [setOpenMobile]
  );

  const closeMobileMenu = () => {
    startTransition(() => {
      setOpenMobile(false);
    });
  };

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/dashboard" onClick={closeMobileMenu} />}
            >
              <BrandMark />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Dashboard">
              <SidebarMenu>
                {NAV_ITEMS.map(({ href, icon, label }) => {
                  const isActive = isActivePage(pathname, href);

                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={isActive}
                        render={
                          <Link
                            aria-current={isActive ? "page" : undefined}
                            href={href}
                            onClick={closeMobileMenu}
                          />
                        }
                      >
                        <HugeiconsIcon
                          aria-hidden
                          icon={icon}
                          strokeWidth={2}
                        />
                        <span>{label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>{userMenu}</SidebarFooter>
    </Sidebar>
  );
};
