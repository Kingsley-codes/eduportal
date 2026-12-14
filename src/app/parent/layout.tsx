"use client";

import { LayoutGrid, UserRound } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/parent/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/parent/profile", label: "My profile", icon: UserRound },
];

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Workspace category="parent" links={links} mobileNavigation>
      {children}
    </Workspace>
  );
}
