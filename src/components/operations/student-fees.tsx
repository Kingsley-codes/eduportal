"use client";

import { ResponsiveTable, TableCell } from "./responsive-table";
import { useState } from "react";
import Dialog from "@/components/dialog";
import { PersonName, RecordRow } from "./record-table";
import { secondaryClass } from "@/lib/api";
import { naira } from "@/lib/money";
import { Feedback, Heading, Select, useResource } from "./shared";

export type FeeStudent = {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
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

export function AssessmentTable({
  items,
  showStudent = false,
}: {
  items: Assessment[];
  showStudent?: boolean;
}) {
  const [detail, setDetail] = useState<Assessment>();
  if (!items.length)
    return (
      <p className="p-4 text-sm text-muted">
        No fee assessments for this selection.
      </p>
    );
  return (
    <>
      <ResponsiveTable label="Fee assessments">
        <thead role="rowgroup" className="bg-tint">
          <tr role="row">
            {showStudent && <th role="columnheader" scope="col">Student ID</th>}
            {showStudent && <th role="columnheader" scope="col">Student</th>}
            <th role="columnheader" scope="col">Session and term</th>
            <th role="columnheader" scope="col">Class</th>
            <th role="columnheader" scope="col">Assessed fees</th>
            <th role="columnheader" scope="col">Actions</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((item) => (
            <RecordRow
              key={item._id}
              id={
                showStudent
                  ? (item.student?.StudentID ?? item.student?.studentID)
                  : undefined
              }
              heading={
                showStudent
                  ? undefined
                  : `${item.sessionName} · ${item.termName}`
              }
              label={
                item.student
                  ? `${item.student.firstName} ${item.student.lastName}`
                  : `${item.sessionName} ${item.termName}`
              }
              onView={() => setDetail(item)}
            >
              {showStudent && (
                <TableCell label="Student">
                  {item.student ? (
                    <PersonName
                      name={`${item.student.firstName} ${item.student.lastName}`}
                      email={item.student.email}
                    />
                  ) : (
                    "—"
                  )}
                </TableCell>
              )}
              {showStudent && (
                <TableCell label="Session and term">
                  {item.sessionName} · {item.termName}
                </TableCell>
              )}
              <TableCell label="Class">{item.className}</TableCell>
              <TableCell label="Assessed fees">
                {item.totalKobo === undefined
                  ? "Fee structure unavailable"
                  : naira(item.totalKobo)}
              </TableCell>
            </RecordRow>
          ))}
        </tbody>
      </ResponsiveTable>
      {detail && (
        <Dialog
          label="Student fee assessment"
          onClose={() => setDetail(undefined)}
        >
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">
              {detail.sessionName} · {detail.termName}
            </h2>
            {showStudent && detail.student && (
              <PersonName
                name={`${detail.student.firstName} ${detail.student.lastName}`}
                email={detail.student.email}
              />
            )}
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
