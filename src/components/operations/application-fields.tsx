"use client";

import { useState } from "react";
import { Field, formGrid } from "./shared";
import { inputClass } from "@/lib/api";

export type Contact = {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  address?: string;
};
export type Application = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  address: string;
  phone?: string;
  previousSchool?: string;
  dateOfBirth?: string;
  gender?: string;
  contact?: Contact;
  secondContact?: Contact;
  levelId: string;
  departmentId?: string;
  version: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reason?: string;
  admissionNumber?: string;
  photoUrl?: string | null;
};

export function PersonalFields({
  application,
  required = true,
}: {
  application?: Application;
  required?: boolean;
}) {
  return (
    <>
      <Field
        label="First name"
        name="firstName"
        defaultValue={application?.firstName}
        maxLength={100}
        autoComplete="given-name"
        required={required}
      />
      <Field
        label="Last name"
        name="lastName"
        defaultValue={application?.lastName}
        maxLength={100}
        autoComplete="family-name"
        required={required}
      />
      <Field
        label="Residential address"
        name="address"
        defaultValue={application?.address}
        maxLength={300}
        required={required}
      />
      <Field
        label="Student phone (optional)"
        name="phone"
        type="tel"
        defaultValue={application?.phone}
      />
      <Field
        label="Date of birth (optional)"
        name="dateOfBirth"
        type="date"
        defaultValue={application?.dateOfBirth?.slice(0, 10)}
      />
      <label className="grid gap-2 text-sm font-medium">
        Gender
        <select
          name="gender"
          defaultValue={application?.gender ?? ""}
          className={inputClass}
          required={required}
        >
          <option value="" disabled>
            Choose an option
          </option>
          <option value="female">Female</option>
          <option value="male">Male</option>
        </select>
      </label>
      <Field
        label="Previous school (optional)"
        name="previousSchool"
        defaultValue={application?.previousSchool}
        maxLength={100}
      />
    </>
  );
}

const relationships = ["father", "mother", "sibling", "guardian"];

export function ContactDetails({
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
        {contact.name} · <span className="capitalize">{contact.relationship}</span>
      </p>
      <p>{contact.phone}</p>
      {contact.email && <p>{contact.email}</p>}
      {contact.address && <p>{contact.address}</p>}
    </div>
  );
}

function ContactFields({
  title,
  prefix,
  contact,
  address,
  required = true,
}: {
  title: string;
  prefix: string;
  contact?: Contact;
  address?: boolean;
  required?: boolean;
}) {
  const relationship = contact?.relationship.trim().toLowerCase() ?? "";
  return (
    <fieldset className={`rounded-lg border border-border p-4 ${formGrid}`}>
      <legend className="px-2 font-semibold">{title}</legend>
      <Field
        label="Full name"
        name={`${prefix}-name`}
        defaultValue={contact?.name}
        maxLength={100}
        required={required}
      />
      <label className="grid gap-2 text-sm font-medium">
        Relationship to student
        <select
          className={inputClass}
          name={`${prefix}-relationship`}
          defaultValue={relationships.includes(relationship) ? relationship : ""}
          required={required}
        >
          <option value="" disabled>
            Select a relationship
          </option>
          {relationships.map((relationship) => (
            <option key={relationship} value={relationship}>
              {relationship[0].toUpperCase() + relationship.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Phone"
        name={`${prefix}-phone`}
        type="tel"
        defaultValue={contact?.phone}
        required={required}
      />
      <Field
        label="Email (optional)"
        name={`${prefix}-email`}
        type="email"
        defaultValue={contact?.email}
        maxLength={254}
      />
      {address && (
        <Field
          label="Address (optional)"
          name={`${prefix}-address`}
          defaultValue={contact?.address}
          maxLength={300}
        />
      )}
    </fieldset>
  );
}

export function EmergencyContactFields({
  contact,
  secondContact,
  address,
  required = true,
}: {
  contact?: Contact;
  secondContact?: Contact;
  address?: boolean;
  required?: boolean;
}) {
  const [includeSecond, setIncludeSecond] = useState(Boolean(secondContact));

  return (
    <div className="space-y-4">
      <ContactFields
        title="Primary emergency contact"
        prefix="contact"
        contact={contact}
        address={address}
        required={required}
      />
      <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={includeSecond}
          onChange={(event) => setIncludeSecond(event.target.checked)}
        />
        Add a second emergency contact
      </label>
      {includeSecond && (
        <ContactFields
          title="Second emergency contact"
          prefix="second-contact"
          contact={secondContact}
          address={address}
          required={required}
        />
      )}
    </div>
  );
}

export function studentContactData(form: FormData) {
  function contact(prefix: string) {
    return Object.fromEntries(
      ["name", "relationship", "phone", "email", "address"].map((key) => [
        key,
        form.get(`${prefix}-${key}`),
      ]),
    );
  }

  return {
    contact: contact("contact"),
    ...(form.has("second-contact-name")
      ? { secondContact: contact("second-contact") }
      : {}),
  };
}

export function applicationData(form: FormData) {
  return {
    ...Object.fromEntries(
      [
        "firstName",
        "lastName",
        "address",
        "phone",
        "dateOfBirth",
        "gender",
        "previousSchool",
      ].map((key) => [key, form.get(key)]),
    ),
    ...studentContactData(form),
  };
}
