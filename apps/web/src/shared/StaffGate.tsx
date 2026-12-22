"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { API, ENDPOINTS } from "@/config";
import { ApiError, apiGet, sessionStore, signIn, signOut } from "./api";

export interface Membership { temple_id: string; role: "admin" | "trust" | "pandit" }

const input = "min-h-11 rounded-lg border border-line bg-surface px-3 text-sm";

function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      setError(e instanceof ApiError && e.code === "NETWORK" ? "The server could not be reached." : "That email and password did not match.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <h1 className="text-xl font-bold">Staff sign-in</h1>
      <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
        Email
        <input className={input} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
        Password
        <input className={input} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-on-dark disabled:opacity-50">
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-xs text-ink-3">
        Development: sample accounts are admin@modeula.example, trust.lingaraj@modeula.example and trust.chandi@modeula.example. Their password is DEV_STAFF_PASSWORD in the .env file.
      </p>
    </form>
  );
}

/**
 * Wraps a workspace page. With a server configured it requires a staff
 * sign-in and hands the page the person's temple memberships; the server
 * enforces them on every request. On sample data it lets everyone through.
 */
export function StaffGate({ need, children }: { need: "admin" | "trust"; children: (memberships: Membership[] | null) => ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get, sessionStore.getServer);
  // What the server said about one particular session. A result for an older
  // session is ignored, so signing out and in as someone else never shows stale access.
  const [result, setResult] = useState<{ token: string; memberships?: Membership[]; error?: string } | null>(null);
  const token = session?.access_token;

  useEffect(() => {
    if (!API.enabled || !token) return;
    let cancelled = false;
    apiGet<{ memberships: Membership[] }>(ENDPOINTS.me)
      .then((me) => { if (!cancelled) setResult({ token, memberships: me.memberships }); })
      .catch((e: unknown) => { if (!cancelled) setResult({ token, error: e instanceof ApiError ? e.message : "Something went wrong." }); });
    return () => { cancelled = true; };
  }, [token]);

  // Signs out a portal that nobody has touched for a while.
  useEffect(() => {
    if (!token) return;
    let timer = window.setTimeout(signOut, API.idleSignOutMs);
    const touched = () => { window.clearTimeout(timer); timer = window.setTimeout(signOut, API.idleSignOutMs); };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, touched, { passive: true }));
    return () => { window.clearTimeout(timer); events.forEach((name) => window.removeEventListener(name, touched)); };
  }, [token]);

  const current = result?.token === token ? result : null;
  const memberships = current?.memberships ?? null;
  const error = current?.error ?? null;

  if (!API.enabled) return <>{children(null)}</>;
  if (!session) return <SignIn />;

  const allowed = memberships?.some((m) => (need === "admin" ? m.role === "admin" : m.role === "admin" || m.role === "trust"));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-3 text-sm text-ink-2 print:hidden">
        <span>{session.email}</span>
        <button onClick={signOut} className="min-h-9 rounded-lg border border-line bg-surface px-3 font-semibold">Sign out</button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}
      {!error && memberships === null && <p className="text-sm text-ink-2">Loading…</p>}
      {memberships !== null && !allowed && <p className="rounded-lg bg-warning-soft p-3 text-sm text-warning">This account does not have access to this workspace.</p>}
      {memberships !== null && allowed && children(memberships)}
    </div>
  );
}
