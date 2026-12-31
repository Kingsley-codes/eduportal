"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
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

export type SidebarArea = {
  href: string;
  label: string;
  icon: LucideIcon;
  links: SidebarLink[];
};

export default function Sidebar({
  links,
  areas,
  wide,
  close,
  footer,
  confirmNavigation,
}: {
  links: SidebarLink[];
  areas?: SidebarArea[];
  wide?: boolean;
  close?: () => void;
  footer?: ReactNode;
  confirmNavigation?: (href: string) => boolean;
}) {
  const { category, account, school, logout } = usePortal();
  const pathname = usePathname();
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [expandedAreas, setExpandedAreas] = useState<string[]>([]);
  const visibleLinks = links.filter(
    ({ requiredRole, requiredRoles }) =>
      (!requiredRole || requiredRole === account.role) &&
      (!requiredRoles || requiredRoles.includes(account.role ?? "")),
  );
  const activeArea = areas?.find((area) =>
    area.links.some(({ href }) =>
      visibleLinks.some((link) => link.href === href) &&
      (pathname === href || pathname.startsWith(`${href}/`)),
    ),
  );
  const areaLinks = activeArea
    ? visibleLinks.filter(({ href }) => activeArea.links.some((item) => item.href === href))
    : visibleLinks;

  useEffect(() => {
    if (activeArea && close) {
      setExpandedAreas((current) => current.includes(activeArea.href) ? current : [...current, activeArea.href]);
    }
  }, [activeArea?.href, close]);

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
      {wide && areas && (
        <div className="hidden w-16 flex-col items-center gap-6 bg-[#2C101D] py-6 text-[#FCF9F5] xl:flex">
          <Link
            href={areas[0]?.href ?? `/${category}/dashboard`}
            aria-label={`${school?.name ?? "School"} home`}
            onNavigate={(event) => {
              const href = areas[0]?.href ?? `/${category}/dashboard`;
              if (confirmNavigation?.(href) === false) event.preventDefault();
              else close?.();
            }}
            className="flex size-9 items-center justify-center rounded-lg border border-white/25 text-sm font-bold"
          >
            {school?.name.slice(0, 1) ?? "E"}
          </Link>
          {areas.map(({ href, label, icon: Icon }) => {
            const active = activeArea?.href === href;
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                title={label}
                onNavigate={(event) => {
                  if (confirmNavigation?.(href) === false) event.preventDefault();
                  else close?.();
                }}
                className={`flex size-10 items-center justify-center rounded-lg transition-colors ${active ? "bg-white/20 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}`}
              >
                <Icon size={19} />
              </Link>
            );
          })}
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
          {activeArea?.label ?? "Workspace"}
        </p>
        {wide && areas && (
          <nav aria-label="Workspace areas" className="mb-3 flex gap-1 overflow-x-auto px-3 xl:hidden">
            {areas.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={activeArea?.href === href ? "page" : undefined}
                onNavigate={(event) => {
                  if (confirmNavigation?.(href) === false) event.preventDefault();
                  else close?.();
                }}
                className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-medium ${activeArea?.href === href ? "bg-tint text-primary" : "text-muted hover:bg-background"}`}
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </nav>
        )}
        {close && areas ? (
          <nav aria-label="Workspace navigation" className="space-y-2 px-3 pb-4">
            {areas.map((area) => {
              const groupLinks = visibleLinks.filter(({ href }) => area.links.some((item) => item.href === href));
              if (!groupLinks.length) return null;
              const expanded = expandedAreas.includes(area.href);
              const AreaIcon = area.icon;
              return (
                <section key={area.href} className="overflow-hidden rounded-lg border border-border">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedAreas((current) => expanded ? current.filter((href) => href !== area.href) : [...current, area.href])}
                    className="flex min-h-11 w-full items-center gap-3 px-3 text-left text-sm font-semibold hover:bg-background"
                  >
                    <AreaIcon size={17} className="text-primary" />
                    <span className="flex-1">{area.label}</span>
                    <span aria-hidden="true" className="text-muted">{expanded ? "−" : "+"}</span>
                  </button>
                  {expanded && <div className="space-y-1 border-t border-border p-2">{groupLinks.map((link) => {
                    const Icon = link.icon;
                    const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
                    return <Link key={link.href} href={link.href} onNavigate={(event) => {
                      if (confirmNavigation?.(link.href) === false) event.preventDefault();
                      else close();
                    }} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm ${active ? "bg-tint font-semibold text-primary" : "text-muted hover:bg-background hover:text-foreground"}`}>
                      <Icon size={17} />{link.label}
                    </Link>;
                  })}</div>}
                </section>
              );
            })}
          </nav>
        ) : (
        <nav aria-label="Workspace navigation" className="space-y-1 px-3">
          {areaLinks.map(({ href, label, icon: Icon }) => {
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
        )}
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
