"use client";

import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  LayoutGrid,
  ListChecks,
  Receipt,
  Settings,
  UserRound,
  Users,
  KeyRound,
  FolderKanban,
  ArrowLeftRight,
  LifeBuoy,
  BellRing,
  CalendarCheck,
  CalendarRange,
  ScanEye,
} from "lucide-react";
import { useSelectedLayoutSegments } from "next/navigation";
import Workspace from "@/components/workspace";
import type { SidebarArea, SidebarLink } from "@/components/sidebar";
import {
  RecoverySkeleton,
  StaffDirectorySkeleton,
} from "@/components/portal-pages/skeletons";

const links: SidebarLink[] = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/admin/calendar", label: "Timetable and calendar", icon: CalendarRange },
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
    href: "/admin/reports",
    label: "Report cards",
    icon: FileText,
    requiredRoles: ["superadmin", "records"],
  },
  { href: "/admin/academic-oversight", label: "Score oversight", icon: ScanEye, requiredRoles: ["superadmin", "records"] },
  { href: "/admin/academic-records", label: "Academic records", icon: GraduationCap, requiredRoles: ["superadmin", "records"] },
  {
    href: "/admin/fees/assessments",
    label: "Student fee assessments",
    icon: Receipt,
    requiredRoles: ["superadmin", "finance"],
  },
  {
    href: "/admin/transactions",
    label: "Transactions",
    icon: ArrowLeftRight,
    requiredRoles: ["superadmin", "finance"],
  },
  { href: "/admin/support", label: "Parent support", icon: LifeBuoy },
  { href: "/admin/notifications", label: "Notifications", icon: BellRing, requiredRoles: ["superadmin", "admissions", "records"] },
  { href: "/admin/attendance", label: "Attendance", icon: CalendarCheck, requiredRoles: ["superadmin", "admissions", "records"] },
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

const areas: SidebarArea[] = [
  { href: "/admin/dashboard", label: "Home", icon: LayoutGrid, links: [links[0], links[1]] },
  { href: "/admin/staff", label: "People", icon: Users, links: links.slice(2, 5) },
  {
    href: "/admin/academics",
    label: "Academics",
    icon: BookOpen,
    links: links.slice(5, 10),
  },
  {
    href: "/admin/fees/assessments",
    label: "Finance",
    icon: Receipt,
    links: links.slice(10, 12),
  },
  {
    href: "/admin/support",
    label: "Engagement",
    icon: LifeBuoy,
    links: links.slice(12, 15),
  },
  {
    href: "/admin/audit",
    label: "Administration",
    icon: FolderKanban,
    links: links.slice(15),
  },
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
    <Workspace category="admin" links={links} areas={areas} pageLoading={pageLoading} wide>
      {children}
    </Workspace>
  );
}
