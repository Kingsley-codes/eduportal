"use client";

import { LayoutGrid, MessageSquare, Receipt, UserRound, Users } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/parent/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/parent/children", label: "My children", icon: Users },
  { href: "/parent/communication", label: "Communication", icon: MessageSquare },
  { href: "/parent/fees", label: "Term fees", icon: Receipt },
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
