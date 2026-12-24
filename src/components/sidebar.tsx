"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  LayoutGrid,
  Users,
  LogOut,
  ArrowUpRight,
  PanelLeftClose,
  type LucideIcon,
} from "lucide-react";
import { roleLabel } from "@/lib/api";
import { usePortal } from "./portal-context";
import ThemeToggle from "./theme-toggle";
import { SchoolLogo } from "./school-brand";

export type SidebarLink = {
  href: string;
  label: string;
  icon: LucideIcon;
  requiredRole?: string;
  requiredRoles?: readonly string[];
};

export default function Sidebar({
  links,
  wide,
  close,
  footer,
  confirmNavigation,
}: {
  links: SidebarLink[];
  wide?: boolean;
  close?: () => void;
  footer?: ReactNode;
  confirmNavigation?: (href: string) => boolean;
}) {
  const { category, account, school, logout } = usePortal();
  const pathname = usePathname();
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const visibleLinks = links.filter(
    ({ requiredRole, requiredRoles }) =>
      (!requiredRole || requiredRole === account.role) &&
      (!requiredRoles || requiredRoles.includes(account.role ?? "")),
  );

  async function signOut() {
    if (confirmNavigation?.(`/${category}/login`) === false) return;
    setError("");
    setSigningOut(true);
    try {
      await logout();
    } catch (error) {
      setError((error as Error).message);
      setSigningOut(false);
    }
  }

  return (
    <div className="flex h-full">
      {wide && (
        <div className="hidden w-16 flex-col items-center gap-6 bg-[#2C101D] py-6 text-[#FCF9F5] xl:flex">
          <span className="flex size-9 items-center justify-center rounded-lg border border-white/25 text-sm font-bold">
            {school?.name.slice(0, 1) ?? "E"}
          </span>
          <LayoutGrid size={20} />
          <span className="h-px w-6 bg-white/20" />
          <Users size={20} />
        </div>
      )}
      <div className="flex w-60 flex-col overflow-y-auto border-r border-border bg-surface">
        <div className="flex min-h-24 items-center justify-between border-b border-border px-6">
          <div>
            <p className="flex items-center gap-2 text-lg font-bold tracking-tight text-primary">
              <SchoolLogo url={school?.logoUrl} />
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
          {visibleLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                onNavigate={(event) => {
                  if (confirmNavigation?.(href) === false) {
                    event.preventDefault();
                    return;
                  }
                  close?.();
                }}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 text-sm ${active ? "bg-tint font-semibold text-primary" : "text-muted hover:bg-background hover:text-foreground"}`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto p-6">
          {footer && <div className="mb-4">{footer}</div>}
          <Link
            href="/"
            onNavigate={(event) => {
              if (confirmNavigation?.("/") === false) event.preventDefault();
            }}
            className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-primary"
          >
            School homepage <ArrowUpRight size={14} />
          </Link>
          <div className="border-t border-border pt-4">
            <p className="break-words text-sm font-semibold">
              {account.firstName} {account.lastName}
            </p>
            <p className="mt-1 text-xs capitalize text-muted">
              {category === "admin" ? roleLabel(account.role) : category}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={signingOut}
                onClick={signOut}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-border px-2 text-sm font-medium hover:bg-tint disabled:opacity-50"
              >
                <LogOut size={16} /> {signingOut ? "Signing out…" : "Sign out"}
              </button>
              <ThemeToggle />
            </div>
            {error && (
              <p role="alert" className="mt-3 text-xs text-foreground">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
