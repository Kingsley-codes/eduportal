"use client";

import { LayoutGrid, UserRound } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/student/dashboard", label: "Overview", icon: LayoutGrid },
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
