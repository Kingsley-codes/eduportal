"use client";

import { BookOpen, CalendarDays, ClipboardList, LayoutGrid, Receipt, UserRound, WalletCards, ChartNoAxesColumn } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarArea, SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/student/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/student/fees", label: "Term fees", icon: Receipt },
  { href: "/student/subjects", label: "Subjects", icon: BookOpen },
  { href: "/student/coursework", label: "Coursework", icon: ClipboardList },
  { href: "/student/records", label: "Attendance and results", icon: ChartNoAxesColumn },
  { href: "/student/calendar", label: "Timetable and calendar", icon: CalendarDays },
  { href: "/student/profile", label: "My profile", icon: UserRound },
];

const areas: SidebarArea[] = [
  { href: "/student/dashboard", label: "Home", icon: LayoutGrid, links: [links[0]] },
  { href: "/student/subjects", label: "Learning", icon: BookOpen, links: links.slice(2, 5) },
  { href: "/student/fees", label: "Fees", icon: WalletCards, links: [links[1]] },
  { href: "/student/profile", label: "Account", icon: UserRound, links: [links[5], links[6]] },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Workspace category="student" links={links} areas={areas} mobileNavigation wide>
      {children}
    </Workspace>
  );
}
