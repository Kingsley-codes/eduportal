"use client";

import { useEffect, useState, type ReactNode } from "react";
import { api, inputClass, secondaryClass } from "@/lib/api";
export { Field } from "@/components/form-field";

export type Named = { _id: string; name: string; active: boolean; __v: number };
export type Level = Named & { usesDepartments: boolean };
export type Arm = Named & { levelId: string; departmentId?: string | null };
export type Department = Named & { levelIds: string[] };
export type Subject = Named & { code: string };
export type CalendarEntry = {
  kind: string;
  name: string;
  start: string;
  end: string;
};
export type Term = {
  _id: string;
  name: string;
  start: string;
  end: string;
  calendar?: CalendarEntry[];
};
export type AcademicSession = {
  _id: string;
  name: string;
  start: string;
  end: string;
  terms: Term[];
  status: "planned" | "active" | "closed";
  revision: number;
};
export type Catalog = {
  levels: Level[];
  arms: Arm[];
  departments: Department[];
  subjects: Subject[];
  sessions: AcademicSession[];
  approvedFeeTermIds: string[];
  school: {
    activeSessionId?: string;
    activeTermId?: string;
    timezone: string;
  } | null;
};
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};
export type Placement = {
  levelId: string;
  armId: string;
  departmentId: string;
};
// Public registration options are already filtered to active records.
type PlacementOption<T extends Named> = Omit<T, "active" | "__v"> & {
  active?: boolean;
};
export type PlacementCatalog = {
  levels: PlacementOption<Level>[];
  arms: PlacementOption<Arm>[];
  departments: PlacementOption<Department>[];
};

export function useResource<T>(path: string | null, keepDataOnReload = false) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    path: string;
    attempt: number;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setState({ path, attempt, data });
      },
      (error: Error) => {
        if (!controller.signal.aborted)
          setState({ path, attempt, error: error.message });
      },
    );
    return () => controller.abort();
  }, [path, attempt]);
  const current =
    state?.path === path && state.attempt === attempt ? state : undefined;
  return {
    data:
      keepDataOnReload && state?.path === path ? state.data : current?.data,
    error: current?.error,
    loading: Boolean(path && !current),
    reload: () => setAttempt((value) => value + 1),
  };
}

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error };
}

export const panel = "rounded-xl border border-border bg-surface p-4 sm:p-6";
export const formGrid = "grid gap-4 sm:grid-cols-2";
export const actionLink =
  "inline-flex min-h-10 items-center font-semibold text-primary hover:underline disabled:opacity-50";

export function Heading({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {children && <p className="mt-2 text-sm text-muted">{children}</p>}
      </div>
      {action}
    </header>
  );
}

export function Feedback({
  error,
  loading,
  retry,
  notice,
}: {
  error?: string;
  loading?: boolean;
  retry?: () => void;
  notice?: string;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="my-2 text-sm text-red-700 dark:text-red-300">
          {error}{" "}
          {retry && (
            <button type="button" className="underline" onClick={retry}>
              Try again
            </button>
          )}
        </p>
      )}
      {loading && (
        <p role="status" className="my-2 text-sm text-muted">
          Loading…
        </p>
      )}
      {notice && (
        <p role="status" className="my-2 text-sm font-medium text-primary">
          {notice}
        </p>
      )}
    </>
  );
}

export function Select({
  label,
  value,
  onChange,
  children,
  required,
  disabled,
  name,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  required?: boolean;
  disabled?: boolean;
  name?: string;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <select
        className={inputClass}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        disabled={disabled}
      >
        {children}
      </select>
    </label>
  );
}

