"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Dialog from "@/components/dialog";
import { Plus, Search, ArrowUpRight, Users, X } from "lucide-react";
import {
  accountIdFields,
  api,
  buttonClass,
  inputClass,
  secondaryClass,
  roleLabel,
  type Account,
} from "@/lib/api";
import { usePortal } from "@/components/portal-context";
type Directory = {
  items: Account[];
  total: number;
  page: number;
  pageSize: number;
};
export default function Staff() {
  const { category: portal, account } = usePortal();
  const [category, setCategory] = useState<"teacher" | "admin">("teacher");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Directory | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invite, setInvite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const permitted = portal === "admin" && account.role === "superadmin";
  useEffect(() => {
    if (!permitted) return;
    let active = true;
    api<Directory>(
      `/api/admin/staff?category=${category}&status=${status}&q=${encodeURIComponent(search)}&page=${page}`,
    )
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [category, status, search, page, reload, permitted]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/admin/staff", {
        method: "POST",
        body: JSON.stringify({
          category,
          firstName: form.get("firstName"),
          lastName: form.get("lastName"),
          email: form.get("email"),
          ...(category === "admin" ? { role: form.get("role") } : {}),
        }),
      });
      setInvite(false);
      setNotice(
        "Staff account created. Invitation queued for Gmail delivery. Open the account to check delivery status.",
      );
      setReload((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!permitted)
    return (
      <p role="alert" className="rounded-lg border border-border p-6">
        Only the Super Admin can manage staff accounts.
      </p>
    );
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">
            People / Staff
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            The people behind your school.
          </h1>
          <p className="mt-3 text-sm text-muted">
            Invite your team, manage access and keep every account in good
            order.
          </p>
        </div>
        <button
          className={buttonClass}
          onClick={() => {
            setError("");
            setInvite(true);
          }}
        >
          <Plus size={18} /> Invite{" "}
          {category === "teacher" ? "teacher" : "administrator"}
        </button>
      </div>
      {notice && (
        <p
          role="status"
          className="mt-6 rounded-lg border border-border bg-tint p-4 text-sm"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}{" "}
          <button
            className="ml-2 underline"
            onClick={() => setReload((v) => v + 1)}
          >
            Retry
          </button>
        </p>
      )}
      <div
        role="tablist"
        aria-label="Staff category"
        className="mt-8 flex gap-7 border-b border-border"
      >
        {(["teacher", "admin"] as const).map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={category === value}
            onClick={() => {
              setData(null);
              setError("");
              setCategory(value);
              setPage(1);
            }}
            className={`min-h-12 border-b-2 pb-4 text-sm font-semibold ${category === value ? "border-primary text-primary" : "border-transparent text-muted"}`}
          >
            {value === "teacher" ? "Teachers" : "Administrators"}
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-xl border border-border bg-surface">
        <div className="flex flex-col justify-between gap-4 border-b border-border p-5 sm:flex-row">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setData(null);
              setError("");
              setSearch(query);
              setPage(1);
            }}
            className="flex w-full max-w-md gap-2"
          >
            <label className="relative flex-1">
              <span className="sr-only">Search staff</span>
              <Search size={17} className="absolute left-3 top-3 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={`${inputClass} pl-10`}
                placeholder="Search name or email"
              />
            </label>
            <button className={secondaryClass}>Search</button>
          </form>
          <label className="flex items-center gap-3 text-xs text-muted">
            Status
            <select
              aria-label="Filter by account status"
              className={`${inputClass} sm:w-40`}
              value={status}
              onChange={(e) => {
                setData(null);
                setError("");
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {["active", "pending", "suspended", "expelled"].map((s) => (
                <option key={s} value={s}>
                  {s[0].toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!data ? (
          <p role="status" className="p-10 text-center text-sm text-muted">
            {error ? "Directory unavailable." : "Loading staff directory…"}
          </p>
        ) : data.items.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users size={30} className="mx-auto mb-5 text-primary" />
            <h2 className="font-semibold">
              {search || status
                ? "No matching staff accounts"
                : `Your ${category === "teacher" ? "teaching" : "administration"} team starts here`}
            </h2>
            <p className="mt-3 text-sm text-muted">
              {search || status
                ? "Try a different name or status."
                : "Send your first invitation to bring a colleague into your school workspace."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background text-xs text-muted">
                <tr>
                  <th className="px-5 py-4 font-medium">Staff member</th>
                  <th className="px-5 py-4 font-medium">Staff ID</th>
                  <th className="px-5 py-4 font-medium">Role</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((person) => (
                  <tr
                    key={person._id}
                    className="border-b border-border last:border-0 hover:bg-background"
                  >
                    <td className="px-5 py-5">
                      <Link
                        href={`/admin/staff/${category}/${person._id}`}
                        className="font-semibold hover:text-primary"
                      >
                        {person.firstName} {person.lastName}
                      </Link>
                      <p className="mt-1 text-xs text-muted">{person.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-5 font-mono text-xs">
                      {person[accountIdFields[category]] ?? "Pending assignment"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-5 text-muted">
                      {roleLabel(person.role)}
                    </td>
                    <td className="px-5 py-5">
                      <span
                        className={`inline-flex rounded-md px-2.5 py-1 text-xs font-medium capitalize ${person.status === "active" ? "bg-emerald-50 text-emerald-800" : person.status === "pending" ? "bg-amber-50 text-amber-900" : "bg-tint text-primary"}`}
                      >
                        {person.status}
                      </span>
                    </td>
                    <td className="px-5 py-5">
                      <Link
                        href={`/admin/staff/${category}/${person._id}`}
                        aria-label={`View ${person.firstName} ${person.lastName}`}
                        className="inline-flex p-3 text-primary"
                      >
                        <ArrowUpRight size={18} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <div className="flex items-center justify-between gap-3 border-t border-border p-5 text-xs text-muted">
            <span>
              {data.total} staff {data.total === 1 ? "member" : "members"}
            </span>
            <div className="flex items-center gap-3">
              <button
                disabled={page === 1}
                className={secondaryClass}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span>
                {page} / {Math.max(1, Math.ceil(data.total / 20))}
              </span>
              <button
                disabled={page * 20 >= data.total}
                className={secondaryClass}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {invite && (
        <Dialog label="Invite staff member" onClose={() => setInvite(false)}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-primary">
                Grow your team
              </p>
              <h2 id="invite-heading" className="mt-2 text-xl font-bold">
                Invite a{" "}
                {category === "teacher" ? "teacher" : "school administrator"}
              </h2>
            </div>
            <button
              onClick={() => setInvite(false)}
              aria-label="Close invitation form"
              className="p-2"
            >
              <X size={18} />
            </button>
          </div>
          <p className="my-5 text-sm leading-6 text-muted">
            They’ll receive a secure email invitation to set their password
            {category === "teacher"
              ? " and complete their profile with a photo"
              : ""}
            .
          </p>
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                First name
                <input
                  autoFocus
                  name="firstName"
                  required
                  maxLength={100}
                  className={`mt-2 ${inputClass}`}
                />
              </label>
              <label className="block text-sm font-medium">
                Last name
                <input
                  name="lastName"
                  required
                  maxLength={100}
                  className={`mt-2 ${inputClass}`}
                />
              </label>
            </div>
            <label className="block text-sm font-medium">
              Email address
              <input
                name="email"
                type="email"
                required
                className={`mt-2 ${inputClass}`}
              />
            </label>
            {category === "admin" && (
              <label className="block text-sm font-medium">
                Administrator role
                <select name="role" required className={`mt-2 ${inputClass}`}>
                  {["admissions", "records", "finance", "superadmin"].map(
                    (role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ),
                  )}
                </select>
              </label>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-5">
              <button
                type="button"
                className={secondaryClass}
                onClick={() => setInvite(false)}
              >
                Cancel
              </button>
              <button disabled={busy} className={buttonClass}>
                {busy ? "Creating invitation…" : "Send invitation"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
