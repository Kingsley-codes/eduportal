"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  ApiError,
  type Account,
  type Category,
  type School,
  secondaryClass,
} from "@/lib/api";
type Session = {
  account: Account;
  category: Category;
  school: School | null;
  logout: () => Promise<void>;
  reloadAccount: () => Promise<void>;
  reloadSchool: () => Promise<void>;
};
const Context = createContext<Session | null>(null);
export function usePortal() {
  const context = useContext(Context);
  if (!context) throw new Error("Portal context is required");
  return context;
}
export default function PortalProvider({
  category,
  loading,
  children,
}: {
  category: Category;
  loading: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [user, branding] = await Promise.all([
          api<Account>(`/api/auth/${category}/me`).catch(async (error) => {
            if (!(error instanceof ApiError) || error.status !== 401)
              throw error;
            await api(`/api/auth/${category}/refresh`, {
              method: "POST",
              body: "{}",
            });
            return api<Account>(`/api/auth/${category}/me`);
          }),
          api<School>("/api/school"),
        ]);
        if (!cancelled) {
          setError("");
          setAccount(user);
          setSchool(branding);
        }
      } catch (e) {
        if (!cancelled) {
          if (e instanceof ApiError && e.status === 401) {
            router.replace(`/${category}/login`);
            return;
          }
          setError((e as Error).message);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [category, attempt, router]);
  async function logout() {
    await api(`/api/auth/${category}/logout`, { method: "POST", body: "{}" });
    setAccount(null);
    router.replace(`/${category}/login`);
  }
  async function reloadAccount() {
    setAccount(await api<Account>(`/api/auth/${category}/me`));
  }
  async function reloadSchool() {
    setSchool(await api<School>("/api/school"));
  }
  if (!account) {
    if (!error) return loading;
    return (
      <main
        id="main"
        className="flex min-h-screen items-center justify-center p-6"
      >
        <div className="max-w-md rounded-xl border border-border bg-surface p-8 text-center">
          <h1 className="font-semibold">Your workspace could not be opened</h1>
          <p role="alert" className="mt-3 text-sm text-muted">
            {error}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              className={secondaryClass}
              onClick={() => {
                setError("");
                setAttempt((value) => value + 1);
              }}
            >
              Try again
            </button>
            <button
              className={secondaryClass}
              onClick={() => router.replace(`/${category}/login`)}
            >
              Go to sign in
            </button>
          </div>
        </div>
      </main>
    );
  }
  return (
    <Context.Provider value={{ account, category, school, logout, reloadAccount, reloadSchool }}>
      <div style={{ "--primary": school?.brandColor ?? "#521f35", "--tint": school?.accentColor ?? "#f0e3e7" } as React.CSSProperties} className="contents">
        {children}
      </div>
    </Context.Provider>
  );
}
