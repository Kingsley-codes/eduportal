"use client";

import { useEffect, useState, type FormEvent } from "react";
import { History, Mail, RefreshCw, ShieldCheck, X } from "lucide-react";
import Dialog from "@/components/dialog";
import Skeleton, { FieldSkeleton } from "@/components/skeleton";
import {
  accountIdFields,
  api,
  ApiError,
  buttonClass,
  inputClass,
  roleLabel,
  secondaryClass,
  type Account,
} from "@/lib/api";
import StaffAvatar from "./staff-avatar";
import {
  isStatusActionAvailable,
  statusActions,
  accountManagementPath,
  updateAccountStatus,
  type StaffCategory,
  type StaffDetail,
  type StaffStatusAction,
} from "./staff-detail";
import StaffStatus from "./staff-status";

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});
const sectionClass =
  "min-w-0 rounded-xl border border-border bg-surface p-5 sm:p-6";
const dangerClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50";

function StaffDate({ value }: { value: string }) {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? (
    "Unavailable"
  ) : (
    <time dateTime={value}>{dateFormat.format(timestamp)}</time>
  );
}

function StatusHistory({ history }: { history: StaffDetail["history"] }) {
  if (!history.length) {
    return (
      <p className="mt-3 text-sm text-muted">No status changes recorded.</p>
    );
  }

  return (
    <ol className="mt-4 max-h-72 space-y-4 overflow-y-auto pr-2">
      {history.map((event) => (
        <li key={event._id} className="border-l-2 border-border pl-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm font-semibold capitalize">
              {event.previousStatus ? `${event.previousStatus} → ` : ""}
              {event.status}
            </p>
            <span className="text-xs text-muted">
              <StaffDate value={event.createdAt} />
            </span>
          </div>
          <p className="mt-1 break-words text-sm leading-6 text-muted">
            {event.reason}
          </p>
        </li>
      ))}
    </ol>
  );
}

