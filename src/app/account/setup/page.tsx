"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useSchool } from "@/lib/use-school";
import Skeleton, { FieldSkeleton } from "@/components/skeleton";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Upload } from "lucide-react";
import { api, inputClass, buttonClass, secondaryClass } from "@/lib/api";
type LinkInfo = {
  category: string;
  purpose: string;
  firstName: string;
  photoRequired: boolean;
  hasPhoto: boolean;
};

function PasswordField({ label, name }: { label: string; name: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const fieldName =
    name === "confirm" ? "password confirmation" : "new password";

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          name={name}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={12}
          className={`${inputClass} pr-12`}
        />
        <button
          type="button"
          aria-controls={id}
          aria-label={`${visible ? "Hide" : "Show"} ${fieldName}`}
          onClick={() => setVisible((value) => !value)}
          className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-lg text-muted hover:text-foreground"
        >
          {visible ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function Setup() {
  const school = useSchool();
  const token = useRef("");
  const [info, setInfo] = useState<LinkInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  useEffect(() => {
    const value = token.current || window.location.hash.slice(1);
    token.current = value;
    window.history.replaceState(null, "", window.location.pathname);
    if (!value) {
      Promise.resolve().then(() =>
        setError(
          "This link is incomplete. Ask your administrator to send a new invitation or reset link.",
        ),
      );
      return;
    }
    api<LinkInfo>("/api/account/account/link", {
      headers: { "X-Account-Token": value },
    })
      .then(setInfo)
      .catch((e) => setError(e.message));
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("password") !== form.get("confirm")) {
      setError("Your passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (info!.photoRequired && photo) {
        const upload = new FormData();
        upload.set("photo", photo);
        await api("/api/teacher/account/photo", {
          method: "POST",
          headers: { "X-Account-Token": token.current },
          body: upload,
        });
        setInfo({ ...info!, hasPhoto: true });
      }
      await api("/api/account/account/complete", {
        method: "POST",
        headers: { "X-Account-Token": token.current },
        body: JSON.stringify({
          password: form.get("password"),
          ...(info!.photoRequired ? { phone: form.get("phone") } : {}),
        }),
      });
      token.current = "";
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main" className="flex min-h-screen flex-col px-5 py-8">
      <Link
        href="/"
        className="mx-auto w-full max-w-lg text-2xl font-bold tracking-tight text-primary"
      >
        {school?.name ?? "EduPortal"}
      </Link>
      <section className="mx-auto my-auto w-full max-w-lg rounded-xl border border-border bg-surface p-6 sm:p-9">
        {done ? (
          <>
            <CheckCircle2 size={35} className="text-primary" />
            <h1 className="mt-5 text-2xl font-bold">You’re all set.</h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              Your password has been saved. Sign in to open your school
              workspace.
            </p>
            <Link
              href={`/${info!.category}/login`}
              className={`mt-7 ${buttonClass}`}
            >
              Continue to sign in
            </Link>
          </>
        ) : (
          <>
            <p className="text-xs uppercase tracking-[.18em] text-primary">
              Secure account access
            </p>
            <h1 className="mt-3 text-2xl font-bold">
              {info?.purpose === "invite"
                ? `Welcome, ${info.firstName}.`
                : "Choose a new password"}
            </h1>
            <p className="mb-6 mt-3 text-sm leading-6 text-muted">
              {info?.purpose === "invite"
                ? "Complete your account setup to join your school workspace."
                : "Use a strong, unique password with at least 12 characters."}
            </p>
            {error && (
              <p
                role="alert"
                className="my-5 rounded-lg bg-red-50 p-4 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            {info && (
              <form onSubmit={submit} className="space-y-5">
                {info.photoRequired && (
                  <>
                    <label className="block text-sm font-medium">
                      Phone number
                      <input
                        name="phone"
                        type="tel"
                        required
                        className={`mt-2 ${inputClass}`}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      <span className="flex items-center gap-2">
                        <Upload size={17} /> Profile photo{" "}
                        {info.hasPhoto ? "(saved)" : "(required)"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        required={!info.hasPhoto}
                        onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                        className="mt-3 block w-full text-xs file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-3 file:text-foreground"
                      />
                      <span className="mt-2 block text-xs text-muted">
                        JPEG, PNG or WebP. Maximum 5 MB. Stored privately.
                      </span>
                    </label>
                  </>
                )}
                <PasswordField label="New password" name="password" />
                <PasswordField label="Confirm password" name="confirm" />
                <button disabled={busy} className={`${buttonClass} w-full`}>
                  {busy ? "Saving your account…" : "Save password & continue"}
                </button>
              </form>
            )}
            {!info && !error && (
              <div
                role="status"
                aria-label="Checking your secure link"
                className="space-y-5"
              >
                <FieldSkeleton />
                <FieldSkeleton />
                <Skeleton className="h-11 w-full rounded-lg" />
              </div>
            )}
            <Link href="/" className={`mt-6 ${secondaryClass}`}>
              <ArrowLeft size={15} /> School homepage
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
