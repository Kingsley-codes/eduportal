"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import Dialog from "@/components/dialog";
import Skeleton from "@/components/skeleton";
import {
  accountIdFields,
  api,
  roleLabel,
  secondaryClass,
  type Account,
} from "@/lib/api";
import StaffAvatar from "./staff-avatar";
import type { StaffCategory, StaffDetail } from "./staff-detail";

export default function StaffDetailsDialog({
  person,
  category,
  onClose,
}: {
  person: Account;
  category: StaffCategory;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<StaffDetail | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const detailPath = `/admin/staff/${category}/${person._id}`;

  useEffect(() => {
    const controller = new AbortController();
    api<StaffDetail>(`/api${detailPath}`, { signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) setDetail(value);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [detailPath, attempt]);

  const account = detail?.account ?? person;
  const name = `${account.firstName} ${account.lastName}`;
  const fields = [
    {
      label: category === "teacher" ? "Teacher ID" : "Admin ID",
      value: account[accountIdFields[category]] ?? "Pending assignment",
    },
    {
      label: "Role",
      value: category === "admin" ? roleLabel(account.role) : "Teacher",
    },
    { label: "Email address", value: account.email },
    { label: "Phone number", value: account.phone || "Not provided" },
    { label: "Account status", value: account.status, capitalize: true },
  ];

  return (
    <Dialog label={`Staff details for ${name}`} onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-4">
          {category === "teacher" && !detail && !error ? (
            <Skeleton className="size-16 shrink-0 rounded-xl" />
          ) : (
            <StaffAvatar account={account} photoUrl={detail?.photoUrl} />
          )}
          <h2 className="break-words text-xl font-bold">{name}</h2>
        </div>
        <button
          autoFocus
          type="button"
          aria-label="Close staff details"
          onClick={onClose}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-tint"
        >
          <X size={19} />
        </button>
      </div>
      <dl className="mt-6 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
        {fields.map(({ label, value, capitalize }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted">{label}</dt>
            <dd
              className={`mt-1 break-words text-sm font-medium ${capitalize ? "capitalize" : ""}`}
            >
              {value}
            </dd>
          </div>
        ))}
        <div>
          <dt className="text-xs text-muted">Latest account email</dt>
          <dd className="mt-1 text-sm font-medium">
            {detail ? (
              <span className={detail.delivery ? "capitalize" : undefined}>
                {detail.delivery?.status ?? "No delivery recorded"}
              </span>
            ) : error ? (
              "Unavailable"
            ) : (
              <span role="status" aria-label="Loading account details">
                <Skeleton className="h-5 w-28" />
              </span>
            )}
          </dd>
        </div>
      </dl>
      {error && (
        <p role="alert" className="mt-5 text-sm text-red-700 dark:text-red-300">
          {error}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => {
              setError("");
              setAttempt((value) => value + 1);
            }}
          >
            Retry
          </button>
        </p>
      )}
      <div className="mt-6 flex justify-end border-t border-border pt-5">
        <Link href={detailPath} onClick={onClose} className={secondaryClass}>
          Manage account
        </Link>
      </div>
    </Dialog>
  );
}
