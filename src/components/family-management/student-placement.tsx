"use client";

import { useState } from "react";
import Dialog from "@/components/dialog";
import {
  actionLink,
  Feedback,
  Field,
  panel,
  PlacementFields,
  send,
  tableClass,
  useAction,
  useResource,
  type Catalog,
  type Placement,
} from "@/components/operations/shared";
import { buttonClass, secondaryClass } from "@/lib/api";

type Student = {
  _id: string;
  firstName: string;
  lastName: string;
  StudentID?: string;
  studentID?: string;
  class?: string;
  levelId?: string;
  enrollment: { armId?: string; departmentId?: string } | null;
  missing: string[];
};

function Assignment({
  student,
  catalog,
  close,
  saved,
}: {
  student: Student;
  catalog: Catalog;
  close: () => void;
  saved: () => void;
}) {
  const levelId = student.levelId ?? "";
  const [placement, setPlacement] = useState<Placement>({
    levelId,
    armId:
      catalog.arms.find(
        (arm) =>
          arm.active &&
          arm.levelId === levelId &&
          arm._id === student.enrollment?.armId,
      )?._id ?? "",
    departmentId:
      catalog.departments.find(
        (department) =>
          department.active &&
          department.levelIds.includes(levelId) &&
          department._id === student.enrollment?.departmentId,
      )?._id ?? "",
  });
  const action = useAction();
  return (
    <Dialog
      label="Assign placement"
      onClose={() => {
        if (!action.busy) close();
      }}
    >
      <h2 className="text-xl font-semibold">Assign placement</h2>
      <p className="mb-4 mt-2 text-sm text-muted">
        {student.firstName} {student.lastName} · Current academic session
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void action.run(async () => {
            await send("/api/admin/academics/enrollments", "POST", {
              studentId: student._id,
              ...placement,
            });
            saved();
          });
        }}
      >
        <PlacementFields
          catalog={catalog}
          value={placement}
          update={setPlacement}
        />
        <Feedback error={action.error} />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={action.busy}
            className={secondaryClass}
            onClick={close}
          >
            Cancel
          </button>
          <button disabled={action.busy} className={buttonClass}>
            {action.busy ? "Assigning…" : "Assign placement"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const pageSize = 20;

export default function StudentPlacement({
  onAssigned,
}: {
  onAssigned: () => void;
}) {
  const catalog = useResource<Catalog>("/api/admin/academics");
  const activeTerm = catalog.data?.school?.activeTermId;
  const roster = useResource<Student[]>(
    activeTerm ? "/api/admin/academics/enrollments?needsPlacement=true" : null,
  );
  const [student, setStudent] = useState<Student>();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const students = roster.data?.filter((item) =>
    `${item.firstName} ${item.lastName} ${item.StudentID ?? item.studentID ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const lastPage = Math.max(1, Math.ceil((students?.length ?? 0) / pageSize));
  const currentPage = Math.min(page, lastPage);

  return (
    <section aria-label="Students needing placement" className={panel}>
      <Feedback
        loading={catalog.loading}
        error={catalog.error}
        retry={catalog.reload}
      />
      <Feedback
        loading={roster.loading}
        error={roster.error}
        retry={roster.reload}
        notice={notice}
      />
      {catalog.data && !activeTerm && (
        <p className="text-sm text-muted">
          Activate an academic term before assigning placements.
        </p>
      )}
      {students && (
        <div className="space-y-4">
          <Field
            label="Search students needing placement"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          {students.length === 0 ? (
            <p className="text-sm text-muted">
              {search.trim()
                ? "No matching students."
                : "All active students have a placement."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className={tableClass}>
                <thead className="bg-tint">
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Class</th>
                    <th scope="col">Missing</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students
                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                    .map((item) => (
                      <tr key={item._id}>
                        <td>
                          {item.firstName} {item.lastName}
                          <div className="text-xs text-muted">
                            {item.StudentID ?? item.studentID}
                          </div>
                        </td>
                        <td>{item.class || "—"}</td>
                        <td>{item.missing.join(", ")}</td>
                        <td>
                          <button
                            className={actionLink}
                            aria-haspopup="dialog"
                            aria-label={`Assign placement for ${item.firstName} ${item.lastName}`}
                            onClick={() => {
                              setNotice("");
                              setStudent(item);
                            }}
                          >
                            Assign placement
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
          {lastPage > 1 && (
            <div className="flex items-center gap-3 text-sm">
              <button
                className={secondaryClass}
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </button>
              Page {currentPage} of {lastPage}
              <button
                className={secondaryClass}
                disabled={currentPage === lastPage}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
      {student && catalog.data && (
        <Assignment
          student={student}
          catalog={catalog.data}
          close={() => setStudent(undefined)}
          saved={() => {
            setStudent(undefined);
            setNotice(
              `Placement assigned to ${student.firstName} ${student.lastName}.`,
            );
            roster.reload();
            onAssigned();
          }}
        />
      )}
    </section>
  );
}
