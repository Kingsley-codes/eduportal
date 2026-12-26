"use client";

import { ResponsiveTable, TableCell } from "@/components/operations/responsive-table";
import { useState, type FormEvent } from "react";
import Dialog from "@/components/dialog";
import { buttonClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  Pagination,
  Select,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";
import type { RosterStudent } from "../teaching";

type FamilyLink = {
  studentId: string;
  parentId: string;
  status: "pending" | "approved";
  name: string;
  email: string;
};

export function TeacherRelationships({
  base,
  roster,
}: {
  base: string;
  roster: RosterStudent[];
}) {
  const resource = useResource<FamilyLink[]>(`${base}/relationships`);
  const action = useAction();
  const [selected, setSelected] = useState<FamilyLink | "new">();
  const [student, setStudent] = useState("");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const name = (id: string) =>
    roster.find(({ studentId }) => studentId === id)?.name ?? "Student";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!selected) return;
    void action.run(async () => {
      await send(`${base}/relationships`, "POST", {
        verified: form.has("verified"),
        ...(selected === "new"
          ? { studentId: student, parentEmail: form.get("email") }
          : { studentId: selected.studentId, parentId: selected.parentId }),
      });
      setNotice(
        selected === "new" ? "Family link created." : "Family link approved.",
      );
      setSelected(undefined);
      resource.reload();
    });
  }
  return (
    <section className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Family links</h2>
        <button
          className={buttonClass}
          type="button"
          disabled={!roster.length}
          onClick={() => {
            setStudent("");
            setSelected("new");
          }}
        >
          Create family link
        </button>
      </div>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {resource.data?.length ? (
        <>
        <ResponsiveTable label="Family links" className="rounded-lg border border-border">
          <thead role="rowgroup" className="bg-tint">
            <tr role="row">
              <th role="columnheader" scope="col">Student</th>
              <th role="columnheader" scope="col">Parent or guardian</th>
              <th role="columnheader" scope="col">Status</th>
              <th role="columnheader" scope="col">Action</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {resource.data.slice((page - 1) * pageSize, page * pageSize).map((item) => (
              <tr role="row" key={`${item.parentId}-${item.studentId}-${item.status}`}>
                <th role="rowheader" scope="row" className="font-medium">
                  {name(item.studentId)}
                </th>
                <TableCell label="Parent or guardian">
                  {item.name}
                  <div className="text-xs text-muted">{item.email}</div>
                </TableCell>
                <TableCell label="Status">
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${item.status === "pending" ? "bg-tint" : "bg-tint text-primary"}`}
                  >
                    {item.status === "pending"
                      ? "Pending verification"
                      : "Approved"}
                  </span>
                </TableCell>
                <TableCell label="Action">
                  {item.status === "pending" && (
                    <button
                      type="button"
                      className={secondaryClass}
                      onClick={() => setSelected(item)}
                    >
                      Review
                    </button>
                  )}
                </TableCell>
              </tr>
            ))}
          </tbody>
        </ResponsiveTable>
        <Pagination data={{ items: resource.data, total: resource.data.length, page, pageSize }} update={setPage} pageSize={pageSize} changePageSize={(value) => { setPageSize(value); setPage(1); }} />
        </>
      ) : (
        resource.data && (
          <p className="text-sm text-muted">
            No family links or pending requests for this class.
          </p>
        )
      )}
      {selected && (
        <Dialog
          label={
            selected === "new" ? "Create family link" : "Approve family link"
          }
          onClose={() => setSelected(undefined)}
        >
          <form onSubmit={submit} className="space-y-4 p-5">
            <h2 className="text-lg font-semibold">
              {selected === "new"
                ? "Create family link"
                : "Approve family link"}
            </h2>
            {selected === "new" ? (
              <>
                <Select
                  label="Student"
                  value={student}
                  onChange={setStudent}
                  required
                >
                  <option value="">Choose a student</option>
                  {roster.map((item) => (
                    <option key={item.studentId} value={item.studentId}>
                      {item.name} · {item.admissionNumber}
                    </option>
                  ))}
                </Select>
                <Field
                  label="Parent account email"
                  type="email"
                  name="email"
                  required
                />
              </>
            ) : (
              <p className="text-sm">
                {selected.name} ({selected.email}) requested a link to{" "}
                {name(selected.studentId)}.
              </p>
            )}
            <label className="flex items-start gap-2 text-sm">
              <input
                className="mt-1"
                type="checkbox"
                name="verified"
                required
              />
              I verified that this person is the student’s parent or guardian.
            </label>
            <Feedback error={action.error} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={secondaryClass}
                onClick={() => setSelected(undefined)}
              >
                Cancel
              </button>
              <button className={buttonClass} disabled={action.busy}>
                {action.busy
                  ? "Saving…"
                  : selected === "new"
                    ? "Create link"
                    : "Approve link"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
