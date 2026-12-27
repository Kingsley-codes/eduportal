"use client";

import { useEffect, useState, type FormEvent } from "react";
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
  const [detail, setDetail] = useState<FamilyDetail>();
  const [action, setAction] = useState<StaffStatusAction>();
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const endpoint = accountManagementPath(category, person._id);

  useEffect(() => {
    const controller = new AbortController();
    api<FamilyDetail>(endpoint, { signal: controller.signal })
      .then(setDetail)
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [endpoint, reload]);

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
    const reason = String(
      new FormData(event.currentTarget).get("reason") ?? "",
    ).trim();
    if (!reason) {
      setError("Enter a reason for the status change.");
      return;
    }
    void change(
      () =>
        updateAccountStatus(category, detail.account, action.status, reason),
      "Account status updated.",
    );
  }

  const account = detail?.account ?? person;
  function canChangeStatus(target: StaffStatusAction["status"]) {
    return (
      (category === "student" || !["graduated", "transferred"].includes(target)) &&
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
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">
              {account.firstName} {account.lastName}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {account[accountIdFields[category]] &&
                `${account[accountIdFields[category]]} · `}
              {account.email}
            </p>
          </div>
          <div className="flex items-center gap-3">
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
            <section className="space-y-2 rounded-lg border border-border p-4 text-sm">
              <h3 className="font-semibold">Account details</h3>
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
              {account.photoUrl && (
                <a
                  href={account.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline"
                >
                  View student photo
                </a>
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
                          status={child.pending ? "pending" : "linked"}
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
            {category === "student" && detail.parents.length > 0 && (
              <section>
                <h3 className="mb-2 font-semibold">Linked parents</h3>
                <ul className="space-y-2 text-sm">
                  {detail.parents.map((parent) => (
                    <li key={parent._id}>
                      {parent.firstName} {parent.lastName} · {parent.email}
                    </li>
                  ))}
                </ul>
              </section>
            )}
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
