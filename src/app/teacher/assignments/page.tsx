"use client";

import { useState } from "react";
import {
  RecordDetails,
  RecordRow,
  recordReference,
} from "@/components/operations/record-table";
import {
  Feedback,
  Heading,
  tableClass,
  useResource,
} from "@/components/operations/shared";

type Assignment = {
  _id: string;
  className: string;
  subjectName?: string;
  session: string;
  term: string;
  active: boolean;
};

export default function TeacherAssignmentsPage() {
  const resource = useResource<Assignment[]>("/api/teacher/assignments");
  const [selected, setSelected] = useState<Assignment>();
  return (
    <div className="space-y-5">
      <Heading title="Teaching assignments">
        Review your class and subject responsibilities by term.
      </Heading>
      <Feedback
        error={resource.error}
        retry={resource.reload}
        loading={resource.loading}
      />
      {resource.data?.length ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className={tableClass}>
            <thead className="bg-tint">
              <tr>
                <th>Assignment ID</th>
                <th>Class</th>
                <th>Responsibility</th>
                <th>Session</th>
                <th>Term</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {resource.data.map((item) => (
                <RecordRow
                  key={item._id}
                  id={recordReference("ASG", item._id)}
                  label={item.className}
                  onView={() => setSelected(item)}
                >
                  <td>{item.className}</td>
                  <td>{item.subjectName ?? "Class teacher"}</td>
                  <td>{item.session}</td>
                  <td>
                    {item.term}
                    {item.active && (
                      <span className="ml-2 font-medium text-primary">
                        Current term
                      </span>
                    )}
                  </td>
                </RecordRow>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        resource.data && (
          <p className="text-sm text-muted">
            You have no teaching assignments.
          </p>
        )
      )}
      {selected && (
        <RecordDetails
          title="Teaching assignment"
          close={() => setSelected(undefined)}
          fields={[
            ["Assignment ID", recordReference("ASG", selected._id)],
            ["Class", selected.className],
            ["Responsibility", selected.subjectName ?? "Class teacher"],
            ["Session", selected.session],
            ["Term", selected.term],
            [
              "Status",
              selected.active ? "Current term" : "Outside the current term",
            ],
          ]}
        />
      )}
    </div>
  );
}
