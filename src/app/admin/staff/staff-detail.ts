import { api, type Account, type Category } from "@/lib/api";

export type StaffCategory = "admin" | "teacher";

export const statusActions = [
  { label: "Reject application", status: "rejected", effect: "The application will be declined and the student will receive the reason by email. They may reapply." },
  {
    label: "Activate",
    status: "active",
    effect: "The staff member will be able to sign in.",
  },
  {
    label: "Suspend",
    status: "suspended",
    effect:
      "The staff member will be signed out. They can sign in again with read-only access until reactivated.",
  },
  {
    label: "Graduate",
    status: "graduated",
    effect: "Only students in one of the two highest ordered class levels can graduate. The student keeps read-only access to school history and is removed from current class placement.",
  },
  {
    label: "Transfer",
    status: "transferred",
    effect: "The student will keep read-only access to school histories and will be removed from current class placement.",
  },
  {
    label: "Expel",
    status: "expelled",
    effect: "The staff member will be signed out and permanently lose access.",
  },
] as const;

export type StaffStatusAction = (typeof statusActions)[number];

export function accountManagementPath(category: Category, id: string) {
  return category === "admin" || category === "teacher"
    ? `/api/admin/staff/${category}/${id}`
    : `/api/admin/${category}s/${id}`;
}

export function updateAccountStatus(
  category: Category,
  account: Pick<Account, "_id" | "__v">,
  status: StaffStatusAction["status"],
  reason: string,
  suspendedUntil?: string,
) {
  return api<Pick<Account, "status" | "__v">>(
    accountManagementPath(category, account._id),
    {
      method: "PATCH",
      body: JSON.stringify({ status, reason, suspendedUntil: suspendedUntil || undefined, version: account.__v }),
    },
  );
}

export function isStatusActionAvailable(
  current: string,
  target: StaffStatusAction["status"],
) {
  if (target === "rejected") return current === "pending";
  if (["rejected", "expelled", "graduated", "transferred"].includes(current)) return false;
  if (["graduated", "transferred"].includes(target) && !["active", "suspended"].includes(current)) return false;
  return (
    current !== target &&
    (current !== "pending" || target === "expelled")
  );
}

export type StaffDetail = {
  account: Account;
  photoUrl: string | null;
  history: {
    _id: string;
    status: string;
    previousStatus?: string;
    reason: string;
    createdAt: string;
  }[];
  delivery: { status: string; error?: string; createdAt: string } | null;
};
