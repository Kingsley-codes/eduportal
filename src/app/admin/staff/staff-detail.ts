import type { Account } from "@/lib/api";

export type StaffCategory = "admin" | "teacher";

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
