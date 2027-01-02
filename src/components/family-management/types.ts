import type { Account } from "@/lib/api";
import type { Contact } from "@/components/operations/application-fields";

export type FamilyCategory = "student" | "parent";
export type FamilyAccount = Account & {
  class?: string;
  department?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: string;
  previousSchool?: string;
  photoUrl?: string | null;
  levelId?: string;
  armId?: string;
  canActivate?: boolean;
  contact?: Contact;
  secondContact?: Contact;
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
  children: (FamilyAccount & { pending: boolean; linked?:boolean; decision?:string })[];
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
