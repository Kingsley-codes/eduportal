import type { Account } from "@/lib/api";

export type FamilyCategory = "student" | "parent";
export type FamilyAccount = Account & {
  class?: string;
  department?: string;
  address?: string;
  dateOfBirth?: string;
  contact?: {
    name: string;
    relationship: string;
    phone: string;
    address: string;
    email?: string;
  };
  pendingCount?: number;
};
export type Directory = {
  items: FamilyAccount[];
  total: number;
  page: number;
  pageSize: number;
};
export type FamilyDetail = {
  account: FamilyAccount;
  children: (FamilyAccount & { pending: boolean })[];
  parents: FamilyAccount[];
  history: {
    _id: string;
    status: string;
    previousStatus?: string;
    reason: string;
    createdAt: string;
  }[];
  delivery: { status: string; error?: string } | null;
};
