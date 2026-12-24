import { api, type Account, type Category } from "@/lib/api";

export type StaffCategory = "admin" | "teacher";

export const statusActions = [
  {
    label: "Activate",
    status: "active",
    effect: "The staff member will be able to sign in.",
  },
  {
    label: "Suspend",
    status: "suspended",
    effect:
      "The staff member will be signed out and lose access until reactivated.",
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
) {
  return api<Pick<Account, "status" | "__v">>(
    accountManagementPath(category, account._id),
    {
      method: "PATCH",
      body: JSON.stringify({ status, reason, version: account.__v }),
    },
  );
}

export function isStatusActionAvailable(
  current: string,
  target: StaffStatusAction["status"],
) {
  return (
    current !== target &&
    current !== "expelled" &&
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
