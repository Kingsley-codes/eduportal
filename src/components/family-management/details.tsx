"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { usePortal } from "@/components/portal-context";
import Dialog from "@/components/dialog";
import { ContactDetails } from "@/components/operations/application-fields";
import { send } from "@/components/operations/shared";
import {
  accountIdFields,
  api,
  ApiError,
  buttonClass,
  inputClass,
  secondaryClass,
} from "@/lib/api";
import StaffStatus from "@/app/admin/staff/staff-status";
import {
  isStatusActionAvailable,
  statusActions,
  accountManagementPath,
  updateAccountStatus,
  type StaffStatusAction,
} from "@/app/admin/staff/staff-detail";
import type { FamilyAccount, FamilyCategory, FamilyDetail } from "./types";
import { useResource, type Catalog } from "@/components/operations/shared";

export default function FamilyDetails({
  category,
  person,
  onClose,
  onChange,
}: {
  category: FamilyCategory;
  person: FamilyAccount;
  onClose: () => void;
  onChange: () => void;
}) {
  const {account: actor} = usePortal();
  const [detail, setDetail] = useState<FamilyDetail>();
  const [action, setAction] = useState<StaffStatusAction>();
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(false);
  const [parentOptions, setParentOptions] = useState<FamilyAccount[]>([]);
  const [parentQuery, setParentQuery] = useState("");
  const [placementOperation, setPlacementOperation] = useState<"transfer" | "promote" | "demote">("transfer");
  const [targetLevel, setTargetLevel] = useState("");
  const [targetArm, setTargetArm] = useState("");
  const catalog = useResource<Catalog>(category === "student" ? "/api/admin/academics" : null);
  const endpoint = accountManagementPath(category, person._id);

  useEffect(() => {
    const controller = new AbortController();
    api<FamilyDetail>(endpoint, { signal: controller.signal })
      .then((value) => { setDetail(value); setTargetLevel(value.account.levelId ?? ""); setTargetArm(""); })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [endpoint, reload]);

  useEffect(() => {
    if (category !== "student") return;
    const controller = new AbortController();
    api<{ items: FamilyAccount[] }>(`/api/admin/parents?q=${encodeURIComponent(parentQuery)}&pageSize=20`, { signal: controller.signal })
      .then((result) => setParentOptions(result.items))
      .catch(() => undefined);
    return () => controller.abort();
  }, [category, parentQuery]);
  const account = detail?.account ?? person;
  const currentLevel = catalog.data?.levels.find((level) => level._id === account.levelId);
  const levels = (catalog.data?.levels ?? []).filter((level) => level.active);
  const upwards = placementOperation === "promote";
  const adjacent = levels.filter((level) => level.rank !== undefined && currentLevel?.rank !== undefined && (upwards ? level.rank > currentLevel.rank : level.rank < currentLevel.rank))
    .sort((a,b) => upwards ? (a.rank ?? 0) - (b.rank ?? 0) : (b.rank ?? 0) - (a.rank ?? 0))[0];
  const placementLevels = account.status === "pending" ? levels : levels.filter((level) => level._id === (placementOperation === "transfer" ? account.levelId : adjacent?._id));
  const placementArms = catalog.data?.arms.filter((arm) => arm.levelId === targetLevel && arm.active) ?? [];

  function refresh() {
    setDetail(undefined);
    setLoadError("");
    setReload((value) => value + 1);
  }

  async function change(request: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request();
      setAction(undefined);
      setNotice(message);
      refresh();
      onChange();
    } catch (error) {
      setError((error as Error).message);
      if (error instanceof ApiError && error.status === 409) {
        refresh();
        onChange();
      }
    } finally {
      setBusy(false);
    }
  }

  function updateStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || !action || busy || !canChangeStatus(action.status)) return;
    const suspendedUntil = String(new FormData(event.currentTarget).get("suspendedUntil") ?? "");
    const reason = String(
      new FormData(event.currentTarget).get("reason") ?? "",
    ).trim();
    if (!reason) {
      setError("Enter a reason for the status change.");
      return;
    }
    void change(
      () =>
        updateAccountStatus(category, detail.account, action.status, reason, suspendedUntil),
      "Account status updated.",
    );
  }

  function canChangeStatus(target: StaffStatusAction["status"]) {
    return (
      (category === "student" || !["graduated", "transferred", "rejected"].includes(target)) &&
      (isStatusActionAvailable(account.status, target) ||
      (target === "active" && account.canActivate === true)
      )
    );
  }
  return (
    <Dialog
      label={`${account.firstName} ${account.lastName} details`}
      wide
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="space-y-5 p-5 sm:p-7">
        <header className="-mx-5 -mt-5 flex flex-wrap items-center gap-4 rounded-t-xl border-b border-border bg-tint p-5 sm:-mx-7 sm:-mt-7 sm:p-7">
          {account.photoUrl ? <Image src={account.photoUrl} alt={`${account.firstName} ${account.lastName}`} width={80} height={80} unoptimized className="size-20 rounded-2xl border-2 border-white/80 object-cover shadow-md" /> : <div aria-hidden="true" className="grid size-20 place-items-center rounded-2xl bg-primary text-2xl font-bold text-background shadow-md">{account.firstName[0]}{account.lastName[0]}</div>}
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold tracking-tight">
              {account.firstName} {account.lastName}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {account[accountIdFields[category]] &&
                `${account[accountIdFields[category]]} · `}
              {account.email}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <StaffStatus status={account.status} />
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className={secondaryClass}
            >
              Close
            </button>
          </div>
        </header>
        {loadError && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {loadError}{" "}
            <button className="underline" onClick={refresh}>
              Try again
            </button>
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-primary">
            {notice}
          </p>
        )}
        {!detail && !loadError && (
          <p role="status" className="text-sm text-muted">
            Loading account details…
          </p>
        )}
        {detail && (
          <>
            <section className="space-y-2 rounded-xl border border-border bg-surface p-4 text-sm">
              <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Account details</h3><button type="button" className={secondaryClass} onClick={() => setEditing(!editing)}>{editing ? "Stop editing" : "Edit details"}</button></div>
              {editing && <form className="grid gap-3 py-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); const raw = Object.fromEntries(new FormData(event.currentTarget)); const values = Object.fromEntries(Object.entries(raw).filter(([key, value]) => key === "phone" || value !== "")); void change(() => send(endpoint, "PATCH", { ...values, version: account.__v }), "Profile details saved."); setEditing(false); }}>
                <label className="grid gap-1">First name<input className={inputClass} name="firstName" defaultValue={account.firstName} required /></label>
                <label className="grid gap-1">Last name<input className={inputClass} name="lastName" defaultValue={account.lastName} required /></label>
                <label className="grid gap-1">Email<input className={inputClass} name="email" type="email" defaultValue={account.email} required /></label>
                <label className="grid gap-1">Phone<input className={inputClass} name="phone" defaultValue={account.phone ?? ""} /></label>
                <label className="grid gap-1 sm:col-span-2">Address<input className={inputClass} name="address" defaultValue={account.address ?? ""} /></label>
                {category === "student" && <label className="grid gap-1">Date of birth<input className={inputClass} name="dateOfBirth" type="date" defaultValue={account.dateOfBirth?.slice(0, 10) ?? ""} /></label>}
                <div className="sm:col-span-2"><button disabled={busy} className={buttonClass}>Save profile</button></div>
              </form>}
              {account.phone && <p>Phone · {account.phone}</p>}
              {account.class && (
                <p>
                  Class · {account.class}
                  {account.department && ` / ${account.department}`}
                </p>
              )}
              {account.dateOfBirth && (
                <p>Date of birth · {account.dateOfBirth.slice(0, 10)}</p>
              )}
              {account.address && <p>Address · {account.address}</p>}
              {account.gender && <p>Gender · {account.gender}</p>}
              {account.previousSchool && (
                <p>Previous school · {account.previousSchool}</p>
              )}
              {category === "parent" && !account.phone && (
                <p className="text-muted">No phone number provided.</p>
              )}
            </section>
            {(account.contact || account.secondContact) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {account.contact && (
                  <ContactDetails
                    title="Emergency contact"
                    contact={account.contact}
                  />
                )}
                {account.secondContact && (
                  <ContactDetails
                    title="Second emergency contact"
                    contact={account.secondContact}
                  />
                )}
              </div>
            )}
            {category === "parent" && (
              <section className="space-y-3">
                <h3 className="font-semibold">Child links</h3>
                {!detail.children.length && (
                  <p className="text-sm text-muted">
                    No linked children or requests.
                  </p>
                )}
                <ul className="grid gap-3 md:grid-cols-2">
                  {detail.children.map((child) => (
                    <li
                      key={child._id}
                      className="space-y-2 rounded-lg border border-border p-4 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">
                          {child.firstName} {child.lastName}
                        </p>
                        <StaffStatus
                          status={child.pending ? "pending" : child.linked ? "linked" : child.decision ?? "unlinked"}
                        />
                      </div>
                      <p>
                        {child.StudentID && `${child.StudentID} · `}
                        {child.class}
                        {child.department && ` / ${child.department}`}
                      </p>
                      {child.dateOfBirth && (
                        <p>Date of birth · {child.dateOfBirth.slice(0, 10)}</p>
                      )}
                      <p className="break-all text-muted">{child.email}</p>
                      {actor.role === "superadmin" && !child.pending && (child.decision === "approved" || child.decision === "rejected") && <form className="grid gap-2" onSubmit={(event) => {
                        event.preventDefault();
                        const reason = new FormData(event.currentTarget).get("reason");
                        void change(() => send(endpoint+"/children/"+child._id+"/override","PATCH",{decision:child.decision === "approved" ? "rejected" : "approved", reason,version:account.__v}),"Guardian decision updated.");
                      }}><label>Override reason<input className={inputClass} name="reason" required maxLength={500}/></label>
                        <button className={secondaryClass} disabled={busy}>{child.decision === "approved" ? "Reverse approval and unlink" : "Reverse rejection and link"}</button></form>}
                      {child.pending && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={busy || account.status !== "active"}
                            className={buttonClass}
                            onClick={() =>
                              void change(
                                () =>
                                  send(
                                    `${endpoint}/children/${child._id}`,
                                    "PATCH",
                                    { decision: "approve" },
                                  ),
                                "Child link approved.",
                              )
                            }
                          >
                            Approve link
                          </button>
                          <button
                            disabled={busy}
                            className={secondaryClass}
                            onClick={() =>
                              void change(
                                () =>
                                  send(
                                    `${endpoint}/children/${child._id}`,
                                    "PATCH",
                                    { decision: "reject" },
                                  ),
                                "Child link rejected.",
                              )
                            }
                          >
                            Reject link
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {category === "student" && (
              <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
                <h3 className="font-semibold">Parent links</h3>
                {detail.parents.length > 0 ? <ul className="grid gap-2 sm:grid-cols-2">{detail.parents.map((parent) => <li key={parent._id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 text-sm"><span>{parent.firstName} {parent.lastName}<span className="block text-xs text-muted">{parent.email}</span></span><button type="button" disabled={busy} className={secondaryClass} onClick={() => void change(() => send(`${endpoint}/parents/${parent._id}`, "PATCH", { linked: false }), "Parent unlinked.")}>Unlink</button></li>)}</ul> : <p className="text-sm text-muted">No parents are linked.</p>}
                <label className="grid gap-1 text-sm">Find a parent to link<input className={inputClass} value={parentQuery} onChange={(event) => setParentQuery(event.target.value)} placeholder="Search parents by name or email" /></label>
                <ul className="grid gap-2 sm:grid-cols-2">{parentOptions.filter((parent) => !detail.parents.some((linked) => linked._id === parent._id)).map((parent) => <li key={parent._id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 text-sm"><span>{parent.firstName} {parent.lastName}<span className="block text-xs text-muted">{parent.email}</span></span><button type="button" disabled={busy} className={buttonClass} onClick={() => void change(() => send(`${endpoint}/parents/${parent._id}`, "PATCH", { linked: true }), "Parent linked.")}>Link</button></li>)}</ul>
              </section>
            )}
            {category === "student" && <section className="space-y-3 rounded-xl border border-border bg-surface p-4"><h3 className="font-semibold">Class placement</h3><p className="text-sm text-muted">{account.status === "pending" ? "Correct the requested class and its department before admission." : "Transfer to another arm in this level, or move one level up or down."}</p><form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); void change(() => send(`${endpoint}/placement`, "PATCH", { operation: account.status === "pending" ? "correct" : placementOperation, levelId: targetLevel, armId: targetArm || undefined, departmentId: placementArms.find((arm) => arm._id === targetArm)?.departmentId || undefined, reason: String(form.get("reason") ?? "") }), "Student placement updated."); }}>{account.status !== "pending" && <label className="grid gap-1 text-sm">Action<select className={inputClass} value={placementOperation} onChange={(event) => { setPlacementOperation(event.target.value as typeof placementOperation); setTargetLevel(""); setTargetArm(""); }}><option value="transfer">Transfer arm</option><option value="promote">Promote one class</option><option value="demote">Demote one class</option></select></label>}<label className="grid gap-1 text-sm">Target class<select required className={inputClass} value={targetLevel} onChange={(event) => { setTargetLevel(event.target.value); setTargetArm(""); }}><option value="">Choose class</option>{placementLevels.map((level) => <option key={level._id} value={level._id}>{level.name}</option>)}</select></label>{placementArms.length > 0 && <label className="grid gap-1 text-sm">Target arm<select required className={inputClass} value={targetArm} onChange={(event) => setTargetArm(event.target.value)}><option value="">Choose arm</option>{placementArms.map((arm) => <option key={arm._id} value={arm._id}>{arm.name}</option>)}</select></label>}<label className="grid gap-1 text-sm sm:col-span-2">Reason<input className={inputClass} name="reason" required maxLength={500} /></label><div className="sm:col-span-2"><button className={buttonClass} disabled={busy || !targetLevel || (placementArms.length > 0 && !targetArm)}>Save placement</button></div></form>{catalog.error && <p role="alert" className="text-sm text-red-700">{catalog.error}</p>}</section>}
            <section className="space-y-3 border-t border-border pt-4">
              <h3 className="font-semibold">Account actions</h3>
              <div className="flex flex-wrap gap-2">
                {statusActions
                  .filter((option) => canChangeStatus(option.status))
                  .map((option) => (
                    <button
                      key={option.status}
                      type="button"
                      disabled={busy}
                      className={secondaryClass}
                      onClick={() => setAction(option)}
                    >
                      {option.label}
                    </button>
                  ))}
                {account.status === "pending" && !account.canActivate && (
                  <button
                    disabled={busy}
                    className={secondaryClass}
                    onClick={() =>
                      void change(
                        () => send(`${endpoint}/invite`, "POST", {}),
                        "A new invitation was queued.",
                      )
                    }
                  >
                    Resend invitation
                  </button>
                )}
                {account.status === "active" && (
                  <button
                    disabled={busy}
                    className={secondaryClass}
                    onClick={() =>
                      void change(
                        () =>
                          send("/api/admin/accounts/reset", "POST", {
                            category,
                            email: account.email,
                          }),
                        "Password reset requested.",
                      )
                    }
                  >
                    Send password reset
                  </button>
                )}
              </div>
              {action && canChangeStatus(action.status) && (
                <form
                  className="space-y-3 rounded-lg border border-border p-4"
                  onSubmit={updateStatus}
                >
                  <label className="grid gap-2 text-sm font-medium">
                    Reason to {action.label.toLowerCase()} this account
                    <textarea
                      autoFocus
                      name="reason"
                      required
                      maxLength={500}
                      className={inputClass}
                      rows={2}
                    />
                  </label>
                  {category === "student" && action.status === "suspended" && <label className="grid gap-2 text-sm font-medium">Suspension end date (optional)<input type="date" name="suspendedUntil" className={inputClass} /></label>}
        <button disabled={busy} className={buttonClass}>
                    Confirm {action.label.toLowerCase()}
                  </button>
                </form>
              )}
              {detail.delivery && (
                <p className="text-sm text-muted">
                  Latest email delivery · {detail.delivery.status}
                  {detail.delivery.error && ` · ${detail.delivery.error}`}
                </p>
              )}
            </section>
            <section className="border-t border-border pt-4">
              <h3 className="font-semibold">Status history</h3>
              {detail.history.length === 0 ? (
                <p className="mt-2 text-sm text-muted">
                  No status changes recorded.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border text-sm">
                  {detail.history.map((event) => (
                    <li
                      key={event._id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
                    >
                      <StaffStatus status={event.status} />
                      <span>{event.reason}</span>
                      <time className="text-muted" dateTime={event.createdAt}>
                        {event.createdAt.slice(0, 10)}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </Dialog>
  );
}
