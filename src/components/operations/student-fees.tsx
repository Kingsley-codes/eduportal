"use client";

import { useState } from "react";
import Dialog from "@/components/dialog";
import { secondaryClass } from "@/lib/api";
import { naira } from "@/lib/money";
import {
  actionLink,
  Feedback,
  Heading,
  Select,
  tableClass,
  useResource,
} from "./shared";

export type FeeStudent = {
  _id: string;
  firstName: string;
  lastName: string;
  StudentID?: string;
  studentID?: string;
};
export type Assessment = {
  _id: string;
  studentId: string;
  sessionName: string;
  termName: string;
  className: string;
  items: { name: string; description?: string; amountKobo: number }[];
  totalKobo?: number;
  status: "configured" | "not_configured";
  student?: FeeStudent;
};

export function AssessmentTable({ items }: { items: Assessment[] }) {
  const [detail, setDetail] = useState<Assessment>();
  if (!items.length)
    return (
      <p className="p-4 text-sm text-muted">
        No fee assessments for this selection.
      </p>
    );
  return (
    <>
      <div className="overflow-x-auto">
        <table className={tableClass}>
          <thead className="bg-tint">
            <tr>
              <th>Session and term</th>
              <th>Class</th>
              <th>Assessed fees</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                <td>
                  {item.sessionName} · {item.termName}
                  {item.student && (
                    <div className="text-xs text-muted">
                      {item.student.firstName} {item.student.lastName} ·{" "}
                      {item.student.StudentID ?? item.student.studentID}
                    </div>
                  )}
                </td>
                <td>{item.className}</td>
                <td>
                  {item.totalKobo === undefined
                    ? "Fee structure unavailable"
                    : naira(item.totalKobo)}
                </td>
                <td>
                  <button
                    className={actionLink}
                    onClick={() => setDetail(item)}
                  >
                    View details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detail && (
        <Dialog
          label="Student fee assessment"
          onClose={() => setDetail(undefined)}
        >
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">
              {detail.sessionName} · {detail.termName}
            </h2>
            {detail.totalKobo === undefined ? (
              <p className="text-sm text-muted">
                No approved fee structure applied to this enrollment when the
                term became active.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-border">
                  {detail.items.map((line) => (
                    <li
                      key={line.name}
                      className="flex justify-between gap-3 py-2 text-sm"
                    >
                      <div className="font-medium">
                        {line.name}
                        {line.description && (
                          <p className="text-xs font-normal text-muted">
                            {line.description}
                          </p>
                        )}
                      </div>
                      <span>{naira(line.amountKobo)}</span>
                    </li>
                  ))}
                </ul>
                <p className="font-semibold">
                  Assessed total · {naira(detail.totalKobo)}
                </p>
              </>
            )}
            <button
              className={secondaryClass}
              onClick={() => setDetail(undefined)}
            >
              Close
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

export function StudentFees({ category }: { category: "student" | "parent" }) {
  const resource = useResource<{ items: Assessment[]; students: FeeStudent[] }>(
    `/api/${category}/fees`,
  );
  const [choice, setChoice] = useState("");
  const studentId = choice || resource.data?.students[0]?._id;
  return (
    <div className="space-y-5">
      <Heading title="Term fees">
        Review the itemized fees assessed for each term.
      </Heading>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data && (
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          {category === "parent" && resource.data.students.length > 0 && (
            <div className="max-w-sm p-4">
              <Select
                label="Child"
                value={studentId ?? ""}
                onChange={setChoice}
              >
                {resource.data.students.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.firstName} {item.lastName}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <AssessmentTable
            items={resource.data.items.filter(
              (item) => item.studentId === studentId,
            )}
          />
        </section>
      )}
    </div>
  );
}
