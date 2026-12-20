"use client";
import { useEffect, useId, useRef, useState } from "react";
import Dialog from "@/components/dialog";
import { EllipsisVertical, Plus, Search, Users, X } from "lucide-react";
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
import Skeleton from "@/components/skeleton";
import { StaffRowsSkeleton } from "@/components/portal-pages/skeletons";
import StaffDetailsDialog from "./staff-details-dialog";
import {
  isStatusActionAvailable,
  statusActions,
  type StaffCategory,
  type StaffStatusAction,
} from "./staff-detail";
import StaffStatus from "./staff-status";

type Directory = {
  items: Account[];
  total: number;
  page: number;
  pageSize: number;
};

function StaffActions({
  person,
  onView,
}: {
  person: Account;
  onView: (action?: StaffStatusAction) => void;
}) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const name = `${person.firstName} ${person.lastName}`;
  const optionClass =
    "block min-h-9 w-full rounded-md px-3 py-2 text-left text-sm enabled:hover:bg-tint disabled:cursor-not-allowed disabled:opacity-50";

  function placeMenu() {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu || CSS.supports("top", "anchor(bottom)")) return;

    const anchor = trigger.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const openAbove = clientHeight - anchor.bottom < 168 && anchor.top >= 168;

    menu.style.right = `clamp(0.5rem, ${clientWidth - anchor.right}px, calc(100% - 10rem - 0.5rem))`;
    menu.style.top = openAbove ? "auto" : `${anchor.bottom}px`;
    menu.style.bottom = openAbove ? `${clientHeight - anchor.top}px` : "auto";
  }

  function closeMenu() {
    menuRef.current?.hidePopover();
    triggerRef.current?.focus();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Actions for ${name}`}
        popoverTarget={menuId}
        onClick={placeMenu}
        className="inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-tint hover:text-foreground"
      >
        <EllipsisVertical size={19} aria-hidden="true" />
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="group"
        aria-label={`Staff actions for ${name}`}
        className="staff-actions-popover fixed inset-auto mx-0 my-1 w-40 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-surface p-1 text-foreground shadow-lg"
      >
        <button
          type="button"
          aria-haspopup="dialog"
          className={`${optionClass} font-semibold text-primary`}
          onClick={() => {
            closeMenu();
            onView();
          }}
        >
          View details
        </button>
        {statusActions.map((action) => (
          <button
            key={action.status}
            type="button"
            aria-haspopup="dialog"
            disabled={!isStatusActionAvailable(person.status, action.status)}
            className={optionClass}
            onClick={() => {
              closeMenu();
              onView(action);
            }}
          >
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
}

export default function Staff() {
  const { category: portal, account } = usePortal();
  const [category, setCategory] = useState<StaffCategory>("teacher");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Directory | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invite, setInvite] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [selectedStaff, setSelectedStaff] = useState<{
    person: Account;
    action?: StaffStatusAction;
  } | null>(null);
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
    setInviteError("");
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
        "Staff account created. Invitation queued for Gmail delivery. View details to check delivery status.",
      );
      setData(null);
      setError("");
      setReload((v) => v + 1);
    } catch (e) {
      setInviteError((e as Error).message);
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
          <h1 className="text-3xl font-bold tracking-tight">Staff directory</h1>
          <p className="mt-3 text-sm text-muted">
            Invite teachers and administrators and review their account access.
          </p>
        </div>
        <button
          className={buttonClass}
          onClick={() => {
            setInviteError("");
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
            onClick={() => {
              setError("");
              setReload((v) => v + 1);
            }}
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
              if (category === value) return;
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
              if (query === search && page === 1) return;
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
              {["active", "pending", "suspended", "expelled", "resigned"].map(
                (s) => (
                  <option key={s} value={s}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </option>
                ),
              )}
            </select>
          </label>
        </div>
        {!data && error ? (
          <p className="p-10 text-center text-sm text-muted">
            Directory unavailable.
          </p>
        ) : data?.items.length === 0 ? (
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
            {!data && (
              <p role="status" className="sr-only">
                Loading staff directory
              </p>
            )}
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-background text-xs text-muted">
                <tr>
                  <th className="px-5 py-4 font-medium">Staff member</th>
                  <th className="px-5 py-4 font-medium">Staff ID</th>
                  <th className="px-5 py-4 font-medium">Role</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th
                    scope="col"
                    className="w-px px-5 py-4 text-center font-medium"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              {!data ? (
                <StaffRowsSkeleton />
              ) : (
                <tbody>
                  {data.items.map((person) => (
                    <tr
                      key={person._id}
                      className="border-b border-border last:border-0 hover:bg-background"
                    >
                      <td className="px-5 py-5">
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          onClick={() => setSelectedStaff({ person })}
                          className="text-left font-semibold hover:text-primary"
                        >
                          {person.firstName} {person.lastName}
                        </button>
                        <p className="mt-1 text-xs text-muted">
                          {person.email}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 font-mono text-xs">
                        {person[accountIdFields[category]] ??
                          "Pending assignment"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-5 text-muted">
                        {roleLabel(person.role)}
                      </td>
                      <td className="px-5 py-5">
                        <StaffStatus status={person.status} />
                      </td>
                      <td className="px-5 py-5 text-center">
                        <StaffActions
                          person={person}
                          onView={(action) =>
                            setSelectedStaff({ person, action })
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        )}
        {data ? (
          <div className="flex items-center justify-between gap-3 border-t border-border p-5 text-xs text-muted">
            <span>
              {data.total} staff {data.total === 1 ? "member" : "members"}
            </span>
            <div className="flex items-center gap-3">
              <button
                disabled={page === 1}
                className={secondaryClass}
                onClick={() => {
                  setData(null);
                  setPage((p) => p - 1);
                }}
              >
                Previous
              </button>
              <span>
                {page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}
              </span>
              <button
                disabled={page * data.pageSize >= data.total}
                className={secondaryClass}
                onClick={() => {
                  setData(null);
                  setPage((p) => p + 1);
                }}
              >
                Next
              </button>
            </div>
          </div>
        ) : (
          !error && (
            <div
              aria-hidden="true"
              className="flex items-center justify-between gap-3 border-t border-border p-5"
            >
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-11 w-44 max-w-[55%] rounded-lg" />
            </div>
          )
        )}
      </div>
      {selectedStaff && (
        <StaffDetailsDialog
          key={`${category}/${selectedStaff.person._id}`}
          person={selectedStaff.person}
          initialAction={selectedStaff.action}
          category={category}
          onClose={() => setSelectedStaff(null)}
          onStatusChange={() => setReload((value) => value + 1)}
        />
      )}
      {invite && (
        <Dialog label="Invite staff member" onClose={() => setInvite(false)}>
          <div className="flex items-start justify-between">
            <h2 className="text-xl font-bold">
              Invite a{" "}
              {category === "teacher" ? "teacher" : "school administrator"}
            </h2>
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
            {inviteError && (
              <p role="alert" className="text-sm text-red-700">
                {inviteError}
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
