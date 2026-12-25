import { Suspense } from "react";

import { DashboardSidebar } from "@/components/dashboard-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  ClubName,
  ClubNameSkeleton,
} from "@/features/club/components/club-name";
import {
  UserMenu,
  UserMenuSkeleton,
} from "@/features/user/components/user-menu";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <SidebarProvider>
      <DashboardSidebar
        clubName={
          <Suspense fallback={<ClubNameSkeleton />}>
            <ClubName />
          </Suspense>
        }
        userMenu={
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        }
      />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center border-b bg-background px-4">
          <SidebarTrigger size="icon" variant="secondary" />
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
