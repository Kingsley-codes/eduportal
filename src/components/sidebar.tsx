"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Users,
  UserRound,
  KeyRound,
  ArrowUpRight,
  PanelLeftClose,
} from "lucide-react";
import { usePortal } from "./portal-context";
export default function Sidebar({ close }: { close?: () => void }) {
  const { category, account, school } = usePortal();
  const pathname = usePathname();
  const links = [
    { href: `/${category}/dashboard`, label: "Overview", icon: LayoutGrid },
    ...(category === "admin" && account.role === "superadmin"
      ? [{ href: "/admin/staff", label: "Staff directory", icon: Users }]
      : []),
    ...(category === "admin"
      ? [{ href: "/admin/recovery", label: "Account recovery", icon: KeyRound }]
      : []),
    { href: `/${category}/profile`, label: "My profile", icon: UserRound },
  ];
  return (
    <div className="flex h-full">
      {(category === "admin" || category === "teacher") && (
        <div className="hidden w-16 flex-col items-center gap-6 bg-[#2C101D] py-6 text-[#FCF9F5] xl:flex">
          <span className="flex size-9 items-center justify-center rounded-lg border border-white/25 text-sm font-bold">
            {school?.name.slice(0, 1) ?? "E"}
          </span>
          <LayoutGrid size={20} />
          <span className="h-px w-6 bg-white/20" />
          <Users size={20} />
        </div>
      )}
      <div className="flex w-60 flex-col border-r border-border bg-surface">
        <div className="flex min-h-24 items-center justify-between border-b border-border px-6">
          <div>
            <p className="text-lg font-bold tracking-tight text-primary">
              {school?.name ?? "EduPortal"}
            </p>
            <p className="mt-1 text-[11px] uppercase tracking-[.16em] text-muted">
              {category === "admin"
                ? "Administration"
                : `${category} workspace`}
            </p>
          </div>
          {close && (
            <button
              onClick={close}
              aria-label="Close navigation"
              className="p-2 lg:hidden"
            >
              <PanelLeftClose size={20} />
            </button>
          )}
        </div>
        <p className="px-6 pb-3 pt-7 text-[10px] font-semibold uppercase tracking-[.18em] text-muted">
          Workspace
        </p>
        <nav aria-label="Workspace navigation" className="space-y-1 px-3">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={close}
              aria-current={
                pathname === href ||
                (href.endsWith("staff") && pathname.includes("/staff/"))
                  ? "page"
                  : undefined
              }
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm ${pathname === href || (href.endsWith("staff") && pathname.includes("/staff/")) ? "bg-tint font-semibold text-primary" : "text-muted hover:bg-background hover:text-foreground"}`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto p-6">
          <div className="border-t border-border pt-5">
            <p className="text-xs font-medium">Here to help you thrive.</p>
            <p className="mt-2 text-xs leading-5 text-muted">
              For support, contact your school administrator.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-primary"
            >
              School homepage <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
