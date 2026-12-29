"use client";

import Link from "next/link";
import { useState } from "react";
import { usePortal } from "@/components/portal-context";
import { buttonClass, secondaryClass, type School } from "@/lib/api";
import {
  Feedback,
  Field,
  formGrid,
  Heading,
  panel,
  send,
  useAction,
  useResource,
} from "@/components/operations/shared";

type Settings = School & {
  timezone: string;
  revision: number;
  weekendDays?: number[];
};

export default function SettingsPage() {
  const { account, reloadSchool } = usePortal();
  const allowed = account.role === "superadmin";
  const resource = useResource<Settings>(
    allowed ? "/api/admin/settings" : null,
  );
  const action = useAction();
  const [notice, setNotice] = useState("");
  if (!allowed) return <Feedback error="Super Admin access is required." />;
  const school = resource.data;
  return (
    <div className="space-y-5">
      <Heading
        title="School details"
        action={
          <Link href="/admin/sessions" className={secondaryClass}>
            Sessions and terms
          </Link>
        }
      >
        Set the school identity and contact information shown in the portal.
      </Heading>
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
        notice={notice}
      />
      {school && (
        <form
          key={school.revision}
          className={`${panel} space-y-5`}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const weekendDays = form.getAll("weekend").map(Number);
            form.delete("weekend");
            const data = Object.fromEntries(form);
            setNotice("");
            void action.run(async () => {
              await send("/api/admin/settings", "PATCH", {
                ...data,
                weekendDays,
                version: school.revision ?? 0,
              });
              setNotice("School details saved.");
              resource.reload();
              await reloadSchool();
            });
          }}
        >
          <div className={formGrid}>
            <Field
              label="School name"
              name="name"
              defaultValue={school.name}
              maxLength={100}
              required
            />
            <Field
              label="Motto"
              name="motto"
              defaultValue={school.motto ?? ""}
              maxLength={200}
            />
            <Field
              label="Contact email"
              type="email"
              name="contactEmail"
              defaultValue={school.contactEmail ?? ""}
              maxLength={254}
            />
            <Field
              label="Contact phone"
              type="tel"
              name="contactPhone"
              defaultValue={school.contactPhone}
            />
            <Field
              label="Address"
              name="address"
              defaultValue={school.address}
              maxLength={300}
            />
            <Field
              label="Website (HTTPS)"
              type="url"
              name="website"
              defaultValue={school.website}
              maxLength={500}
            />
            <Field
              label="Logo image URL (HTTPS)"
              type="url"
              name="logoUrl"
              defaultValue={school.logoUrl}
              maxLength={500}
            />
            <Field
              label="School brand colour"
              type="color"
              name="brandColor"
              defaultValue={school.brandColor ?? "#521f35"}
            />
            <Field
              label="School accent colour"
              type="color"
              name="accentColor"
              defaultValue={school.accentColor ?? "#f0e3e7"}
            />
            <Field
              label="Timezone"
              name="timezone"
              placeholder="Africa/Lagos"
              defaultValue={school.timezone}
              maxLength={80}
              required
            />
          </div>
          <fieldset className="flex flex-wrap gap-4 rounded-lg border border-border p-3">
            <legend className="px-2 text-sm font-semibold">Weekend days</legend>
            {[
              "Sunday",
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ].map((day, index) => (
              <label key={day} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="weekend"
                  value={index}
                  defaultChecked={(school.weekendDays ?? [0, 6]).includes(
                    index,
                  )}
                />{" "}
                {day}
              </label>
            ))}
          </fieldset>
          <Feedback error={action.error} />
          <button className={buttonClass} disabled={action.busy}>
            {action.busy ? "Saving…" : "Save school details"}
          </button>
        </form>
      )}
    </div>
  );
}
