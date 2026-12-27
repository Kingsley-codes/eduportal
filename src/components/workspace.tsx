"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Bell, Menu } from "lucide-react";
import type { Category } from "@/lib/api";
import Dialog from "./dialog";
import PortalProvider, { usePortal } from "./portal-context";
import Sidebar, { type SidebarArea, type SidebarLink } from "./sidebar";
import Skeleton from "./skeleton";
import { DashboardSkeleton, ProfileSkeleton } from "./portal-pages/skeletons";

type WorkspaceShellProps = {
  category: Category;
  links: SidebarLink[];
  areas?: SidebarArea[];
  wide?: boolean;
  mobileNavigation?: boolean;
  sidebarFooter?: (close?: () => void) => ReactNode;
  confirmNavigation?: (href: string) => boolean;
  children: ReactNode;
};

export default function Workspace({
  category,
  links,
  areas,
  pageLoading,
  wide,
  mobileNavigation,
  shell: Shell = WorkspaceShell,
  children,
}: WorkspaceShellProps & {
  pageLoading?: ReactNode;
  shell?: ComponentType<WorkspaceShellProps>;
}) {
  const pathname = usePathname();
  const pageClass = `mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 ${mobileNavigation ? "max-lg:pb-24" : ""}`;
  const defaultLoading = pathname.endsWith("/profile") ? (
    <ProfileSkeleton />
  ) : (
    <DashboardSkeleton admin={category === "admin"} />
  );

  return (
    <PortalProvider
      category={category}
      loading={
        <div className="min-h-screen lg:flex">
          <div
            aria-hidden="true"
            className="hidden h-dvh shrink-0 border-r border-border bg-surface lg:flex"
          >
            {wide && <div className="hidden w-16 bg-[#2C101D] xl:block" />}
            <div className="flex w-60 flex-col">
              <div className="flex min-h-24 flex-col justify-center gap-2 border-b border-border px-6">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="space-y-5 px-6 pt-8">
                <Skeleton className="h-4 w-16" />
                {links.map(({ href }) => (
                  <Skeleton key={href} className="h-5 w-32" />
                ))}
              </div>
              <div className="mt-auto space-y-3 p-6">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <main id="main" className={pageClass}>
              <Skeleton className="mb-4 size-11 rounded-lg lg:hidden" />
              {pageLoading ?? defaultLoading}
            </main>
            {mobileNavigation && (
              <div
                aria-hidden="true"
                className="fixed inset-x-0 bottom-0 flex justify-around border-t border-border bg-surface py-6 lg:hidden"
              >
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-16" />
              </div>
            )}
          </div>
        </div>
      }
    >
      <Shell
        category={category}
        links={links}
        areas={areas}
        wide={wide}
        mobileNavigation={mobileNavigation}
      >
        {children}
      </Shell>
    </PortalProvider>
  );
}

export function WorkspaceShell({
  category,
  links,
  areas,
  wide,
  mobileNavigation,
  sidebarFooter,
  confirmNavigation,
  children,
}: WorkspaceShellProps) {
  const { account } = usePortal();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const pageClass = `mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 ${mobileNavigation ? "max-lg:pb-24" : ""}`;

  return (
    <div className="min-h-screen lg:flex">
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:shrink-0">
        <Sidebar
          links={links}
          areas={areas}
          wide={wide}
          footer={sidebarFooter?.()}
          confirmNavigation={confirmNavigation}
        />
      </div>
      {open && (
        <Dialog drawer label="Workspace navigation" onClose={close}>
          <Sidebar
            links={links}
            areas={areas}
            close={close}
            footer={sidebarFooter?.(close)}
            confirmNavigation={confirmNavigation}
          />
        </Dialog>
      )}
      <div className="min-w-0 flex-1">
        <main id="main" className={`${pageClass} relative`}>
          <div className="mb-4 flex min-h-11 items-center justify-between">
            <button
              type="button"
              aria-label="Open navigation"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-surface hover:bg-tint lg:hidden"
            >
              <Menu size={21} />
            </button>
            {(category === "parent" || category === "student") && (
              <Link href={`/${category}/notifications`} aria-label="Open notifications" title="Notifications" className="ml-auto inline-flex size-11 items-center justify-center rounded-full border border-border bg-surface text-foreground hover:bg-tint">
                <Bell size={20} />
              </Link>
            )}
          </div>
          {account.status === "suspended" && <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 text-amber-950 dark:text-amber-100"><AlertTriangle size={19} className="mt-0.5 shrink-0" aria-hidden="true" /><div><p className="text-sm font-semibold">Your account is currently suspended</p><p className="mt-1 text-sm leading-5 text-amber-900/80 dark:text-amber-100/80">Your platform access is limited to read-only information. Account activities and updates are unavailable while this suspension is active.</p></div></div>}
          {children}
        </main>
        {mobileNavigation && (
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-border bg-surface p-3 lg:hidden"
          >
            <Link
              href={`/${category}/dashboard`}
              className="p-3 text-sm font-semibold text-primary"
            >
              Home
            </Link>
            <Link
              href={`/${category}/profile`}
              className="p-3 text-sm font-semibold text-primary"
            >
              My profile
            </Link>
          </nav>
        )}
      </div>
    </div>
  );
}
