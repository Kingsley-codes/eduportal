"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Users,
  KeyRound,
  UserRound,
  CheckCircle2,
} from "lucide-react";
import { usePortal } from "@/components/portal-context";
import { roleLabel } from "@/lib/api";
export default function Dashboard() {
  const { account, category, school } = usePortal();
  const links = [
    ...(category === "admin" && account.role === "superadmin"
      ? [
          {
            href: "/admin/staff",
            title: "Manage your staff",
            description:
              "Invite teachers and administrators, manage roles and review account status.",
            icon: Users,
          },
        ]
      : []),
    ...(category === "admin"
      ? [
          {
            href: "/admin/recovery",
            title: "Help someone sign in",
            description:
              "Send a secure password reset link to a school account through Gmail.",
            icon: KeyRound,
          },
        ]
      : []),
    ...(category === "parent"
      ? [{
          href: "/parent/children",
          title: "My children",
          description: "View linked children or request a new link.",
          icon: Users,
        }]
      : []),
    ...(category === "teacher" ? [{
      href: "/teacher/assignments",
      title: "Open your teaching workspace",
      description: "Switch between your assigned classes and subjects, view rosters, and manage attendance.",
      icon: BookOpen,
    }] : []),
    {
      href: `/${category}/profile`,
      title: "Your school profile",
      description: "Review your account details and access status.",
      icon: UserRound,
    },
  ];
  return (
    <>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[.18em] text-primary">
        {school?.name ?? "Your school"} / Overview
      </p>
      <h1 className="text-3xl font-bold tracking-tight">
        Welcome, {account.firstName}.
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        {category === "admin"
          ? "A clear view of your school workspace. Start with the people who make it possible."
          : "Your school community, all in one place. Your account is ready."}
      </p>
      <section className="my-8 flex flex-col justify-between gap-6 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs uppercase tracking-[.14em] text-muted">
            Your access
          </p>
          <h2 className="mt-2 text-xl font-semibold">
            {category === "admin"
              ? roleLabel(account.role)
              : `${category[0].toUpperCase()}${category.slice(1)} workspace`}
          </h2>
          <p className="mt-2 text-sm text-muted">{account.email}</p>
        </div>
        <span className="flex items-center gap-2 text-sm font-medium text-primary">
          <CheckCircle2 size={18} /> Active school account
        </span>
      </section>
      <h2 className="mb-5 text-lg font-semibold">Your workspace</h2>
      <div className="grid gap-5 md:grid-cols-2">
        {links.map(({ href, title, description, icon: Icon }) => (
          <Link
            href={href}
            key={href}
            className="group rounded-xl border border-border bg-surface p-6 hover:border-primary"
          >
            <div className="mb-6 flex justify-between text-primary">
              <Icon size={24} />
              <ArrowUpRight size={20} />
            </div>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted">
              {description}
            </p>
          </Link>
        ))}
      </div>
      {category !== "admin" && (
        <div className="mt-8 border-l-2 border-primary pl-5">
          <h2 className="text-sm font-semibold">
            More of your school day, coming together.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Contact your school for current academic records and class information.
          </p>
        </div>
      )}
    </>
  );
}
