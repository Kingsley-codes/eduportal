import { scrollTableClass } from "./responsive-table";

export type Report = {
  _id: string;
  enrollmentId: string;
  version: number;
  status: string;
  comment: string;
  reviewNote?: string;
  principalComment?: string;
  pendingRevision?: { snapshot: Report["snapshot"]; reason: string; createdAt: string } | null;
  history?: { snapshot?: Report["snapshot"]; changedAt: string; reason: string; version?: number }[];
  snapshot?: {
    name: string;
    admissionNumber: string;
    className: string;
    department?: string;
    average: number;
    position?:number;
    promotion: string | null;
    subjects: {
      subjectId: string;
      name: string;
      total: number;
      average?:number;
      grade: string;
      position: number;
      components: { label: string; maxUnits: number; units: number }[];
    }[];
    attendance: { subjectId: string | null; present: number; absent: number }[];
  };
};

export function ReportSummary({ data }: { data: Report["snapshot"] }) {
  if (!data) return null;
  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-semibold">{data.name}</h3>
        <p className="text-sm text-muted">
          {[data.admissionNumber, data.className, data.department]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className={scrollTableClass}>
          <thead className="bg-tint">
            <tr>
              <th>Subject</th>
              <th>Marks</th>
              <th>Class average</th><th>Total</th>
              <th>Grade</th>
              <th>Position</th>
            </tr>
          </thead>
          <tbody>
            {data.subjects.map((subject) => (
              <tr key={subject.subjectId}>
                <th scope="row">{subject.name}</th>
                <td>
                  {subject.components
                    .map(
                      ({ label, units, maxUnits }) =>
                        `${label} ${units / 100}/${maxUnits / 100}`,
                    )
                    .join(" · ")}
                </td>
                <td>{subject.average === undefined ? "—" : (subject.average/100).toFixed(1)}</td><td>{subject.total / 100}</td>
                <td>{subject.grade}</td>
                <td>{subject.position}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">
        Overall average {(data.average / 100).toFixed(2)}% {data.position && " · Overall position "+data.position}
      </p>
      <ul className="text-sm text-muted">
        {data.attendance.map(({ subjectId, present, absent }) => (
          <li key={subjectId ?? "class"}>
            {data.subjects.find((item) => item.subjectId === subjectId)?.name ??
              "Class"}{" "}
            attendance · {present} present, {absent} absent
          </li>
        ))}
      </ul>
      {data.promotion && (
        <p className="text-sm">
          {data.promotion === "promote" ? "Promoted" : "Not promoted"}
        </p>
      )}
    </div>
  );
}
