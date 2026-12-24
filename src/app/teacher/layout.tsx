"use client";

import { BookOpen, LayoutGrid, UserRound } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/teacher/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/teacher/assignments", label: "Teaching workspace", icon: BookOpen },
  { href: "/teacher/profile", label: "My profile", icon: UserRound },
];

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Workspace category="teacher" links={links} wide>
      {children}
    </Workspace>
  );
}
