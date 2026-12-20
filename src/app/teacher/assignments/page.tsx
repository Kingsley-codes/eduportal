"use client";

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
                <th>Class</th>
                <th>Responsibility</th>
                <th>Session</th>
                <th>Term</th>
              </tr>
            </thead>
            <tbody>
              {resource.data.map((item) => (
                <tr key={item._id}>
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
                </tr>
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
    </div>
  );
}
