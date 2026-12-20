"use client";

import { useState, type FormEvent } from "react";
import Dialog from "@/components/dialog";
import StaffStatus from "@/app/admin/staff/staff-status";
import { buttonClass, inputClass, secondaryClass } from "@/lib/api";
import {
  applicationData,
  ContactFields,
  PersonalFields,
  type Application,
  type Contact,
} from "@/components/operations/application-fields";
import {
  Feedback,
  Field,
  formGrid,
  Heading,
  Pagination,
  PlacementFields,
  Select,
  actionLink,
  send,
  tableClass,
  useAction,
  useResource,
  type Catalog,
  type Page,
} from "@/components/operations/shared";
import { usePortal } from "@/components/portal-context";

function ContactDetails({
  title,
  contact,
}: {
  title: string;
  contact: Contact;
}) {
  return (
    <div className="rounded-lg border border-border p-3 text-sm">
      <h3 className="font-semibold">{title}</h3>
      <p>
        {contact.name} · {contact.relationship}
      </p>
      <p>{contact.phone}</p>
      {contact.email && <p>{contact.email}</p>}
      {contact.address && <p>{contact.address}</p>}
    </div>
  );
}

function ReviewForm({
  item,
  catalog,
  refresh,
  onChange,
}: {
  item: Application;
  catalog: Catalog;
  refresh: () => void;
  onChange: (message: string) => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "approve" | "reject">(
    "view",
  );
  const [placement, setPlacement] = useState({
    levelId: item.levelId,
    armId: "",
    departmentId: item.departmentId ?? "",
  });
  const [second, setSecond] = useState(item.guardians.length > 1);
  const action = useAction();
  const endpoint = `/api/admin/admissions/${item._id}`;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(async () => {
      if (mode === "edit") {
        await send(endpoint, "PATCH", {
          ...applicationData(form, second),
          levelId: placement.levelId,
          departmentId: placement.departmentId || null,
          version: item.version,
        });
        onChange("Application corrections saved.");
      } else if (mode === "approve") {
        const data = await send<{ admissionNumber: string }>(
          `${endpoint}/approve`,
          "POST",
          { ...placement, version: item.version },
        );
        onChange(
          `Application approved with admission number ${data.admissionNumber}.`,
        );
      } else {
        await send(`${endpoint}/reject`, "POST", {
          reason: form.get("reason"),
          version: item.version,
        });
        onChange("Application rejected.");
      }
      setMode("view");
      refresh();
    });
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">
          {item.firstName} {item.lastName}
        </h2>
        <StaffStatus status={item.status} />
      </div>
      <p className="text-sm text-muted">
        {item.email} · Submitted {item.createdAt.slice(0, 10)}
      </p>
      {item.status === "pending" && (
        <div className="flex flex-wrap gap-2">
          {(["edit", "approve", "reject"] as const).map((choice) => (
            <button
              key={choice}
              type="button"
              disabled={action.busy}
              className={mode === choice ? buttonClass : secondaryClass}
              onClick={() => {
                setPlacement({
                  levelId: item.levelId,
                  armId: "",
                  departmentId: item.departmentId ?? "",
                });
                setMode(choice);
              }}
            >
              {
                {
                  edit: "Correct details",
                  approve: "Approve",
                  reject: "Reject",
                }[choice]
              }
            </button>
          ))}
        </div>
      )}
      {mode === "view" ? (
        <>
          <dl className={`${formGrid} text-sm`}>
            {[
              [
                "Intended level",
                catalog.levels.find((level) => level._id === item.levelId)
                  ?.name ?? "Unavailable",
              ],
              [
                "Department",
                catalog.departments.find(
                  (entry) => entry._id === item.departmentId,
                )?.name,
              ],
              ["Address", item.address],
              ["Phone", item.phone],
              ["Date of birth", item.dateOfBirth?.slice(0, 10)],
              ["Gender", item.gender],
              ["Previous school", item.previousSchool],
              ["Admission number", item.admissionNumber],
              ["Decision reason", item.reason],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
          </dl>
          {item.photoUrl && (
            // The authorized backend issues a short-lived private image URL.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.photoUrl}
              alt="Applicant photograph"
              className="size-32 rounded-lg border border-border object-cover"
            />
          )}
          <div className={formGrid}>
            {item.guardians.map((contact, index) => (
              <ContactDetails
                key={index}
                title={`Guardian ${index + 1}`}
                contact={contact}
              />
            ))}
            <ContactDetails
              title="Emergency contact"
              contact={item.emergency}
            />
          </div>
        </>
      ) : (
        <form
          key={mode}
          className="space-y-4 rounded-lg border border-border p-4"
          onSubmit={submit}
        >
          {mode === "edit" && (
            <>
              <div className={formGrid}>
                <PersonalFields application={item} />
                <PlacementFields
                  catalog={catalog}
                  value={placement}
                  update={setPlacement}
                  includeArm={false}
                />
              </div>
              <ContactFields
                title="First guardian"
                prefix="guardian"
                contact={item.guardians[0]}
                address
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={second}
                  onChange={(event) => setSecond(event.target.checked)}
                />{" "}
                Include a second guardian
              </label>
              {second && (
                <ContactFields
                  title="Second guardian"
                  prefix="second"
                  contact={item.guardians[1]}
                  address
                />
              )}
              <ContactFields
                title="Emergency contact"
                prefix="emergency"
                contact={item.emergency}
              />
            </>
          )}
          {mode === "approve" && (
            <>
              <p className="text-sm text-muted">
                Confirm the placement for the active term. Approval generates an
                admission number and activates the student&apos;s account.
              </p>
              <div className={formGrid}>
                <PlacementFields
                  catalog={catalog}
                  value={placement}
                  update={setPlacement}
                />
              </div>
            </>
          )}
          {mode === "reject" && (
            <label className="grid gap-2 text-sm font-medium">
              Reason shown to the applicant
              <textarea
                name="reason"
                rows={3}
                maxLength={500}
                required
                className={inputClass}
              />
            </label>
          )}
          <Feedback error={action.error} />
          <div className="flex flex-wrap gap-2">
            <button className={buttonClass} disabled={action.busy}>
              {action.busy
                ? "Saving…"
                : {
                    edit: "Save corrections",
                    approve: "Confirm approval",
                    reject: "Confirm rejection",
                  }[mode]}
            </button>
            <button
              type="button"
              className={secondaryClass}
              disabled={action.busy}
              onClick={() => setMode("view")}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AdmissionsPage() {
  const { account } = usePortal();
  const allowed =
    account.role === "admissions" || account.role === "superadmin";
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string>();
  const [notice, setNotice] = useState("");
  const catalog = useResource<Catalog>(allowed ? "/api/admin/academics" : null);
  const applications = useResource<Page<Application>>(
    allowed
      ? `/api/admin/admissions?status=${status}&page=${page}&q=${encodeURIComponent(search)}`
      : null,
  );
  const detail = useResource<Application>(
    selected ? `/api/admin/admissions/${selected}` : null,
  );
  if (!allowed) return <Feedback error="Admissions access is required." />;
  return (
    <div className="space-y-5">
      <Heading title="Admissions">
        Review student applications, correct details, and confirm placement.
      </Heading>
      <Feedback
        error={catalog.error || applications.error}
        loading={catalog.loading || applications.loading}
        retry={() => {
          catalog.reload();
          applications.reload();
        }}
        notice={notice}
      />
      <div className="rounded-xl border border-border bg-surface">
        <form
          className="flex flex-wrap items-end gap-3 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(
              String(
                new FormData(event.currentTarget).get("search") ?? "",
              ).trim(),
            );
            setPage(1);
          }}
        >
          <Field
            label="Name or email"
            name="search"
            type="search"
            maxLength={200}
          />
          <Select
            label="Application status"
            value={status}
            onChange={(value) => {
              setPage(1);
              setStatus(value);
            }}
          >
            {["pending", "approved", "rejected"].map((value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            ))}
          </Select>
          <button className={secondaryClass}>Search</button>
        </form>
        {applications.data && (
          <>
            {!applications.data.items.length ? (
              <p className="p-4 text-sm text-muted">
                No matching applications.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <thead className="bg-tint">
                    <tr>
                      <th>Applicant</th>
                      <th>Intended class</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.data.items.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <div className="font-medium">
                            {item.firstName} {item.lastName}
                          </div>
                          <div className="text-muted">{item.email}</div>
                        </td>
                        <td>
                          {catalog.data?.levels.find(
                            (level) => level._id === item.levelId,
                          )?.name ?? "—"}
                        </td>
                        <td>{item.createdAt.slice(0, 10)}</td>
                        <td>
                          <StaffStatus status={item.status} />
                        </td>
                        <td>
                          <button
                            className={actionLink}
                            onClick={() => setSelected(item._id)}
                          >
                            View application
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination data={applications.data} update={setPage} />
          </>
        )}
      </div>
      {selected && (
        <Dialog
          label="Application review"
          wide
          onClose={() => setSelected(undefined)}
        >
          <div className="space-y-3 p-5 sm:p-7">
            <div className="flex justify-end">
              <button
                className={secondaryClass}
                onClick={() => setSelected(undefined)}
              >
                Close
              </button>
            </div>
            <Feedback
              error={detail.error}
              loading={detail.loading}
              retry={detail.reload}
              notice={notice}
            />
            {detail.data && catalog.data && (
              <ReviewForm
                key={`${selected}:${detail.data.version}`}
                item={detail.data}
                catalog={catalog.data}
                refresh={detail.reload}
                onChange={(message) => {
                  setNotice(message);
                  applications.reload();
                }}
              />
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
