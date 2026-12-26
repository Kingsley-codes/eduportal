"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useEffect, useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import { usePortal } from "@/components/portal-context";
import AccountStatusDialog from "@/components/operations/account-status-dialog";
import { StaffRowsSkeleton } from "@/components/portal-pages/skeletons";
import StaffStatus from "@/app/admin/staff/staff-status";
import {
  PersonName,
  RecordRow,
  recordReference,
} from "@/components/operations/record-table";
import {
  Feedback,
  useResource,
  type Catalog,
} from "@/components/operations/shared";
import {
  isStatusActionAvailable,
  statusActions,
  type StaffStatusAction,
} from "@/app/admin/staff/staff-detail";
import {
  accountIdFields,
  api,
  buttonClass,
  inputClass,
  secondaryClass,
} from "@/lib/api";
import FamilyDetails from "./details";
import Invitation from "./invitation";
import StudentPlacement from "./student-placement";
import type { Directory, FamilyAccount, FamilyCategory } from "./types";

export default function FamilyDirectory({
  category,
}: {
  category: FamilyCategory;
}) {
  const { account } = usePortal();
  const permitted =
    account.role === "admissions" || account.role === "superadmin";
  const parents = category === "parent";
  const title = parents ? "Parents" : "Students";
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [classFilter, setClassFilter] = useState({
    levelId: "",
    armId: "",
    departmentId: "",
  });
  const { levelId, armId, departmentId } = classFilter;
  const catalog = useResource<Catalog>(
    permitted && !parents ? "/api/admin/academics" : null,
  );
  const level = catalog.data?.levels.find((item) => item._id === levelId);
  const arms =
    catalog.data?.arms.filter((item) => item.levelId === levelId) ?? [];
  const departments =
    catalog.data?.departments.filter((item) =>
      item.levelIds.includes(levelId),
    ) ?? [];
  const [pending, setPending] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<Directory>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [inviting, setInviting] = useState(false);
  const [needsPlacement, setNeedsPlacement] = useState(false);
  const [selected, setSelected] = useState<{
    person: FamilyAccount;
    action?: StaffStatusAction;
  }>();

  useEffect(() => {
    if (!permitted) return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      q: search,
      status,
      page: String(page),
      pageSize: String(pageSize),
      pending: String(pending),
      ...(levelId && { levelId }),
      ...(armId && { armId }),
      ...(departmentId && { departmentId }),
    });
    api<Directory>(`/api/admin/${category}s?${query}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [
    category,
    page,
    pageSize,
    pending,
    permitted,
    search,
    status,
    attempt,
    levelId,
    armId,
    departmentId,
  ]);

  function reload() {
    setError("");
    setData(undefined);
    setAttempt((value) => value + 1);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(draft.trim());
    setPage(1);
    reload();
  }

  function filterClass(value: typeof classFilter) {
    setClassFilter(value);
    setPage(1);
    reload();
  }

  if (!permitted)
    return (
      <p role="alert" className="rounded-xl border border-border p-5">
        This directory is available to Super Admins and Admissions Admins.
      </p>
    );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">
            {parents
              ? "Manage parent accounts and review child link requests."
              : "Invite students and manage their school accounts."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInviting(true)}
          className={buttonClass}
        >
          <Plus size={18} /> Invite {category}
        </button>
      </header>
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface p-3 text-sm text-primary"
        >
          {notice}
        </p>
      )}
      {!parents && (
        <div
          role="group"
          aria-label="Student directory filters"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={!needsPlacement}
            className={needsPlacement ? secondaryClass : buttonClass}
            onClick={() => setNeedsPlacement(false)}
          >
            All students
          </button>
          <button
            type="button"
            aria-pressed={needsPlacement}
            className={needsPlacement ? buttonClass : secondaryClass}
            onClick={() => setNeedsPlacement(true)}
          >
            Needs placement
          </button>
        </div>
      )}
      {needsPlacement && <StudentPlacement onAssigned={reload} />}
      <section
        hidden={needsPlacement}
        className="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <form
            onSubmit={submitSearch}
            className="flex min-w-0 flex-1 basis-60 gap-2"
          >
            <input
              aria-label={`Search ${title.toLowerCase()}`}
              placeholder={
                parents
                  ? "Search name, email or parent ID"
                  : "Search name, admission number or class"
              }
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={201}
              className={inputClass}
            />
            <button className={secondaryClass} aria-label="Search">
              <Search size={17} />
            </button>
          </form>
          <select
            aria-label="Filter by account status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
              reload();
            }}
            className={`${inputClass} w-auto! max-w-full`}
          >
            <option value="">All statuses</option>
            {["active", "pending", "suspended", "expelled"].map((value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>
          {!parents && (
            <>
              <select
                aria-label="Filter by class"
                value={levelId}
                disabled={!catalog.data}
                onChange={(event) =>
                  filterClass({
                    levelId: event.target.value,
                    armId: "",
                    departmentId: "",
                  })
                }
                className={`${inputClass} w-auto! max-w-full`}
              >
                <option value="">All classes</option>
                {catalog.data?.levels.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                    {!item.active && " (inactive)"}
                  </option>
                ))}
              </select>
              {level && arms.length > 0 && (
                <select
                  aria-label="Filter by class arm"
                  value={armId}
                  onChange={(event) =>
                    filterClass({ ...classFilter, armId: event.target.value })
                  }
                  className={`${inputClass} w-auto! max-w-full`}
                >
                  <option value="">All arms</option>
                  {arms.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                      {!item.active && " (inactive)"}
                    </option>
                  ))}
                </select>
              )}
              {level?.usesDepartments && departments.length > 0 && (
                <select
                  aria-label="Filter by department"
                  value={departmentId}
                  onChange={(event) =>
                    filterClass({
                      ...classFilter,
                      departmentId: event.target.value,
                    })
                  }
                  className={`${inputClass} w-auto! max-w-full`}
                >
                  <option value="">All departments</option>
                  {departments.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.name}
                      {!item.active && " (inactive)"}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}
          {parents && (
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={pending}
                onChange={(event) => {
                  setPending(event.target.checked);
                  setPage(1);
                  reload();
                }}
                className="size-4 accent-primary"
              />
              Pending child links
            </label>
          )}
        </div>
        {catalog.error && (
          <div className="px-4">
            <Feedback error={catalog.error} retry={catalog.reload} />
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="p-4 text-sm text-red-700 dark:text-red-300"
          >
            {error}{" "}
            <button className="underline" onClick={reload}>
              Try again
            </button>
          </p>
        )}
        {!data && !error && (
          <>
            <p role="status" className="sr-only">
              Loading {title.toLowerCase()}
            </p>
            <ResponsiveTable>
              <StaffRowsSkeleton />
            </ResponsiveTable>
          </>
        )}
        {data && (
          <>
            {data.items.length > 0 ? (
              <ResponsiveTable label={`${title} directory`}>
                <thead role="rowgroup" className="bg-tint text-xs text-muted">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="px-4 py-3">
                      {parents ? "Parent ID" : "Student ID"}
                    </th>
                    <th role="columnheader" scope="col" className="px-4 py-3">
                      {parents ? "Parent" : "Student"}
                    </th>
                    <th role="columnheader" scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th role="columnheader" scope="col" className="px-4 py-3">
                      {parents ? "Pending links" : "Class"}
                    </th>
                    <th role="columnheader" scope="col" className="px-4 py-3">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-border">
                  {data.items.map((person) => {
                    const name = `${person.firstName} ${person.lastName}`;
                    return (
                      <RecordRow
                        key={person._id}
                        id={
                          person[accountIdFields[category]] ??
                          recordReference("REC", person._id)
                        }
                        label={name}
                        onView={() => setSelected({ person })}
                        actions={statusActions
                          .filter(
                            (action) =>
                              isStatusActionAvailable(
                                person.status,
                                action.status,
                              ) ||
                              (action.status === "active" &&
                                person.canActivate),
                          )
                          .map((action) => ({
                            label: action.label,
                            run: () => setSelected({ person, action }),
                          }))}
                      >
                        <TableCell label={parents ? "Parent" : "Student"}>
                          <PersonName name={name} email={person.email} />
                        </TableCell>
                        <TableCell label="Status">
                          <StaffStatus status={person.status} />
                        </TableCell>
                        <TableCell label={parents ? "Pending links" : "Class"}>
                          {parents
                            ? person.pendingCount || "—"
                            : (person.class ?? "—")}
                          {!parents && person.department && (
                            <div className="mt-1 text-xs text-muted">
                              {person.department}
                            </div>
                          )}
                        </TableCell>
                      </RecordRow>
                    );
                  })}
                </tbody>
              </ResponsiveTable>
            ) : (
              <p className="p-7 text-center text-sm text-muted">
                {pending
                  ? "No parents match the pending-link filter."
                  : `No ${title.toLowerCase()} found.`}
              </p>
            )}
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4">
              <p className="text-sm text-muted">
                {data.total} {data.total === 1 ? category : title.toLowerCase()}
              </p>
              <label className="flex items-center gap-2 text-sm">Rows per page
                <select className={inputClass} value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); reload(); }}>
                  {[10, 20, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
              </label>
              {(page > 1 || data.total > data.pageSize) && (
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    className={secondaryClass}
                    onClick={() => {
                      setPage(page - 1);
                      reload();
                    }}
                  >
                    Previous
                  </button>
                  <span className="px-1 text-sm text-muted">Page {page}</span>
                  <button
                    disabled={page * data.pageSize >= data.total}
                    className={secondaryClass}
                    onClick={() => {
                      setPage(page + 1);
                      reload();
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
            </footer>
          </>
        )}
      </section>
      {inviting && (
        <Invitation
          category={category}
          onClose={() => setInviting(false)}
          onSent={() => {
            setInviting(false);
            setNotice(
              "Invitation queued for Gmail delivery. Open the account details to check delivery.",
            );
            setPage(1);
            reload();
          }}
        />
      )}
      {selected?.action ? (
        <AccountStatusDialog
          category={category}
          account={selected.person}
          action={selected.action}
          close={() => setSelected(undefined)}
          refresh={reload}
          saved={() => {
            setSelected(undefined);
            setNotice("Account status updated.");
            reload();
          }}
        />
      ) : (
        selected && (
          <FamilyDetails
            category={category}
            person={selected.person}
            onClose={() => setSelected(undefined)}
            onChange={reload}
          />
        )
      )}
    </div>
  );
}
