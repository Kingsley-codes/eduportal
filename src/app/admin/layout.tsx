"use client";

import { LayoutGrid, UserRound, Users, KeyRound } from "lucide-react";
import { useSelectedLayoutSegments } from "next/navigation";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";
import {
  RecoverySkeleton,
  StaffAccountSkeleton,
  StaffDirectorySkeleton,
} from "@/components/portal-pages/skeletons";

const links: SidebarLink[] = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutGrid },
  {
    href: "/admin/staff",
    label: "Staff directory",
    icon: Users,
    requiredRole: "superadmin",
  },
  { href: "/admin/recovery", label: "Account recovery", icon: KeyRound },
  { href: "/admin/profile", label: "My profile", icon: UserRound },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [section, staffCategory] = useSelectedLayoutSegments();
  let pageLoading: React.ReactNode;

  if (section === "recovery") pageLoading = <RecoverySkeleton />;
  if (section === "staff") {
    pageLoading = staffCategory ? (
      <StaffAccountSkeleton includeBackLink />
    ) : (
      <StaffDirectorySkeleton />
    );
  }

  return (
    <Workspace category="admin" links={links} pageLoading={pageLoading} wide>
      {children}
    </Workspace>
  );
}
