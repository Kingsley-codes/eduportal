"use client";

import { BookOpen, ClipboardList, LayoutGrid, Receipt, UserRound } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/student/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/student/fees", label: "Term fees", icon: Receipt },
  { href: "/student/subjects", label: "Subjects", icon: BookOpen },
  { href: "/student/coursework", label: "Coursework", icon: ClipboardList },
  { href: "/student/profile", label: "My profile", icon: UserRound },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Workspace category="student" links={links} mobileNavigation>
      {children}
    </Workspace>
  );
}
