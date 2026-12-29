export type Category = "admin" | "teacher" | "parent" | "student";
export const accountIdFields = {
  admin: "adminID",
  teacher: "teacherID",
  parent: "parentID",
  student: "StudentID",
} as const satisfies Record<Category, string>;

export type Account = {
  _id: string;
  adminID?: string;
  teacherID?: string;
  parentID?: string;
  StudentID?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role?: string;
  status: string;
  __v: number;
  createdAt: string;
};
export type School = {
  name: string;
  motto: string;
  contactEmail: string | null;
  provisioned: boolean;
  contactPhone?: string;
  address?: string;
  website?: string;
  logoUrl?: string;
  brandColor?: string;
  accentColor?: string;
};
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  function csrf() {
    if (typeof document !== "undefined") {
      const token = document.cookie
        .split("; ")
        .find((part) => part.startsWith("csrf_token="))
        ?.split("=")
        .slice(1)
        .join("=");
      if (token) headers.set("X-CSRF-Token", decodeURIComponent(token));
    }
  }
  csrf();
  const send = () =>
    fetch(path, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  const readResponse = (response: Response) =>
    response.json().catch(() => ({
      message: "The server could not be reached. Please try again.",
    }));
  let response = await send();
  let json = await readResponse(response);
  if (
    path.startsWith("/api/admin/") &&
    response.status === 403 &&
    json.code === "INVALID_CSRF_TOKEN"
  ) {
    const recovery = await fetch("/api/auth/admin/csrf", {
      credentials: "same-origin",
      cache: "no-store",
    });
    const token = recovery.headers.get("X-CSRF-Token");
    if (recovery.ok && token) {
      headers.set("X-CSRF-Token", token);
      response = await send();
      json = await readResponse(response);
    }
  }
  if (!response.ok)
    throw new ApiError(
      json.message ?? "Unable to complete your request",
      response.status,
    );
  return json.data;
}
export const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary disabled:opacity-60";
export const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-wait disabled:opacity-50";
export const secondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:bg-tint disabled:opacity-50";
export function roleLabel(role?: string) {
  return (
    {
      superadmin: "Super Admin",
      admissions: "Admissions Admin",
      finance: "Finance Admin",
      records: "Records Admin",
    }[role ?? ""] ?? "Teacher"
  );
}
