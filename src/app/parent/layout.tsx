"use client";

import { CalendarDays, LifeBuoy, LayoutGrid, MessageSquare, Receipt, UserRound, Users, WalletCards } from "lucide-react";
import Workspace from "@/components/workspace";
import type { SidebarArea, SidebarLink } from "@/components/sidebar";

const links: SidebarLink[] = [
  { href: "/parent/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/parent/children", label: "My children", icon: Users },
  { href: "/parent/communication", label: "Teacher chat", icon: MessageSquare },
  { href: "/parent/support", label: "School support", icon: LifeBuoy },
  { href: "/parent/fees", label: "Term fees", icon: Receipt },
  { href: "/parent/profile", label: "My profile", icon: UserRound },
  { href: "/parent/calendar", label: "Timetable and calendar", icon: CalendarDays },
];

const areas: SidebarArea[] = [
  { href: "/parent/dashboard", label: "Home", icon: LayoutGrid, links: [links[0]] },
  { href: "/parent/children", label: "Family", icon: Users, links: [links[1], links[2], links[3]] },
  { href: "/parent/fees", label: "Fees", icon: WalletCards, links: [links[4]] },
  { href: "/parent/profile", label: "Account", icon: UserRound, links: [links[5], links[6]] },
];

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Workspace category="parent" links={links} areas={areas} mobileNavigation wide>
      {children}
    </Workspace>
  );
}
