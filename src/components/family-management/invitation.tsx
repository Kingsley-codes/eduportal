"use client";

import { useState, type FormEvent } from "react";
import Dialog from "@/components/dialog";
import { Field as FormField } from "@/components/form-field";
import {
  Feedback,
  Select,
  useResource,
  type PlacementCatalog,
} from "@/components/operations/shared";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import type { Directory, FamilyAccount, FamilyCategory } from "./types";

function Field({
  name,
  label,
  type = "text",
  optional = false,
  maxLength = 100,
}: {
  name: string;
  label: string;
  type?: string;
  optional?: boolean;
  maxLength?: number;
}) {
  return (
    <FormField
      label={optional ? `${label} (optional)` : label}
      name={name}
      type={type}
      required={!optional}
      maxLength={maxLength}
    />
  );
}

export default function Invitation({
  category,
  onClose,
  onSent,
}: {
  category: FamilyCategory;
  onClose: () => void;
  onSent: () => void;
}) {
  const [children, setChildren] = useState<FamilyAccount[]>([]);
  const [matches, setMatches] = useState<FamilyAccount[]>();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [levelId, setLevelId] = useState("");
  const options = useResource<Pick<PlacementCatalog, "levels">>(
    category === "student" ? "/api/student/registration-options" : null,
  );

  async function findStudents(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearching(true);
    setSearchError("");
    setMatches(undefined);
    try {
      const result = await api<Directory>(
        `/api/admin/students?q=${encodeURIComponent(query.trim())}`,
      );
      setMatches(result.items);
    } catch (error) {
      setSearchError((error as Error).message);
    } finally {
      setSearching(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (category === "parent" && !children.length) {
      setError("Select at least one student to link to this parent.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form);
    const {
      guardianName,
      guardianPhone,
      guardianAddress,
      guardianRelationship,
      guardianEmail,
      ...person
    } = values;
    setBusy(true);
    try {
      await api(`/api/admin/${category}s`, {
        method: "POST",
        body: JSON.stringify({
          ...person,
          ...(category === "student"
            ? {
                contact: {
                  name: guardianName,
                  phone: guardianPhone,
                  address: guardianAddress,
                  relationship: guardianRelationship,
                  email: guardianEmail,
                },
              }
            : { children: children.map((child) => child._id) }),
        }),
      });
      onSent();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      label={`Invite ${category}`}
      wide
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="space-y-5 p-5 sm:p-7">
        <h2 className="text-xl font-bold">
          Invite {category === "student" ? "a student" : "a parent"}
        </h2>
        <p className="text-sm text-muted">
          The invitee will receive a link to set their password.
        </p>
        <form
          id="family-invitation"
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={send}
        >
          <Field name="firstName" label="First name" />
          <Field name="lastName" label="Last name" />
          <Field name="email" label="Email" type="email" maxLength={254} />
          <Field name="phone" label="Phone number" type="tel" optional />
          {category === "student" && (
            <>
              <div>
                <Select
                  name="levelId"
                  label="Class level"
                  value={levelId}
                  onChange={setLevelId}
                  disabled={!options.data?.levels.length}
                  required
                >
                  <option value="">Select a class level</option>
                  {options.data?.levels.map((level) => (
                    <option key={level._id} value={level._id}>
                      {level.name}
                    </option>
                  ))}
                </Select>
                <Feedback
                  loading={options.loading}
                  error={options.error}
                  retry={options.reload}
                />
                {options.data && options.data.levels.length === 0 && (
                  <p className="mt-2 text-sm text-muted">
                    Ask a Records Admin to add a class level.
                  </p>
                )}
              </div>
              <Field name="dateOfBirth" label="Date of birth" type="date" />
              <Field
                name="address"
                label="Student residential address"
                maxLength={300}
              />
              <fieldset className="grid gap-4 border-t border-border pt-4 sm:col-span-2 sm:grid-cols-2">
                <legend className="pr-3 font-semibold">Guardian contact</legend>
                <Field name="guardianName" label="Full name" />
                <Field
                  name="guardianRelationship"
                  label="Relationship to student"
                />
                <Field name="guardianPhone" label="Phone number" type="tel" />
                <Field name="guardianAddress" label="Address" maxLength={300} />
                <Field
                  name="guardianEmail"
                  label="Email"
                  type="email"
                  optional
                  maxLength={254}
                />
              </fieldset>
            </>
          )}
        </form>
        {category === "parent" && (
          <section className="space-y-3 border-t border-border pt-4">
            <h3 className="font-semibold">Link children</h3>
            <p className="text-sm text-muted">
              These links will be approved when the invitation is created.
            </p>
            <form
              onSubmit={findStudents}
              className="flex flex-wrap items-end gap-3"
            >
              <label className="grid min-w-48 flex-1 gap-2 text-sm font-medium">
                Student name or admission number
                <input
                  required
                  value={query}
                  maxLength={201}
                  onChange={(event) => setQuery(event.target.value)}
                  className={inputClass}
                />
              </label>
              <button
                disabled={searching || busy || !query.trim()}
                className={secondaryClass}
              >
                Find students
              </button>
            </form>
            {searchError && (
              <p
                role="alert"
                className="text-sm text-red-700 dark:text-red-300"
              >
                {searchError}
              </p>
            )}
            {matches && !matches.length && (
              <p className="text-sm text-muted">No matching students.</p>
            )}
            {matches && matches.length > 0 && (
              <ul className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {matches.map((student) => (
                  <li
                    key={student._id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                  >
                    <span>
                      {student.firstName} {student.lastName} · {student.class}
                      {student.StudentID && ` · ${student.StudentID}`}
                    </span>
                    <button
                      type="button"
                      className={secondaryClass}
                      disabled={
                        busy ||
                        student.status === "expelled" ||
                        children.length >= 20 ||
                        children.some((child) => child._id === student._id)
                      }
                      onClick={() => setChildren([...children, student])}
                    >
                      Select
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!!children.length && (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {children.map((child) => (
                  <li
                    key={child._id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <span>
                      {child.firstName} {child.lastName}
                      {child.StudentID && ` · ${child.StudentID}`}
                    </span>
                    <button
                      className="min-h-10 font-medium text-primary underline"
                      disabled={busy}
                      onClick={() =>
                        setChildren(
                          children.filter((item) => item._id !== child._id),
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className={secondaryClass}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="family-invitation"
            disabled={busy || searching || (category === "student" && !levelId)}
            className={buttonClass}
          >
            {busy ? "Sending…" : "Send invitation"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
