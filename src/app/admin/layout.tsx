"use client";

import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  LayoutGrid,
  ListChecks,
  Receipt,
  Settings,
  UserRound,
  Users,
  KeyRound,
} from "lucide-react";
import { useSelectedLayoutSegments } from "next/navigation";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";
import {
  RecoverySkeleton,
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
  {
    href: "/admin/students",
    label: "Students",
    icon: GraduationCap,
    requiredRoles: ["superadmin", "admissions"],
  },
  {
    href: "/admin/parents",
    label: "Parents",
    icon: Users,
    requiredRoles: ["superadmin", "admissions"],
  },
  {
    href: "/admin/admissions",
    label: "Admissions",
    icon: ClipboardList,
    requiredRoles: ["superadmin", "admissions"],
  },
  {
    href: "/admin/academics",
    label: "Academic structure",
    icon: BookOpen,
    requiredRoles: ["superadmin", "records"],
  },
  {
    href: "/admin/sessions",
    label: "Sessions and terms",
    icon: CalendarDays,
    requiredRoles: ["superadmin", "records"],
  },
  {
    href: "/admin/fees",
    label: "School fees",
    icon: Receipt,
    requiredRoles: ["superadmin", "finance"],
  },
  {
    href: "/admin/audit",
    label: "Audit logs",
    icon: ListChecks,
    requiredRole: "superadmin",
  },
  {
    href: "/admin/settings",
    label: "School details",
    icon: Settings,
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
  const [section] = useSelectedLayoutSegments();
  let pageLoading: React.ReactNode;

  if (section === "recovery") pageLoading = <RecoverySkeleton />;
  if (section === "staff" || section === "students" || section === "parents")
    pageLoading = <StaffDirectorySkeleton />;

  return (
    <Workspace category="admin" links={links} pageLoading={pageLoading} wide>
      {children}
    </Workspace>
  );
}