export default function StaffDetailsDialog({
  person,
  category,
  actorId,
  onClose,
  onStatusChange,
}: {
  person: Account;
  category: StaffCategory;
  actorId: string;
  onClose: () => void;
  onStatusChange: () => void;
}) {
  const [detail, setDetail] = useState<StaffDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState<StaffStatusAction>();
  const [busy, setBusy] = useState<"status" | "email" | "role" | "profile" | null>(null);
  const endpoint = accountManagementPath(category, person._id);

  useEffect(() => {
    const controller = new AbortController();
    api<StaffDetail>(endpoint, { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) setDetail(value);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [endpoint, attempt]);

  const account = detail?.account ?? person;
  const name = `${account.firstName} ${account.lastName}`;
  const canAct = Boolean(detail && !loading && !loadError && !busy);
  const role = category === "admin" ? roleLabel(account.role) : "Teacher";
  const canResend = account.status === "pending";
  const canReset = account.status === "active";

  function refreshDetails() {
    setLoading(true);
    setLoadError("");
    setAttempt((value) => value + 1);
  }

  async function confirmStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !detail ||
      !action ||
      !canAct ||
      !isStatusActionAvailable(account.status, action.status)
    )
      return;

    const reason = String(
      new FormData(event.currentTarget).get("reason") ?? "",
    ).trim();
    if (!reason) {
      setActionError("Enter a reason for the status change.");
      return;
    }

    setBusy("status");
    setActionError("");
    setNotice("");
    try {
      const updated = await updateAccountStatus(
        category,
        detail.account,
        action.status,
        reason,
      );
      setDetail({
        ...detail,
        account: { ...detail.account, ...updated },
      });
      setAction(undefined);
      setNotice(`Account status changed to ${action.status}.`);
      refreshDetails();
      onStatusChange();
    } catch (error) {
      setActionError((error as Error).message);
      if (error instanceof ApiError && error.status === 409) refreshDetails();
    } finally {
      setBusy(null);
    }
  }

  async function sendAccountEmail() {
    if (!canAct || (!canResend && !canReset)) return;
    setBusy("email");
    setActionError("");
    setNotice("");
    try {
      if (canResend) {
        await api(`${endpoint}/invite`, { method: "POST", body: "{}" });
        setNotice(
          "A new invitation was queued. Previous invitation links have expired.",
        );
      } else {
        await api("/api/admin/accounts/reset", {
          method: "POST",
          body: JSON.stringify({ category, email: account.email }),
        });
        setNotice(
          "If the account is still active, a password reset link has been queued.",
        );
      }
      refreshDetails();
    } catch (error) {
      setActionError((error as Error).message);
      if (error instanceof ApiError && error.status === 409) refreshDetails();
    } finally {
      setBusy(null);
    }
  }

  async function updateAdminRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!detail || category !== "admin" || account._id === actorId || !canAct) return;
    const form = new FormData(event.currentTarget);
    const nextRole = String(form.get("role") ?? "");
    const reason = String(form.get("reason") ?? "").trim();
    if (!reason) {
      setActionError("Enter a reason for the role change.");
      return;
    }
    if (nextRole === account.role) return;
    setBusy("role");
    setActionError("");
    setNotice("");
    try {
      const updated = await api<{ role: string; status: string; __v: number }>(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole, reason, version: account.__v }),
      });
      setDetail({ ...detail, account: { ...detail.account, ...updated } });
      setNotice(`Administrator role changed to ${roleLabel(updated.role)}.`);
      onStatusChange();
    } catch (error) {
      setActionError((error as Error).message);
      if (error instanceof ApiError && error.status === 409) refreshDetails();
    } finally {
      setBusy(null);
    }
  }

  function selectAction(nextAction?: StaffStatusAction) {
    setAction(nextAction);
    setActionError("");
    setNotice("");
  }

  function close() {
    if (!busy) onClose();
  }

  return (
    <Dialog wide label={`Staff details for ${name}`} onClose={close}>
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border bg-tint px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex min-w-0 items-center gap-4">
          {category === "teacher" && !detail && loading ? (
            <Skeleton className="size-16 shrink-0 rounded-xl" />
          ) : (
            <StaffAvatar account={account} photoUrl={detail?.photoUrl} />
          )}
          <div className="min-w-0">
            <h2 className="break-words text-xl font-bold tracking-tight sm:text-2xl">
              {name}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-sm text-muted">{role}</p>
              <StaffStatus status={account.status} />
            </div>
          </div>
        </div>
        <button
          autoFocus
          type="button"
          aria-label="Close staff details"
          disabled={Boolean(busy)}
          onClick={close}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted hover:bg-tint hover:text-foreground disabled:opacity-50"
        >
          <X size={19} />
        </button>
      </header>

      <div className="bg-background p-5 sm:p-8">
        {loading && (
          <p role="status" className="sr-only">
            Loading account details
          </p>
        )}
        {(notice || actionError || loadError) && (
          <div className="mb-5 space-y-2">
            {notice && (
              <p
                role="status"
                className="rounded-lg border border-border bg-tint px-4 py-3 text-sm"
              >
                {notice}
              </p>
            )}
            {actionError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
              >
                {actionError}
              </p>
            )}
            {loadError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
              >
                {loadError}{" "}
                <button
                  type="button"
                  onClick={refreshDetails}
                  className="font-semibold underline"
                >
                  Retry
                </button>
              </p>
            )}
          </div>
        )}
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:grid-rows-[auto_1fr]">
          <section className={sectionClass}>
            <h3 className="font-semibold">Account details</h3>
            <dl className="mt-4 grid gap-x-5 gap-y-5 border-t border-border pt-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs text-muted">
                  {category === "teacher" ? "Teacher ID" : "Admin ID"}
                </dt>
                <dd className="mt-1 break-words font-mono text-sm">
                  {account[accountIdFields[category]] ?? "Pending assignment"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Phone number</dt>
                <dd className="mt-1 break-words text-sm font-medium">
                  {account.phone || "Not provided"}
                </dd>
              </div>
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs text-muted">Email address</dt>
                <dd className="mt-1 break-words text-sm font-medium">
                  {account.email}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Account created</dt>
                <dd className="mt-1 text-sm font-medium">
                  <StaffDate value={account.createdAt} />
                </dd>
              </div>
            </dl>
          </section>

          <div className="grid min-w-0 gap-5 md:col-start-2 md:row-span-2 md:row-start-1">
            <section className={sectionClass}>
              <h3 className="flex items-center gap-2 font-semibold">
                <ShieldCheck size={18} className="text-primary" /> Account
                access
              </h3>
              {detail && <form key={account.__v} className="grid gap-3 rounded-lg border border-border p-4" onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                setBusy("profile"); setActionError(""); setNotice("");
                try {
                  await api(endpoint, { method: "PATCH", body: JSON.stringify({ firstName: form.get("firstName"), lastName: form.get("lastName"), phone: form.get("phone"), version: account.__v }) });
                  setNotice("Staff details updated."); refreshDetails(); onStatusChange();
                } catch (error) { setActionError((error as Error).message); if (error instanceof ApiError && error.status === 409) refreshDetails(); }
                finally { setBusy(null); }
              }}>
                <label>First name<input required name="firstName" defaultValue={account.firstName} className={inputClass} /></label>
                <label>Last name<input required name="lastName" defaultValue={account.lastName} className={inputClass} /></label>
                <label>Phone number<input type="tel" name="phone" defaultValue={account.phone ?? ""} className={inputClass} /></label>
                <button className={secondaryClass} disabled={!canAct}>Save staff details</button>
              </form>}
              {category === "admin" && account._id !== actorId && account.status !== "expelled" && (
                <form onSubmit={updateAdminRole} className="mt-4 space-y-3 rounded-lg border border-border bg-background p-4">
                  <div><h4 className="text-sm font-semibold">Administrator role</h4><p className="mt-1 text-xs leading-5 text-muted">Changing this role revokes the administrator’s existing sessions.</p></div>
                  <label className="block text-xs font-semibold">Access role<select name="role" defaultValue={account.role} disabled={!canAct || busy === "role"} className={`mt-2 ${inputClass}`}>{["admissions", "records", "finance", "superadmin"].map((value) => <option key={value} value={value}>{roleLabel(value)}</option>)}</select></label>
                  <label className="block text-xs font-semibold">Reason for the change<textarea name="reason" required maxLength={500} rows={2} disabled={!canAct || busy === "role"} className={`mt-2 ${inputClass}`} /></label>
                  <button type="submit" disabled={!canAct || busy === "role"} className={secondaryClass}>{busy === "role" ? "Saving role…" : "Update role"}</button>
                </form>
              )}
              <div
                role="group"
                aria-label="Account status actions"
                className="mt-4 flex flex-wrap gap-2"
              >
                {statusActions.filter((option) => !["graduated", "transferred", "rejected"].includes(option.status)).map((option) => (
                  <button
                    key={option.status}
                    type="button"
                    disabled={
                      !canAct ||
                      !isStatusActionAvailable(account.status, option.status)
                    }
                    onClick={() => selectAction(option)}
                    className={`inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-semibold enabled:hover:bg-tint disabled:cursor-not-allowed disabled:opacity-50 ${option.status === "expelled" ? "text-red-700 dark:text-red-300" : "text-primary"}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {account.status === "pending" && (
                <p className="mt-3 text-xs leading-5 text-muted">
                  The staff member must complete their invitation before
                  activation.
                </p>
              )}
              {account.status === "expelled" && (
                <p className="mt-3 text-xs leading-5 text-muted">
                  Expulsion is permanent.
                </p>
              )}
              {action && (
                <div className="mt-4 rounded-lg border border-border bg-background p-4">
                  {loading && !detail ? (
                    <FieldSkeleton />
                  ) : isStatusActionAvailable(account.status, action.status) ? (
                    <form
                      key={action.status}
                      onSubmit={confirmStatus}
                      className="space-y-3"
                    >
                      <div>
                        <h4 className="text-sm font-semibold">
                          Confirm status change
                        </h4>
                        <p className="mt-1 text-xs leading-5 text-muted">
                          {action.effect}
                        </p>
                      </div>
                      <label className="block text-xs font-semibold">
                        Reason for the change
                        <textarea
                          autoFocus
                          name="reason"
                          maxLength={500}
                          rows={3}
                          required
                          disabled={busy === "status"}
                          className={`mt-2 ${inputClass}`}
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={!canAct}
                          className={
                            action.status === "expelled"
                              ? dangerClass
                              : buttonClass
                          }
                        >
                          {busy === "status"
                            ? "Saving…"
                            : `${action.label} account`}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busy)}
                          onClick={() => selectAction()}
                          className={secondaryClass}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-sm text-muted">
                      This action is unavailable for the current status.
                    </p>
                  )}
                </div>
              )}
            </section>

            <section className={sectionClass}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Mail size={18} className="text-primary" /> Account emails
                </h3>
                <button
                  type="button"
                  aria-label="Refresh delivery status"
                  title="Refresh delivery status"
                  onClick={refreshDetails}
                  disabled={loading || Boolean(busy)}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted enabled:hover:bg-tint disabled:opacity-50"
                >
                  <RefreshCw
                    size={17}
                    className={loading ? "motion-safe:animate-spin" : undefined}
                  />
                </button>
              </div>
              <dl className="mt-3">
                <dt className="text-xs text-muted">Latest account email</dt>
                <dd className="mt-1 text-sm font-medium">
                  {loading ? (
                    <Skeleton className="h-5 w-28" />
                  ) : detail?.delivery ? (
                    <span className="capitalize">{detail.delivery.status}</span>
                  ) : loadError ? (
                    "Unavailable"
                  ) : (
                    "No delivery recorded"
                  )}
                </dd>
              </dl>
              {!loading && detail?.delivery && (
                <p className="mt-1 text-xs text-muted">
                  <StaffDate value={detail.delivery.createdAt} />
                </p>
              )}
              {!loading && detail?.delivery?.error && (
                <p className="mt-2 break-words text-xs leading-5 text-red-700 dark:text-red-300">
                  {detail.delivery.error}
                </p>
              )}
              {(canResend || canReset) && (
                <button
                  type="button"
                  onClick={sendAccountEmail}
                  disabled={!canAct}
                  className={`mt-4 ${secondaryClass}`}
                >
                  {busy === "email"
                    ? "Queuing email…"
                    : canResend
                      ? "Resend invitation"
                      : "Send password reset link"}
                </button>
              )}
            </section>
          </div>

          <section className={sectionClass}>
            <h3 className="flex items-center gap-2 font-semibold">
              <History size={18} className="text-primary" /> Status history
            </h3>
            {loading ? (
              <div className="mt-4 space-y-3">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : detail ? (
              <StatusHistory history={detail.history} />
            ) : (
              <p className="mt-3 text-sm text-muted">
                Status history is unavailable.
              </p>
            )}
          </section>
        </div>
      </div>
    </Dialog>
  );
}
