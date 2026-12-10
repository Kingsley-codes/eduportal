"use client";
import { use, useState } from "react";
import { notFound } from "next/navigation";
import { Menu, LogOut } from "lucide-react";
import PortalProvider, { usePortal } from "@/components/portal-context";
import Sidebar from "@/components/sidebar";
import Dialog from "@/components/dialog";
import ThemeToggle from "@/components/theme-toggle";
import { roleLabel, type Category } from "@/lib/api";
function Workspace({ children }: { children: React.ReactNode }) {
  const { account, category, logout } = usePortal();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="min-h-screen lg:flex">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">
        <Sidebar />
      </div>
      {open && (
        <Dialog
          drawer
          label="Workspace navigation"
          onClose={() => setOpen(false)}
        >
          <Sidebar close={() => setOpen(false)} />
        </Dialog>
      )}
      <div
        className={`min-w-0 flex-1 lg:pl-60 ${category === "admin" || category === "teacher" ? "xl:pl-76" : ""}`}
      >
        <header className="flex min-h-20 items-center justify-between gap-4 border-b border-border bg-surface px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
              className="p-2 lg:hidden"
            >
              <Menu size={21} />
            </button>
            <p className="text-sm text-muted">
              Workspace <span className="mx-2 text-border">/</span>
              <span className="font-medium capitalize text-foreground">
                {category === "admin" ? roleLabel(account.role) : category}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">
                {account.firstName} {account.lastName}
              </p>
              <p className="text-xs text-muted">
                {category === "admin"
                  ? roleLabel(account.role)
                  : "School account"}
              </p>
            </div>
            <button
              aria-label="Sign out"
              title="Sign out"
              className="rounded-lg border border-border p-3 hover:bg-tint"
              onClick={() => logout().catch((e) => setError(e.message))}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        {error && (
          <p role="alert" className="px-8 py-3 text-red-700">
            {error}
          </p>
        )}
        <main id="main" className="mx-auto max-w-7xl p-4 pb-24 sm:p-6 lg:p-8">
          {children}
        </main>
        {(category === "parent" || category === "student") && (
          <nav
            aria-label="Mobile navigation"
            className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-border bg-surface p-3 lg:hidden"
          >
            <a
              href={`/${category}/dashboard`}
              className="p-3 text-sm font-semibold text-primary"
            >
              Home
            </a>
            <a
              href={`/${category}/profile`}
              className="p-3 text-sm font-semibold text-primary"
            >
              My profile
            </a>
          </nav>
        )}
      </div>
    </div>
  );
}
export default function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ portal: string }>;
}) {
  const { portal } = use(params);
  if (!["admin", "teacher", "parent", "student"].includes(portal)) notFound();
  return (
    <PortalProvider category={portal as Category}>
      <Workspace>{children}</Workspace>
    </PortalProvider>
  );
}
