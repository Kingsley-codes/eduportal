"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import Dialog from "@/components/dialog";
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
import { scrollTableClass } from "@/components/operations/responsive-table";

type Component = {
  _id: string;
  kind: "assignment" | "test" | "exam";
  label: string;
  maxUnits: number;
  published: boolean;
  publishedBefore: boolean;
  task?: {
    instructions: string;
    deadline: string;
    status: "draft" | "published";
    photos?: unknown[];
  };
};
type Book = {
  _id: string;
  subjectName: string;
  version: number;
  components: Component[];
  average: number | null;
  students: {
    enrollmentId: string;
    name: string;
    admissionNumber: string;
    total: number | null;
    grade: string | null;
    scores: { componentId: string; units: number; feedback?: string }[];
  }[];
};
const marks = (units: number | null) =>
  units === null ? "—" : String(Number((units / 100).toFixed(2)));
const componentKinds = ["assignment", "test", "exam"] as const;

function AssessmentForm({
  base,
  book,
  saved,
  dirty,
}: {
  base: string;
  book?: Book;
  saved: () => void;
  dirty: (value: boolean) => void;
}) {
  const action = useAction();
  const [rows, setRows] = useState(
    () =>
      book?.components.map((item) => ({
        key: item._id,
        label: item.label,
        kind: item.kind,
        marks: marks(item.maxUnits),
      })) ?? [
        {
          key: "first",
          label: "",
          kind: "assignment" as Component["kind"],
          marks: "",
        },
      ],
  );
  function change(key: string, patch: Partial<(typeof rows)[number]>) {
    setRows((old) =>
      old.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
    dirty(true);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      await send(`${base}/assessment`, "PATCH", {
        version: book?.version ?? 0,
        components: rows.map(({ label, kind, marks }) => ({
          label,
          kind,
          marks,
        })),
      });
      dirty(false);
      saved();
    });
  }
  return (
    <form className={`${panel} space-y-4`} onSubmit={submit}>
      <h2 className="font-semibold">Assessment structure</h2>
      <p className="text-sm text-muted">
        Allocate exactly 100 marks across up to five assignments, two tests, and
        one exam.
      </p>
      {rows.map((row, index) => (
        <div
          key={row.key}
          className="grid items-end gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]"
        >
          <Field
            label={`Component ${index + 1}`}
            value={row.label}
            maxLength={80}
            required
            onChange={(event) => change(row.key, { label: event.target.value })}
          />
          <Select
            label="Type"
            value={row.kind}
            onChange={(kind) =>
              change(row.key, { kind: kind as Component["kind"] })
            }
          >
            {componentKinds.map((kind) => (
              <option key={kind} value={kind}>
                {kind[0].toUpperCase() + kind.slice(1)}
              </option>
            ))}
          </Select>
          <Field
            label="Maximum marks"
            type="number"
            min="0.01"
            max="100"
            step=".01"
            value={row.marks}
            required
            onChange={(event) => change(row.key, { marks: event.target.value })}
          />
          <button
            type="button"
            className={secondaryClass}
            disabled={rows.length < 2}
            onClick={() => {
              setRows(rows.filter(({ key }) => key !== row.key));
              dirty(true);
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <p className="text-sm font-medium">
        {rows.reduce(
          (sum, row) => sum + Math.round(Number(row.marks) * 100),
          0,
        ) / 100}{" "}
        / 100 marks
      </p>
      <Feedback error={action.error} />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={secondaryClass}
          disabled={rows.length >= 8}
          onClick={() => {
            setRows([
              ...rows,
              {
                key: crypto.randomUUID(),
                label: "",
                kind: "assignment",
                marks: "",
              },
            ]);
            dirty(true);
          }}
        >
          Add component
        </button>
        <button className={buttonClass} disabled={action.busy}>
          Save structure
        </button>
      </div>
    </form>
  );
}

function AssignmentForm({
  path,
  item,
  version,
  today,
  end,
  saved,
  dirty,
  close,
}: {
  path: string;
  item: Component;
  version: number;
  today: string;
  end: string;
  saved: () => void;
  dirty: (value: boolean) => void;
  close: () => void;
}) {
  const action = useAction();
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [removedPhotos, setRemovedPhotos] = useState<number[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const keptCount = (item.task?.photos?.length ?? 0) - removedPhotos.length;
  useEffect(() => {
    const urls = newPhotos.map((file) => URL.createObjectURL(file));
    setPhotoUrls(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [newPhotos]);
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
          if (newPhotos.length + keptCount > 3) throw new Error("Choose no more than three images.");
          form.set("version", String(version));
          form.set("removePhotoIndexes", JSON.stringify(removedPhotos));
          newPhotos.forEach((file) => form.append("photos", file));
          await api(`${path}/assignment`, { method: "PATCH", body: form });
          dirty(false);
          saved();
        });
      }}
    >
      <div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{item.task ? item.label : `Create ${item.label}`}</h2><button type="button" className={secondaryClass} onClick={close}>Close</button></div>
      <p className="text-sm text-muted">
        {marks(item.maxUnits)} marks
        {item.task &&
          (item.task.status === "published" ? " · Published" : " · Draft")}
      </p>
      <label className="grid gap-2 text-sm font-medium">
        Instructions
        <textarea
          name="instructions"
          defaultValue={item.task?.instructions}
          required
          maxLength={4000}
          rows={4}
          className={inputClass}
        />
      </label>
      <div className="max-w-xs">
        <Field
          label="Due date"
          name="deadline"
          type="date"
          min={today}
          max={end}
          defaultValue={item.task?.deadline}
          required
        />
      </div>
      <section className="space-y-3" aria-labelledby="context-images-title">
        <div className="flex items-end justify-between gap-3">
          <div><h3 id="context-images-title" className="text-sm font-semibold">Context images <span className="font-normal text-muted">(optional)</span></h3><p className="mt-1 text-xs text-muted">Add photos students need to complete this assignment. JPG or PNG, up to 3 images.</p></div>
          <span className="shrink-0 rounded-full bg-tint px-2.5 py-1 text-xs font-medium text-muted">{keptCount + newPhotos.length} / 3</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {item.task?.photos?.map((_, index) => !removedPhotos.includes(index) && <div key={`old-${index}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-tint"><img src={`${path}/assignment/photos/${index}`} alt={`Existing context image ${index + 1}`} className="h-full w-full object-cover" /><span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white">Image {index + 1}</span><button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => { setRemovedPhotos((items) => [...items, index]); dirty(true); }} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/70 text-white shadow-sm transition hover:bg-black"><X size={16} /></button></div>)}
          {newPhotos.map((file, index) => <div key={`${file.name}-${index}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-tint"><img src={photoUrls[index]} alt={`New context image ${index + 1}`} className="h-full w-full object-cover" /><span className="absolute bottom-2 left-2 max-w-[75%] truncate rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white">{file.name}</span><button type="button" aria-label={`Remove new image ${index + 1}`} onClick={() => { setNewPhotos((items) => items.filter((_, position) => position !== index)); dirty(true); }} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/70 text-white shadow-sm transition hover:bg-black"><X size={16} /></button></div>)}
          {keptCount + newPhotos.length < 3 && <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background px-4 text-center transition hover:border-primary hover:bg-tint/40 focus-within:border-primary">
            <span className="grid size-10 place-items-center rounded-full bg-tint text-primary"><ImagePlus size={19} aria-hidden="true" /></span>
            <span><span className="block text-sm font-semibold text-foreground">Add images</span><span className="mt-0.5 block text-xs text-muted">Browse JPG or PNG</span></span>
            <input className="sr-only" type="file" accept="image/jpeg,image/png" multiple onChange={(event) => { const chosen = Array.from(event.target.files ?? []).slice(0, Math.max(0, 3 - keptCount)); setNewPhotos((current) => [...current, ...chosen].slice(0, Math.max(0, 3 - keptCount))); dirty(true); event.currentTarget.value = ""; }} />
          </label>}
        </div>
      </section>      <Feedback error={action.error} />
      <div className="flex flex-wrap gap-2">
        {item.task?.status !== "published" && (
          <button
            className={secondaryClass}
            name="status"
            value="draft"
            disabled={action.busy}
          >
            Save draft
          </button>
        )}
        <button
          className={buttonClass}
          name="status"
          value="published"
          disabled={action.busy}
        >
          {item.task?.status === "published"
            ? "Update assignment"
            : "Publish assignment"}
        </button>
      </div>
    </form>
  );
}

function canEditAssessment(book: Book) {
  return (
    !book.components.some((item) => item.task || item.publishedBefore) &&
    !book.students.some((item) => item.scores.length > 0)
  );
}

export function StudentAssignments({
  base,
  today,
  end,
  dirty,
}: {
  base: string;
  today: string;
  end: string;
  dirty: (value: boolean) => void;
}) {
  const resource = useResource<Book[]>(`${base}/coursework`, true);
  const [componentId, setComponentId] = useState("");
  const [configure, setConfigure] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const book = resource.data?.[0];
  const slots =
    book?.components.filter(({ kind }) => kind === "assignment") ?? [];
  const current = slots.find(({ _id }) => _id === componentId);
  const canConfigure = !book || canEditAssessment(book);

  function flag(value: boolean) {
    setUnsaved(value);
    dirty(value);
  }

  function discardEditor() {
    flag(false);
    setComponentId("");
    setConfigure(false);
  }
  function closeEditor() {
    if (unsaved) setConfirmDiscard(true);
    else discardEditor();
  }

  function saved(message: string) {
    flag(false);
    setComponentId("");
    setConfigure(false);
    setNotice(message);
    resource.reload();
  }

  return (
    <div className="space-y-4">
      {confirmDiscard && <Dialog label="Discard assignment changes" onClose={() => setConfirmDiscard(false)}><div className="space-y-4"><div><h2 className="text-lg font-semibold">Discard assignment changes?</h2><p className="mt-1 text-sm text-muted">Your edits will be lost.</p></div><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={() => setConfirmDiscard(false)}>Keep editing</button><button type="button" className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white" onClick={() => { setConfirmDiscard(false); discardEditor(); }}>Discard changes</button></div></div></Dialog>}
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {(configure || current) && (
        <button type="button" className={secondaryClass} onClick={closeEditor}>
          Back to assignments
        </button>
      )}
      {configure ? (
        <AssessmentForm
          base={base}
          book={book}
          dirty={flag}
          saved={() => saved("Assessment structure saved.")}
        />
      ) : current && book ? (
        <Dialog label={`${current.task ? "Edit" : "Create"} ${current.label} assignment`} wide onClose={closeEditor}>
        <div className="p-5 sm:p-7">
        <AssignmentForm
          key={`${book.version}-${current._id}`}
          path={`${base}/coursework/${book._id}/components/${current._id}`}
          item={current}
          version={book.version}
          today={today}
          end={end}
          dirty={flag}
          saved={() => saved("Assignment saved.")}
          close={closeEditor}
        />
        </div>
        </Dialog>
      ) : (
        resource.data && (
          <section className={`${panel} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">
                {book
                  ? `${book.subjectName} assignments`
                  : "Set up assignments"}
              </h2>
              {canConfigure && (
                <button
                  type="button"
                  className={slots.length ? secondaryClass : buttonClass}
                  onClick={() => {
                    setNotice("");
                    setConfigure(true);
                  }}
                >
                  {book
                    ? "Edit assessment structure"
                    : "Set up assessment structure"}
                </button>
              )}
            </div>
            {slots.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm text-muted">
                  Published assignments appear in the students’ Coursework page.
                </p>
                <ul className="divide-y divide-border">
                  {slots.map((item) => (
                    <li
                      key={item._id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <h3 className="font-medium">{item.label}</h3>
                        <p className="text-sm text-muted">
                          {marks(item.maxUnits)} marks ·{" "}
                          {item.task
                            ? `${item.task.status === "published" ? "Published" : "Draft"} · Due ${item.task.deadline}`
                            : "Available to create"}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={item.task ? secondaryClass : buttonClass}
                        aria-label={`${item.task ? "Edit" : "Create"} assignment for ${item.label}`}
                        onClick={() => {
                          setNotice("");
                          setComponentId(item._id);
                        }}
                      >
                        {item.task ? "Edit assignment" : "Create assignment"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-sm text-muted">
                {canConfigure
                  ? "Add an Assignment component with its title and maximum marks. After saving the structure, you can add instructions and a due date."
                  : "This assessment structure has no assignment components. Existing marks lock the structure for this term."}
              </p>
            )}
          </section>
        )
      )}
    </div>
  );
}

type ImportPreview = {
  version: number;
  hash: string | null;
  needsReason: boolean;
  rows: {
    row: number;
    admissionNumber: string;
    score: string;
    name?: string;
    enrollmentId?: string;
    error: string;
  }[];
};

function ImportScores({ path, saved }: { path: string; saved: () => void }) {
  const action = useAction();
  const [preview, setPreview] = useState<ImportPreview>();
  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    setPreview(undefined);
    void action.run(async () =>
      setPreview(
        await api<ImportPreview>(`${path}/imports/preview`, {
          method: "POST",
          body,
        }),
      ),
    );
  }
  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preview?.hash) return;
    const reason = new FormData(event.currentTarget).get("reason");
    void action.run(async () => {
      await send(`${path}/imports/confirm`, "POST", {
        version: preview.version,
        hash: preview.hash,
        changes: preview.rows.map((row) => ({
          enrollmentId: row.enrollmentId,
          marks: row.score,
        })),
        ...(preview.needsReason ? { reason } : {}),
      });
      saved();
    });
  }
  return (
    <details className={`${panel} space-y-3`}>
      <summary className="cursor-pointer font-semibold">Import marks</summary>
      <form className="flex flex-wrap items-end gap-3" onSubmit={upload}>
        <Field
          type="file"
          label="Excel or Word score table"
          name="file"
          accept=".xlsx,.docx"
          required
        />
        <button className={secondaryClass} disabled={action.busy}>
          Preview import
        </button>
      </form>
      <p className="text-sm text-muted">
        Use the headings Admission Number and Score in the first worksheet or
        table.
      </p>
      {preview && (
        <form className="space-y-3" onSubmit={confirm}>
          <div className="max-h-80 overflow-auto">
            <table className={scrollTableClass}>
              <thead className="bg-tint">
                <tr>
                  <th>Row</th>
                  <th>Student</th>
                  <th>Score</th>
                  <th>Validation</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.row}>
                    <td>{row.row}</td>
                    <td>{row.name ?? row.admissionNumber}</td>
                    <td>{row.score}</td>
                    <td>{row.error || "Ready"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.needsReason && (
            <Field
              label="Correction reason"
              name="reason"
              required
              maxLength={500}
            />
          )}
          <button
            className={buttonClass}
            disabled={action.busy || preview.rows.some(({ error }) => error)}
          >
            Confirm import
          </button>
        </form>
      )}
      <Feedback error={action.error} />
    </details>
  );
}

function recordedCount(book: Book, componentId: string) {
  return book.students.filter((student) =>
    student.scores.some((score) => score.componentId === componentId),
  ).length;
}

function ScoreForm({
  path,
  book,
  item,
  subject,
  saved,
  dirty,
}: {
  path: string;
  book: Book;
  item: Component;
  subject: boolean;
  saved: () => void;
  dirty: (value: boolean) => void;
}) {
  const action = useAction();
  const publishing = useAction();
  const history = useResource<
    { _id: string; action: string; timestamp: string; reason?: string }[]
  >(item.publishedBefore ? `${path}/publication` : null);
  const submissions = useResource<
    { enrollmentId: string; submittedAt: string; imageCount: number; response?: string }[]
  >(
    item.kind === "assignment" && item.task?.status === "published"
      ? `${path}/submissions`
      : null,
  );
  const [changed, setChanged] = useState<
    Record<string, { marks: string; feedback?: string }>
  >({});
  const [reviewingEnrollmentId, setReviewingEnrollmentId] = useState("");
  const [studentPage, setStudentPage] = useState(1);
  const [studentPageSize, setStudentPageSize] = useState(20);
  const studentPageData = {
    items: book.students.slice((studentPage - 1) * studentPageSize, studentPage * studentPageSize),
    total: book.students.length,
    page: studentPage,
    pageSize: studentPageSize,
  };
  const complete = recordedCount(book, item._id);
  const canGrade = subject || (item.kind === "assignment" && Boolean(submissions.data?.length));
  const reviewingStudent = book.students.find(({ enrollmentId }) => enrollmentId === reviewingEnrollmentId);
  const reviewingSubmission = submissions.data?.find(({ enrollmentId }) => enrollmentId === reviewingEnrollmentId);
  const reviewingExisting = reviewingStudent?.scores.find(({ componentId }) => componentId === item._id);
  const reviewingRow = reviewingStudent ? changed[reviewingStudent.enrollmentId] ?? { marks: reviewingExisting ? marks(reviewingExisting.units) : "", feedback: reviewingExisting?.feedback } : undefined;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    void action.run(async () => {
      await send(`${path}/scores`, "PATCH", {
        version: book.version,
        changes: Object.entries(changed).map(([enrollmentId, values]) => ({
          enrollmentId,
          ...values,
        })),
        ...(item.publishedBefore ? { reason } : {}),
      });
      dirty(false);
      saved();
    });
  }
  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    void publishing.run(async () => {
      await send(`${path}/publication`, "PATCH", {
        version: book.version,
        published: !item.published,
        ...(item.published ? { reason } : {}),
      });
      saved();
    });
  }
  function saveIndividualGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reviewingStudent || !reviewingRow) return;
    const reason = new FormData(event.currentTarget).get("reason");
    void action.run(async () => {
      await send(`${path}/scores`, "PATCH", {
        version: book.version,
        changes: [{ enrollmentId: reviewingStudent.enrollmentId, ...reviewingRow }],
        ...(item.publishedBefore ? { reason } : {}),
      });
      setReviewingEnrollmentId("");
      dirty(false);
      saved();
    });
  }
  const publication = (!subject || item.kind !== "exam") && (
    <form className={`${panel} space-y-3`} onSubmit={publish}>
      <h2 className="font-semibold">Score publication · {item.label}</h2>
      <p className="text-sm text-muted">
        {item.published
          ? "Students can see their own score for this assessment."
          : complete && complete === book.students.length
            ? "Publishing makes this assessment’s scores visible to students."
            : "Enter a score for every student in this subject before publishing."}
      </p>
      {item.published && (
        <Field
          label="Unpublication reason"
          name="reason"
          maxLength={500}
          required
        />
      )}
      <Feedback error={publishing.error} />
      <button
        className={item.published ? secondaryClass : buttonClass}
        disabled={
          publishing.busy ||
          Boolean(Object.keys(changed).length) ||
          (!item.published && (!complete || complete !== book.students.length))
        }
      >
        {item.published ? "Unpublish scores" : "Publish scores"}
      </button>
    </form>
  );
  return (
    <section className="space-y-4">
      {!subject && publication}
      <form className={`${panel} space-y-3`} onSubmit={submit}>
        <h2 className="font-semibold">
          {item.label} · {marks(item.maxUnits)} marks
        </h2>
        <p className="text-sm text-muted">
          {complete} of {book.students.length} recorded ·{" "}
          {item.published ? "Published" : "Unpublished"}
        </p>
        <Feedback
          error={submissions.error}
          loading={submissions.loading}
          retry={submissions.reload}
        />
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className={scrollTableClass}>
            <thead className="bg-tint">
              <tr>
                <th>Student</th>
                <th>Score</th>
                {item.task && <th>Submission</th>}
                {canGrade && item.task && <th>Feedback</th>}
              </tr>
            </thead>
            <tbody>
              {studentPageData.items.map((student) => {
                const existing = student.scores.find(
                  ({ componentId }) => componentId === item._id,
                );
                const submission = submissions.data?.find(
                  ({ enrollmentId }) => enrollmentId === student.enrollmentId,
                );
                const row = changed[student.enrollmentId] ?? {
                  marks: existing ? marks(existing.units) : "",
                  feedback: existing?.feedback,
                };
                return (
                  <tr key={student.enrollmentId}>
                    <th scope="row">
                      {student.name}
                      <div className="text-xs font-normal text-muted">
                        {student.admissionNumber}
                      </div>
                    </th>
                    <td>
                      {canGrade && (!item.task || submission) ? (
                        <input
                          className={`${inputClass} min-w-24`}
                          aria-label={`Score for ${student.name}`}
                          type="number"
                          min="0"
                          max={item.maxUnits / 100}
                          step=".01"
                          value={row.marks}
                          onChange={(event) => {
                            setChanged({
                              ...changed,
                              [student.enrollmentId]: {
                                ...row,
                                marks: event.target.value,
                              },
                            });
                            dirty(true);
                          }}
                        />
                      ) : (
                        row.marks || "—"
                      )}
                    </td>
                    {item.task && (
                      <td>
                        {submission
                          ? <>
                            {submission.response && (
                              <p className="mb-2 max-w-sm whitespace-pre-wrap text-sm">{submission.response}</p>
                            )}
                            <button type="button" className="mr-3 text-primary underline" onClick={() => setReviewingEnrollmentId(student.enrollmentId)}>Review submission</button>
                            {Array.from({ length: submission.imageCount }, (_, index) => (
                                <a
                                  className="mr-3 text-primary underline"
                                  key={index}
                                  target="_blank"
                                  rel="noreferrer"
                                  href={`${path}/submissions/${student.enrollmentId}/photos/${index}`}
                                >
                                  Image {index + 1}
                                </a>
                              ))}
                          </>
                          : "Pending"}
                      </td>
                    )}
                    {canGrade && item.task && submission && (
                      <td>
                        <textarea
                          className={inputClass}
                          aria-label={`Feedback for ${student.name}`}
                          value={row.feedback ?? ""}
                          maxLength={2000}
                          onChange={(event) => {
                            setChanged({
                              ...changed,
                              [student.enrollmentId]: {
                                ...row,
                                feedback: event.target.value,
                              },
                            });
                            dirty(true);
                          }}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination data={studentPageData} update={setStudentPage} pageSize={studentPageSize} changePageSize={(value) => { setStudentPageSize(value); setStudentPage(1); }} />
        {canGrade && book.students.length > 0 && (
          <>
            {!item.published && (
              <p className="text-sm text-muted">
                Saved scores are visible to staff until they are published.
              </p>
            )}
            {item.publishedBefore && (
              <Field
                label="Correction reason"
                name="reason"
                maxLength={500}
                required
              />
            )}
            <Feedback error={action.error} />
            <button
              className={buttonClass}
              disabled={action.busy || !Object.keys(changed).length}
            >
              Save scores
            </button>
          </>
        )}
      </form>
      {reviewingStudent && reviewingSubmission && reviewingRow && <Dialog label={`Review ${reviewingStudent.name}'s ${item.label} submission`} wide onClose={() => setReviewingEnrollmentId("")}><form className="space-y-4 p-5 sm:p-7" onSubmit={saveIndividualGrade}><header><p className="text-xs font-semibold uppercase tracking-wider text-primary">{item.label} · {marks(item.maxUnits)} marks</p><h2 className="mt-1 text-xl font-semibold">{reviewingStudent.name}</h2><p className="mt-1 text-sm text-muted">Submitted {new Date(reviewingSubmission.submittedAt).toLocaleString()}</p></header><section className="space-y-2 rounded-lg border border-border bg-background p-4"><h3 className="text-sm font-semibold">Student response</h3><p className="whitespace-pre-wrap text-sm">{reviewingSubmission.response || "No written response."}</p>{reviewingSubmission.imageCount > 0 && <div className="flex flex-wrap gap-2 border-t border-border pt-3">{Array.from({ length: reviewingSubmission.imageCount }, (_, index) => <a key={index} className="rounded-md border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-tint" href={`${path}/submissions/${reviewingStudent.enrollmentId}/photos/${index}`} target="_blank" rel="noreferrer">Open submitted image {index + 1}</a>)}</div>}</section><div className="grid gap-3 sm:grid-cols-2"><Field label="Score" type="number" min="0" max={String(item.maxUnits / 100)} step=".01" value={reviewingRow.marks} onChange={(event) => { setChanged((current) => ({ ...current, [reviewingStudent.enrollmentId]: { ...reviewingRow, marks: event.target.value } })); dirty(true); }} required /><label className="grid gap-2 text-sm font-medium">Feedback<textarea className={inputClass} value={reviewingRow.feedback ?? ""} maxLength={2000} onChange={(event) => { setChanged((current) => ({ ...current, [reviewingStudent.enrollmentId]: { ...reviewingRow, feedback: event.target.value } })); dirty(true); }} /></label></div>{item.publishedBefore && <Field label="Correction reason" name="reason" maxLength={500} required />}<Feedback error={action.error} /><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={() => setReviewingEnrollmentId("")}>Close</button><button className={buttonClass} disabled={action.busy || !reviewingRow.marks}>{action.busy ? "Saving…" : "Save grade"}</button></div></form></Dialog>}
      {subject && publication}
      {subject && <ImportScores path={path} saved={saved} />}
      {item.publishedBefore && (
        <details className={panel}>
          <summary className="cursor-pointer font-semibold">
            Publication history
          </summary>
          <Feedback
            error={history.error}
            loading={history.loading}
            retry={history.reload}
          />
          <ul className="mt-3 divide-y divide-border">
            {history.data?.map((event) => (
              <li className="py-2 text-sm" key={event._id}>
                <span className="capitalize">{event.action}</span> ·{" "}
                {new Date(event.timestamp).toLocaleString()}
                {event.reason && <p className="text-muted">{event.reason}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export function TeacherCoursework({
  base,
  subject,
  today,
  end,
  dirty,
}: {
  base: string;
  subject: boolean;
  today: string;
  end: string;
  dirty: (value: boolean) => void;
}) {
  const resource = useResource<Book[]>(`${base}/coursework`, true);
  const [scoreModalComponentId, setScoreModalComponentId] = useState("");
  const [bookId, setBookId] = useState("");
  const [componentId, setComponentId] = useState("");
  const [reviewComponentId, setReviewComponentId] = useState("");
  const [configure, setConfigure] = useState(false);
  const [notice, setNotice] = useState("");
  const [unsaved, setUnsaved] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [performancePage, setPerformancePage] = useState(1);
  const [performancePageSize, setPerformancePageSize] = useState(20);
  const [overviewTab, setOverviewTab] = useState<"assessments" | "performance">("assessments");
  function flag(value: boolean) {
    setUnsaved(value);
    dirty(value);
  }
  function switchView(action: () => void) {
    if (unsaved) { setPendingView(() => action); setConfirmDiscard(true); return; }
    flag(false);
    action();
  }
  const [pendingView, setPendingView] = useState<(() => void) | null>(null);
  const book =
    resource.data?.find((item) => item._id === bookId) ?? resource.data?.[0];
  const component = book?.components.find((item) => item._id === componentId);
  const reviewComponent = book?.components.find((item) => item._id === reviewComponentId);
  const scoreModalComponent = book?.components.find((item) => item._id === scoreModalComponentId);
  const performancePageNumber = Math.min(performancePage, Math.max(1, Math.ceil((book?.students.length ?? 0) / performancePageSize)));
  const performanceRows = book?.students.slice((performancePageNumber - 1) * performancePageSize, performancePageNumber * performancePageSize) ?? [];
  function saved() {
    flag(false);
    setNotice("Changes saved.");
    resource.reload();
  }
  return (
    <div className="space-y-4">
      {confirmDiscard && <Dialog label="Discard score changes" onClose={() => { setConfirmDiscard(false); setPendingView(null); }}><div className="space-y-4"><div><h2 className="text-lg font-semibold">Discard score changes?</h2><p className="mt-1 text-sm text-muted">Your edits will be lost.</p></div><div className="flex justify-end gap-2"><button type="button" className={secondaryClass} onClick={() => { setConfirmDiscard(false); setPendingView(null); }}>Keep editing</button><button type="button" className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white" onClick={() => { const action = pendingView; setConfirmDiscard(false); setPendingView(null); flag(false); action?.(); }}>Discard changes</button></div></div></Dialog>}
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {book && !configure && <div role="tablist" aria-label="Score review views" className="flex gap-2 overflow-x-auto border-b border-border"><button type="button" role="tab" aria-selected={overviewTab === "assessments"} className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${overviewTab === "assessments" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`} onClick={() => switchView(() => setOverviewTab("assessments"))}>Assessments</button><button type="button" role="tab" aria-selected={overviewTab === "performance"} className={`min-h-11 whitespace-nowrap border-b-2 px-4 text-sm font-semibold ${overviewTab === "performance" ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"}`} onClick={() => switchView(() => setOverviewTab("performance"))}>Performance table</button></div>}
      {resource.data && subject && (configure || !book) && (
        <AssessmentForm
          key={book?.version ?? 0}
          base={base}
          book={book}
          dirty={flag}
          saved={() => {
            setConfigure(false);
            saved();
          }}
        />
      )}
      {resource.data && !book && !subject && (
        <p className={panel}>
          Subject teachers have not configured assessments for this class.
        </p>
      )}
      {book && !configure && (
        <>
          <section className={`${panel} flex flex-wrap items-end gap-3`}>
            {!subject && (
              <Select
                label="Subject"
                value={book._id}
                onChange={(id) =>
                  switchView(() => {
                    setBookId(id);
                    setComponentId("");
                  })
                }
              >
                {resource.data!.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.subjectName}
                  </option>
                ))}
              </Select>
            )}
            {overviewTab === "assessments" && component && (
              <Select
                label="Assessment"
                value={componentId}
                onChange={(id) => switchView(() => setComponentId(id))}
              >
                <option value="">All assessments</option>
                {book.components.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            )}
            {subject && canEditAssessment(book) && (
              <button
                type="button"
                className={secondaryClass}
                onClick={() => switchView(() => setConfigure(true))}
              >
                Edit structure
              </button>
            )}
          </section>
          {overviewTab === "assessments" && component ? (
            <div className="space-y-4" key={`${component._id}-${book.version}`}>
              {component.kind === "assignment" &&
                (subject ? (
                  <details className="space-y-3">
                    <summary className="cursor-pointer font-medium">
                      {component.task
                        ? "Assignment instructions and deadline"
                        : "Set up assignment instructions"}
                    </summary>
                    <AssignmentForm
                      path={`${base}/coursework/${book._id}/components/${component._id}`}
                      item={component}
                      version={book.version}
                      today={today}
                      end={end}
                      saved={saved}
                      dirty={flag}
                      close={() => switchView(() => setComponentId(""))}
                    />
                  </details>
                ) : (
                  component.task && (
                    <section className={panel}>
                      <h2 className="font-semibold">
                        {component.label} · {component.task.status}
                      </h2>
                      <p className="mt-2 whitespace-pre-wrap text-sm">
                        {component.task.instructions}
                      </p>
                      <p className="mt-2 text-sm text-muted">
                        Due {component.task.deadline}
                      </p>
                    </section>
                  )
                ))}
              <ScoreForm
                path={`${base}/coursework/${book._id}/components/${component._id}`}
                book={book}
                item={component}
                subject={subject}
                saved={saved}
                dirty={flag}
              />
            </div>
          ) : (
            <>
              {overviewTab === "assessments" && <section className={`${panel} space-y-3`}>
                <h2 className="font-semibold">
                  {book.subjectName} assessments
                </h2>
                <div className="overflow-x-auto">
                  <table className={scrollTableClass}>
                    <thead className="bg-tint">
                      <tr>
                        <th>Assessment</th>
                        <th>Type</th>
                        <th>Scores entered</th>
                        <th>Visibility</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {book.components.map((item) => (
                        <tr key={item._id}>
                          <th scope="row">
                            {item.label}
                            <span className="mt-1 block text-xs font-normal text-muted">
                              {marks(item.maxUnits)} marks
                            </span>
                          </th>
                          <td className="capitalize">{item.kind}</td>
                          <td>
                            {recordedCount(book, item._id)} /{" "}
                            {book.students.length}
                          </td>
                          <td>
                            {item.published ? "Published" : "Unpublished"}
                          </td>
                          <td>
                            <button
                              type="button"
                              className={secondaryClass}
                              aria-label={`${subject ? "Enter scores" : "Review scores"} for ${item.label}`}
                              onClick={() => subject
                                ? setScoreModalComponentId(item._id)
                                : switchView(() => setReviewComponentId(item._id))}
                            >
                              {subject ? "Enter scores" : "Review scores"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>}
              {overviewTab === "performance" && <section className={`${panel} space-y-3`}>
                <h2 className="font-semibold">
                  {book.subjectName} performance
                </h2>
                <p className="text-sm text-muted">
                  Average of complete totals · {marks(book.average)}
                </p>
                <div className="overflow-x-auto">
                  <table className={scrollTableClass}>
                    <thead className="bg-tint">
                      <tr>
                        <th>Student</th>
                        {book.components.map((item) => (
                          <th key={item._id}>{item.label}</th>
                        ))}
                        <th>Total</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performanceRows.map((student) => (
                        <tr key={student.enrollmentId}>
                          <th scope="row">{student.name}</th>
                          {book.components.map((item) => (
                            <td key={item._id}>
                              {marks(
                                student.scores.find(
                                  ({ componentId }) => componentId === item._id,
                                )?.units ?? null,
                              )}
                            </td>
                          ))}
                          <td>{marks(student.total)}</td>
                          <td>{student.grade ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination data={{ items: performanceRows, total: book.students.length, page: performancePageNumber, pageSize: performancePageSize }} update={setPerformancePage} pageSize={performancePageSize} changePageSize={(value) => { setPerformancePageSize(value); setPerformancePage(1); }} />
              </section>}
            </>
          )}
        </>
      )}
      {book && reviewComponent && !subject && (
        <Dialog
          label={`Review scores for ${reviewComponent.label}`}
          wide
          onClose={() => switchView(() => setReviewComponentId(""))}
        >
          <div className="space-y-4 p-4 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">Score review</p>
                <h2 className="mt-1 text-xl font-semibold">{reviewComponent.label}</h2>
                <p className="mt-1 text-sm text-muted">{book.subjectName} · {marks(reviewComponent.maxUnits)} marks</p>
              </div>
              <button type="button" className={secondaryClass} onClick={() => switchView(() => setReviewComponentId(""))}>Close</button>
            </div>
            {reviewComponent.kind === "assignment" && reviewComponent.task && (
              <section className={`${panel} space-y-2`}>
                <h3 className="font-semibold">Assignment instructions · {reviewComponent.task.status}</h3>
                <p className="whitespace-pre-wrap text-sm">{reviewComponent.task.instructions}</p>
                <p className="text-sm text-muted">Due {reviewComponent.task.deadline}</p>
              </section>
            )}
            <ScoreForm
              key={`${book._id}-${reviewComponent._id}-${book.version}`}
              path={`${base}/coursework/${book._id}/components/${reviewComponent._id}`}
              book={book}
              item={reviewComponent}
              subject={false}
              saved={saved}
              dirty={flag}
            />
          </div>
        </Dialog>
      )}
      {book && scoreModalComponent && subject && (
        <Dialog
          label={`Enter scores for ${scoreModalComponent.label}`}
          wide
          onClose={() => switchView(() => setScoreModalComponentId(""))}
        >
          <div className="p-4 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">Score entry</p>
                <h2 className="mt-1 text-xl font-semibold">{scoreModalComponent.label}</h2>
                <p className="mt-1 text-sm text-muted">{book.subjectName} · {marks(scoreModalComponent.maxUnits)} marks</p>
              </div>
              <button type="button" className={secondaryClass} onClick={() => switchView(() => setScoreModalComponentId(""))}>Close</button>
            </div>
            <ScoreForm
              key={`${book._id}-${scoreModalComponent._id}-${book.version}`}
              path={`${base}/coursework/${book._id}/components/${scoreModalComponent._id}`}
              book={book}
              item={scoreModalComponent}
              subject
              saved={saved}
              dirty={flag}
            />
          </div>
        </Dialog>
      )}
    </div>
  );
}
