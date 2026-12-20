"use client";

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
  guardians: Contact[];
  emergency: Contact;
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

export function ContactFields({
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
      <Field
        label="Relationship"
        name={`${prefix}-relationship`}
        defaultValue={contact?.relationship}
        maxLength={100}
        required={required}
      />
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
          label="Address"
          name={`${prefix}-address`}
          defaultValue={contact?.address}
          maxLength={300}
          required={required}
        />
      )}
    </fieldset>
  );
}

export function applicationData(form: FormData, second: boolean) {
  function contact(prefix: string, address: boolean) {
    return Object.fromEntries(
      [
        "name",
        "relationship",
        "phone",
        "email",
        ...(address ? ["address"] : []),
      ].map((key) => [key, form.get(`${prefix}-${key}`)]),
    );
  }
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
    guardians: [
      contact("guardian", true),
      ...(second ? [contact("second", true)] : []),
    ],
    emergency: contact("emergency", false),
  };
}
