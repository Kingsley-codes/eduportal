"use client";

import Link from "next/link";
import { useResource } from "./shared";
import { isRecentLinkRequest } from "@/lib/family-links";

type Child = { _id: string; firstName: string; lastName: string; StudentID?: string; studentID?: string };
type Family = { requests?: { status: "pending" | "approved" | "rejected"; requestedAt?: string; reviewedAt?: string; child?: Child | null }[] };

export default function ParentLinkStatus() {
  const family = useResource<Family>("/api/parent/children", true);
  const requests = family.data?.requests?.filter(isRecentLinkRequest) ?? [];
  if (!requests.length) return null;
  return <section className="my-6 rounded-xl border border-border bg-surface p-5">
    <h2 className="font-semibold">Student link requests</h2>
    <ul className="mt-3 divide-y divide-border">{requests.map((request, index) => <li key={`${request.child?._id ?? "unknown"}/${index}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
      <span><span className="font-medium">{request.child ? `${request.child.firstName} ${request.child.lastName}` : "Student details unavailable"}</span>{request.child && <span className="ml-2 text-muted">ID: {request.child.StudentID ?? request.child.studentID ?? "—"}</span>}</span>
      <span className={`rounded-full px-2 py-1 text-xs capitalize ${request.status === "rejected" ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" : "bg-primary/10 text-primary"}`}>{request.status === "rejected" ? "Rejected" : "Pending review"}</span>
    </li>)}</ul>
    <Link href="/parent/children" className="mt-2 inline-flex text-sm font-semibold text-primary underline">Manage linked children</Link>
  </section>;
}