export function PlacementFields({
  catalog,
  value,
  update,
  includeArm = true,
  departmentalArmsOnly = false,
  departmentOptional = false,
  required = true,
  levelsName,
}: {
  catalog: PlacementCatalog;
  value: Placement;
  update: (value: Placement) => void;
  includeArm?: boolean;
  departmentalArmsOnly?: boolean;
  departmentOptional?: boolean;
  required?: boolean;
  levelsName?: string;
}) {
  const level = catalog.levels.find(({ _id }) => _id === value.levelId);
  const departments = catalog.departments.filter(
    (item) => item.levelIds.includes(value.levelId) && item.active !== false,
  );
  const arms = catalog.arms.filter(
    (item) =>
      item.levelId === value.levelId &&
      (item.active !== false || item._id === value.armId) &&
      (!level?.usesDepartments ||
        departments.some(({ _id }) => _id === item.departmentId) ||
        item._id === value.armId),
  );
  return (
    <>
      <Select
        label={levelsName ?? "Class level"}
        value={value.levelId}
        onChange={(levelId) => update({ levelId, armId: "", departmentId: "" })}
        required={required}
      >
        <option value="">Select level</option>
        {catalog.levels
          .filter((item) => item.active !== false || item._id === value.levelId)
          .map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
              {item.active === false ? " (inactive)" : ""}
            </option>
          ))}
      </Select>
      {includeArm &&
        (level?.usesDepartments ||
          (!departmentalArmsOnly && arms.length > 0)) && (
          <Select
            label="Class arm"
            value={value.armId}
            onChange={(armId) => update({ ...value, armId, departmentId: "" })}
            required={required}
          >
            <option value="">Select class arm</option>
            {arms.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
                {level?.usesDepartments &&
                  item.departmentId &&
                  ` · ${departments.find(({ _id }) => _id === item.departmentId)?.name ?? "Department unavailable"}`}
                {item.active === false ? " (inactive)" : ""}
              </option>
            ))}
          </Select>
        )}
      {level?.usesDepartments && departmentOptional && (
        <Select
          label="Department (optional)"
          value={value.departmentId}
          onChange={(departmentId) => update({ ...value, departmentId })}
        >
          <option value="">All departments</option>
          {catalog.departments
            .filter(
              (item) =>
                item.levelIds.includes(value.levelId) &&
                (item.active !== false || item._id === value.departmentId),
            )
            .map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
                {item.active === false ? " (inactive)" : ""}
              </option>
            ))}
        </Select>
      )}
    </>
  );
}

export function SessionFields({
  sessions,
  sessionId,
  termId,
  update,
  required = false,
  all = false,
}: {
  sessions: AcademicSession[];
  sessionId: string;
  termId: string;
  update: (session: string, term: string) => void;
  required?: boolean;
  all?: boolean;
}) {
  return (
    <>
      <Select
        label="Session"
        value={sessionId}
        onChange={(value) => update(value, "")}
        required={required}
      >
        <option value="">{all ? "All sessions" : "Select session"}</option>
        {sessions.map((item) => (
          <option key={item._id} value={item._id}>
            {item.name} · {item.status}
          </option>
        ))}
      </Select>
      <Select
        label="Term"
        value={termId}
        onChange={(value) => update(sessionId, value)}
        required={required}
      >
        <option value="">{all ? "All terms" : "Select term"}</option>
        {sessions
          .find((item) => item._id === sessionId)
          ?.terms.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
      </Select>
    </>
  );
}

export function Pagination({
  data,
  update,
  pageSize,
  changePageSize,
}: {
  data: Page<unknown>;
  update: (page: number) => void;
  pageSize?: number;
  changePageSize?: (pageSize: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-muted">{data.total} records</p>
        {changePageSize && (
          <Select
            label="Rows per page"
            value={String(pageSize ?? data.pageSize)}
            onChange={(value) => changePageSize(Number(value))}
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>{size} per page</option>
            ))}
          </Select>
        )}
      </div>
      {(data.page > 1 || data.total > data.pageSize) && (
        <div className="flex items-center gap-2">
          <button
            className={secondaryClass}
            disabled={data.page <= 1}
            onClick={() => update(data.page - 1)}
          >
            Previous
          </button>
          <span>Page {data.page}</span>
          <button
            className={secondaryClass}
            disabled={data.page * data.pageSize >= data.total}
            onClick={() => update(data.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export async function send<T = void>(
  path: string,
  method: string,
  data?: unknown,
) {
  return api<T>(path, {
    method,
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
}
