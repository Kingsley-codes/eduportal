"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import type { Category } from "@/lib/api";
import Dialog from "./dialog";
import PortalProvider from "./portal-context";
import Sidebar, { type SidebarLink } from "./sidebar";
import Skeleton from "./skeleton";
import { DashboardSkeleton, ProfileSkeleton } from "./portal-pages/skeletons";

export default function Workspace({
  category,
  links,
  pageLoading,
  wide,
  mobileNavigation,
  children,
}: {
  category: Category;
  links: SidebarLink[];
  pageLoading?: ReactNode;
  wide?: boolean;
  mobileNavigation?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const pageClass = `mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 ${mobileNavigation ? "max-lg:pb-24" : ""}`;
  const defaultLoading = pathname === `/${category}/profile` ? (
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
      <div className="min-h-screen lg:flex">
        <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:shrink-0">
          <Sidebar links={links} wide={wide} />
        </div>
        {open && (
          <Dialog
            drawer
            label="Workspace navigation"
            onClose={() => setOpen(false)}
          >
            <Sidebar links={links} close={() => setOpen(false)} />
          </Dialog>
        )}
        <div className="min-w-0 flex-1">
          <main id="main" className={pageClass}>
            <button
              type="button"
              aria-label="Open navigation"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              className="mb-4 inline-flex size-11 items-center justify-center rounded-lg border border-border bg-surface hover:bg-tint lg:hidden"
            >
              <Menu size={21} />
            </button>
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
    </PortalProvider>
  );
}
