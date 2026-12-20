"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter, notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { api, buttonClass, inputClass, type Category } from "@/lib/api";
import ThemeToggle from "@/components/theme-toggle";
import { useSchool } from "@/lib/use-school";
export default function Login({
  params,
}: {
  params: Promise<{ portal: string }>;
}) {
  const { portal } = use(params);
  const router = useRouter();
  const school = useSchool();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  if (!["teacher", "parent", "student", "admin"].includes(portal)) notFound();
  const category = portal as Category;
  const title = {
    teacher: "Welcome back, educator.",
    parent: "Closer to their journey.",
    student: "Ready for what’s next?",
    admin: "School administration.",
  }[category];
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      await api(`/api/auth/${category}/login`, {
        method: "POST",
        body: JSON.stringify({
          email: data.get("email"),
          password: data.get("password"),
          rememberMe: data.get("remember") === "on",
        }),
      });
      router.replace(`/${category}/dashboard`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main" className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between bg-[#2C101D] p-14 text-[#FCF9F5] lg:flex">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          {school?.name ?? "EduPortal"}
        </Link>
        <div className="my-16">
          <span className="mb-7 block h-px w-14 bg-[#D697AC]" />
          <h1 className="max-w-md text-5xl font-bold leading-tight tracking-tight">
            {title}
          </h1>
          <p className="mt-7 max-w-sm leading-7 text-[#E8BCCC]">
            A connected community, working together to help every learner
            thrive.
          </p>
        </div>
        <p className="text-xs text-[#E8BCCC]">
          Learning with purpose. Growing with confidence.
        </p>
      </aside>
      <section className="flex min-h-screen flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-muted">
            <ArrowLeft size={16} /> Back to school
          </Link>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-14">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[.2em] text-primary">
            {category} portal
          </p>
          <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
          <p className="mb-8 mt-3 text-sm leading-6 text-muted">
            Sign in with your school account to continue.
          </p>
          <form onSubmit={submit} className="space-y-5">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            <label className="block text-sm font-medium">
              Email address
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                className={`mt-2 ${inputClass}`}
                placeholder="you@school.edu.ng"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <div className="relative mt-2">
                <input
                  name="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className={`${inputClass} pr-12`}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow(!show)}
                  className="absolute inset-y-0 right-0 px-3 text-muted"
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-muted">
              <input
                name="remember"
                type="checkbox"
                className="size-4 accent-primary"
              />{" "}
              Keep me signed in on this device
            </label>
            <button
              disabled={busy}
              className={`${buttonClass} w-full justify-between`}
            >
              {busy ? "Signing in…" : "Sign in"}
              <ArrowRight size={18} />
            </button>
          </form>
          {category === "parent" && (
            <Link href="/parent/signup" className="mt-5 inline-flex font-semibold text-primary hover:underline">
              Create a parent account
            </Link>
          )}
          {category === "student" && (
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-primary">
              <Link href="/student/register" className="hover:underline">Apply for admission</Link>
              <Link href="/student/application" className="hover:underline">Check application status</Link>
            </div>
          )}
          <div className="mt-7 border-t border-border pt-6 text-sm leading-6 text-muted">
            <p className="font-semibold text-foreground">
              Need help accessing your account?
            </p>
            <p className="mt-1">
              Contact your school administrator for a secure password reset
              link. If you received an invitation, open the link in your email.
            </p>
          </div>
          <p className="mt-8 flex items-center gap-2 text-xs text-muted">
            <ShieldCheck size={16} /> Your school account is securely protected.
          </p>
        </div>
      </section>
    </main>
  );
}
