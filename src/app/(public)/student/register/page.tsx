"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, buttonClass, inputClass, secondaryClass } from "@/lib/api";
import {
  registrationData,
  EmergencyContactFields,
  PersonalFields,
} from "@/components/operations/application-fields";
import {
  Feedback,
  Field,
  formGrid,
  Heading,
  panel,
  PlacementFields,
  useAction,
  useResource,
  type PlacementCatalog,
} from "@/components/operations/shared";
import { useSchool } from "@/lib/use-school";

const steps = [
  "Personal details",
  "Class selection",
  "Emergency contacts",
  "Review registration",
];

export default function StudentRegistration() {
  const school = useSchool();
  const options = useResource<
    PlacementCatalog & {
      photoAvailable: boolean;
    }
  >("/api/student/registration-options");
  const action = useAction();
  const [step, setStep] = useState(0);
  const [placement, setPlacement] = useState({
    levelId: "",
    armId: "",
    departmentId: "",
  });
  const [error, setError] = useState("");
  const level = options.data?.levels.find(
    ({ _id }) => _id === placement.levelId,
  );
  const arm = options.data?.arms.find(({ _id }) => _id === placement.armId);
  const [done, setDone] = useState(false);
  const [summary, setSummary] = useState({
    name: "",
    email: "",
    address: "",
    contact: "",
    secondContact: "",
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    if (step === 0 && data.get("password") !== data.get("confirmation")) {
      setError("The passwords do not match.");
      return;
    }
    if (step < steps.length - 1) {
      if (step === 2)
        setSummary({
          name: `${data.get("firstName")} ${data.get("lastName")}`,
          email: String(data.get("email")),
          address: String(data.get("address")),
          contact: String(data.get("contact-name")),
          secondContact: String(data.get("second-contact-name") ?? ""),
        });
      setStep(step + 1);
      return;
    }
    void action.run(async () => {
      const body = JSON.stringify({
        ...registrationData(data),
        levelId: placement.levelId,
        armId: placement.armId || null,
        email: data.get("email"),
        password: data.get("password"),
      });
      const photo = data.get("photo");
      if (photo instanceof File && photo.size > 0) {
        if (photo.size > 5 * 1024 * 1024)
          throw new Error("Choose a photo that is 5 MB or smaller.");
        const form = new FormData();
        form.set("application", body);
        form.set("photo", photo);
        await api("/api/student/register", { method: "POST", body: form });
      } else await api("/api/student/register", { method: "POST", body });
      setDone(true);
    });
  }

  return (
    <main id="main" className="mx-auto max-w-3xl space-y-5 p-5 sm:py-12">
      <Link
        href="/student/login"
        className="text-sm font-semibold text-primary hover:underline"
      >
        {school?.name ?? "School portal"} · Student sign in
      </Link>
      <Heading title="Student registration">
        {done
          ? "Your account will be pending until the school activates it."
          : "Complete your details and choose your intended class."}
      </Heading>
      {done ? (
        <section className={panel}>
          <h2 className="text-lg font-semibold">Registration submitted</h2>
          <p className="my-3 text-sm text-muted">
            Use the email and password you entered to check your account status.
          </p>
          <Link href="/student/application" className={buttonClass}>
            Check account status
          </Link>
        </section>
      ) : (
        <form onSubmit={submit} className={`${panel} space-y-5`}>
          <h2 className="text-xl font-semibold">{steps[step]}</h2>
          <p className="text-sm text-muted">
            Step {step + 1} of {steps.length}
          </p>
          <div hidden={step !== 0}>
            <div className={formGrid}>
              <PersonalFields required={step === 0} />
              <Field
                label="Email address"
                type="email"
                name="email"
                maxLength={254}
                autoComplete="email"
                required={step === 0}
              />
              <Field
                label="Password (at least 12 characters)"
                type="password"
                name="password"
                minLength={12}
                autoComplete="new-password"
                required={step === 0}
              />
              <Field
                label="Confirm password"
                type="password"
                name="confirmation"
                minLength={12}
                autoComplete="new-password"
                required={step === 0}
              />
            </div>
          </div>
          <div hidden={step !== 1}>
            <Feedback
              error={options.error}
              loading={options.loading}
              retry={options.reload}
            />
            {options.data && (
              <div className={formGrid}>
                <PlacementFields
                  catalog={options.data}
                  value={placement}
                  update={setPlacement}
                  departmentalArmsOnly
                  required={step === 1}
                  levelsName="Intended class level"
                />
              </div>
            )}
            {options.data?.levels.length === 0 && (
              <p className="text-sm text-muted">
                Registration options are unavailable. Contact the school.
              </p>
            )}
          </div>
          <div hidden={step !== 2}>
            <EmergencyContactFields address required={step === 2} />
          </div>
          {step === 3 && (
            <>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {[
                  ["Applicant", summary.name],
                  ["Email", summary.email],
                  ["Address", summary.address],
                  [
                    "Intended class",
                    [level?.name, arm?.name].filter(Boolean).join(" "),
                  ],
                  [
                    "Department",
                    options.data?.departments.find(
                      (department) => department._id === arm?.departmentId,
                    )?.name ?? "—",
                  ],
                  ["Emergency contact", summary.contact],
                  ...(summary.secondContact
                    ? [["Second emergency contact", summary.secondContact]]
                    : []),
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              {options.data?.photoAvailable && (
                <label className="grid gap-2 text-sm font-medium">
                  Student photo (optional)
                  <input
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className={inputClass}
                  />
                  <span className="text-xs text-muted">
                    JPG, PNG or WebP, up to 5 MB
                  </span>
                </label>
              )}
            </>
          )}
          <Feedback error={error || action.error} />
          <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-4">
            {step > 0 ? (
              <button
                type="button"
                className={secondaryClass}
                disabled={action.busy}
                onClick={() => {
                  setError("");
                  setStep(step - 1);
                }}
              >
                Back
              </button>
            ) : (
              <Link href="/student/application" className={secondaryClass}>
                Check account status
              </Link>
            )}
            <button
              className={buttonClass}
              disabled={
                action.busy || (step === 1 && !options.data?.levels.length)
              }
            >
              {action.busy
                ? "Submitting…"
                : step === 3
                  ? "Register"
                  : "Continue"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
