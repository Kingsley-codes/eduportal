"use client";

import { useState, type FormEvent } from "react";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import {
  Feedback,
  Field,
  PlacementFields,
  Select,
  panel,
  send,
  useAction,
  useResource,
  type Placement,
  type PlacementCatalog,
} from "@/components/operations/shared";
import {
  ReportSummary,
  type Report,
} from "@/components/operations/report-summary";
import type { RosterStudent } from "../teaching";

type Props = {
  base: string;
  roster: RosterStudent[];
  dirty: (value: boolean) => void;
};

function ReportForm({
  path,
  report,
  dirty,
  saved,
}: {
  path: string;
  report: Report | undefined;
  dirty: Props["dirty"];
  saved: () => void;
}) {
  const action = useAction();
  const [showPreview, setShowPreview] = useState(false);
  const preview = useResource<Report["snapshot"]>(
    showPreview ? `${path}/preview` : null,
  );
  const editable = !report || ["draft", "returned"].includes(report.status);
  return (
    <form
      className={`${panel} space-y-3`}
      onChange={() => dirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(
          event.currentTarget,
          (event.nativeEvent as SubmitEvent).submitter,
        );
        void action.run(async () => {
          await send(path, "PATCH", {
            comment: form.get("comment"),
            version: report?.version ?? 0,
            submit: form.get("submit") === "yes",
          });
          dirty(false);
          saved();
        });
      }}
    >
      <h2 className="font-semibold capitalize">
        {report?.status ?? "New draft"}
      </h2>
      {report?.reviewNote && (
        <p className="rounded-lg bg-tint p-3 text-sm">
          Reviewer feedback · {report.reviewNote}
        </p>
      )}
      <label className="grid gap-2 text-sm font-medium">
        Class teacher comment
        <textarea
          className={inputClass}
          name="comment"
          defaultValue={report?.comment}
          disabled={!editable}
          maxLength={2000}
          rows={4}
          required
        />
      </label>
      <Feedback
        error={preview.error}
        loading={preview.loading}
        retry={preview.reload}
      />
      <ReportSummary data={showPreview ? preview.data : report?.snapshot} />
      <Feedback error={action.error} />
      {editable && (
        <>
          <p className="text-sm text-muted">
            Submission requires complete published marks and a configured
            grading scale.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={secondaryClass}
              onClick={() => setShowPreview(!showPreview)}
            >
              {showPreview ? "Close preview" : "Preview report"}
            </button>
            <button
              name="submit"
              value="no"
              className={secondaryClass}
              disabled={action.busy}
            >
              Save draft
            </button>
            <button
              name="submit"
              value="yes"
              className={buttonClass}
              disabled={action.busy}
            >
              {report?.status === "returned"
                ? "Resubmit report"
                : "Submit for review"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}

function StudentPicker({
  roster,
  active,
  change,
}: {
  roster: RosterStudent[];
  active: string;
  change: (id: string) => void;
}) {
  return (
    <div className="max-w-lg">
      <Select label="Student" value={active} onChange={change}>
        <option value="">Select a student</option>
        {roster.map((student) => (
          <option key={student.enrollmentId} value={student.enrollmentId}>
            {student.name}
          </option>
        ))}
      </Select>
    </div>
  );
}

export function TeacherReports({ base, roster, dirty }: Props) {
  const resource = useResource<Report[]>(`${base}/reports`, true);
  const [student, setStudent] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [notice, setNotice] = useState("");
  const report = resource.data?.find(
    ({ enrollmentId }) => enrollmentId === student,
  );
  function flag(value: boolean) {
    setUnsaved(value);
    dirty(value);
  }
  return (
    <div className="space-y-4">
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      <StudentPicker
        roster={roster}
        active={student}
        change={(id) => {
          if (
            unsaved &&
            !window.confirm("Discard your unsaved report changes?")
          )
            return;
          flag(false);
          setStudent(id);
          setNotice("");
        }}
      />
      {resource.data && student && (
        <ReportForm
          key={`${student}-${report?.version ?? 0}`}
          path={`${base}/reports/${student}`}
          report={report}
          dirty={flag}
          saved={() => {
            setNotice("Report saved.");
            resource.reload();
          }}
        />
      )}
    </div>
  );
}

type PromotionOptions = PlacementCatalog & {
  finalTerm: boolean;
  enrollments: {
    _id: string;
    levelId: string;
    armId?: string;
    departmentId?: string;
    promotion?: Partial<Placement> & { decision: string; reason: string };
  }[];
};

function PromotionForm({
  path,
  catalog,
  id,
  dirty,
  saved,
}: {
  path: string;
  catalog: PromotionOptions;
  id: string;
  dirty: Props["dirty"];
  saved: () => void;
}) {
  const enrollment = catalog.enrollments.find(({ _id }) => _id === id);
  const original = enrollment?.promotion;
  const [decision, setDecision] = useState(original?.decision ?? "");
  const [placement, setPlacement] = useState<Placement>({
    levelId: original?.levelId ?? "",
    armId: original?.armId ?? "",
    departmentId: original?.departmentId ?? "",
  });
  const action = useAction();
  const approvedLevels = catalog.levels.filter(({ _id }) =>
    decision === "repeat"
      ? _id === enrollment?.levelId
      : _id !== enrollment?.levelId,
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    void action.run(async () => {
      await send(path, "PATCH", { ...placement, decision, reason });
      dirty(false);
      saved();
    });
  }
  return (
    <form className={`${panel} space-y-4`} onSubmit={submit}>
      <Select
        label="Decision"
        value={decision}
        required
        onChange={(value) => {
          setDecision(value);
          setPlacement(
            value === "repeat"
              ? {
                  levelId: enrollment?.levelId ?? "",
                  armId: enrollment?.armId ?? "",
                  departmentId: enrollment?.departmentId ?? "",
                }
              : { levelId: "", armId: "", departmentId: "" },
          );
          dirty(true);
        }}
      >
        <option value="">Select decision</option>
        <option value="promote">Promoted</option>
        <option value="repeat">Not promoted</option>
      </Select>
      {decision && (
        <div className="grid gap-3 sm:grid-cols-2">
          <PlacementFields
            catalog={{ ...catalog, levels: approvedLevels }}
            value={placement}
            update={(value) => {
              setPlacement(value);
              dirty(true);
            }}
            levelsName="Next session level"
          />
        </div>
      )}
      <Field
        label="Reason"
        name="reason"
        required
        maxLength={500}
        defaultValue={original?.reason}
        onChange={() => dirty(true)}
      />
      <Feedback error={action.error} />
      <button
        className={buttonClass}
        disabled={action.busy || !placement.levelId}
      >
        Save decision
      </button>
    </form>
  );
}

export function TeacherPromotions({ base, roster, dirty }: Props) {
  const resource = useResource<PromotionOptions>(`${base}/promotions`);
  const [student, setStudent] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [notice, setNotice] = useState("");
  function flag(value: boolean) {
    setUnsaved(value);
    dirty(value);
  }
  return (
    <div className="space-y-4">
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {resource.data && !resource.data.finalTerm && (
        <p className={panel}>
          Class teacher promotion decisions open in the final term.
        </p>
      )}
      {resource.data?.finalTerm && (
        <>
          <StudentPicker
            roster={roster}
            active={student}
            change={(id) => {
              if (
                unsaved &&
                !window.confirm("Discard your unsaved promotion decision?")
              )
                return;
              flag(false);
              setStudent(id);
              setNotice("");
            }}
          />
          {student && (
            <PromotionForm
              key={student}
              path={`${base}/promotions/${student}`}
              catalog={resource.data}
              id={student}
              dirty={flag}
              saved={() => {
                setNotice("Promotion decision saved.");
                resource.reload();
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
