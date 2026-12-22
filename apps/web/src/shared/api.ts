"use client";

import { API, AUTH_ENDPOINTS } from "@/config";

/** A failed server call. `code` is the server's error code, or NETWORK when it could not be reached. */
export class ApiError extends Error {
  constructor(public code: string, public status: number, message: string) {
    super(message);
  }
}

export interface Session { access_token: string; refresh_token: string; expires_at: number; email: string }

const listeners = new Set<() => void>();
let cached: Session | null | undefined;

/*
 * The session is kept in sessionStorage: it belongs to this browser tab and
 * is gone when the tab or the browser closes, so a sign-in is never left
 * behind on a shared computer. Earlier builds kept it in localStorage; any
 * copy found there is removed.
 */
function read(): Session | null {
  if (cached !== undefined) return cached;
  try {
    window.localStorage.removeItem(API.sessionKey);
    const raw = window.sessionStorage.getItem(API.sessionKey);
    cached = raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    cached = null;
  }
  return cached;
}

function write(session: Session | null) {
  cached = session;
  try {
    if (session) window.sessionStorage.setItem(API.sessionKey, JSON.stringify(session));
    else window.sessionStorage.removeItem(API.sessionKey);
  } catch {
    // storage unavailable: the session lasts until the page is reloaded
  }
  listeners.forEach((l) => l());
}

/** For useSyncExternalStore: the session as an external store. */
export const sessionStore = {
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  get: () => read(),
  getServer: () => null,
};

async function request(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError("NETWORK", 0, "The server could not be reached.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const b = body as { error?: { code?: string; message?: string }; error_description?: string; msg?: string } | null;
    throw new ApiError(b?.error?.code ?? "HTTP_ERROR", response.status, b?.error?.message ?? b?.error_description ?? b?.msg ?? `Request failed (${response.status}).`);
  }
  return body;
}

const authHeaders = { "content-type": "application/json", apikey: API.anonKey };
const toSession = (raw: unknown, email: string): Session => {
  const d = raw as { access_token: string; refresh_token: string; expires_in: number };
  return { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000, email };
};

/** Staff sign-in with email and password, through Supabase Auth. */
export async function signIn(email: string, password: string) {
  write(toSession(await request(`${API.authUrl}${AUTH_ENDPOINTS.signIn}`, { method: "POST", headers: authHeaders, body: JSON.stringify({ email, password }) }), email));
}

/**
 * Signs out here and on the server. The browser's copy is cleared at once;
 * the server is then told to end the session, so its refresh token can no
 * longer be used even if it was copied.
 */
export function signOut() {
  const session = read();
  write(null);
  if (session) {
    void fetch(`${API.authUrl}${AUTH_ENDPOINTS.signOut}`, { method: "POST", headers: { ...authHeaders, authorization: `Bearer ${session.access_token}` } }).catch(() => {});
  }
}

async function accessToken(): Promise<string> {
  let session = read();
  if (!session) throw new ApiError("UNAUTHENTICATED", 401, "Please sign in.");
  if (session.expires_at - Date.now() < API.tokenRefreshSkewMs) {
    try {
      session = toSession(await request(`${API.authUrl}${AUTH_ENDPOINTS.refresh}`, { method: "POST", headers: authHeaders, body: JSON.stringify({ refresh_token: session.refresh_token }) }), session.email);
      write(session);
    } catch (error) {
      if (error instanceof ApiError && error.code !== "NETWORK") write(null); // the session has ended
      throw error;
    }
  }
  return session.access_token;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return (await request(`${API.baseUrl}${path}`, {
      ...init,
      // A content type is sent only with a body: the server rejects an empty JSON body.
      headers: { ...(init.body ? { "content-type": "application/json" } : {}), authorization: `Bearer ${await accessToken()}`, ...init.headers },
    })) as T;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) write(null); // token rejected: ask to sign in again
    throw error;
  }
}

export const apiGet = <T,>(path: string) => call<T>(path);
export const apiPost = <T,>(path: string, body: unknown) => call<T>(path, { method: "POST", body: JSON.stringify(body) });
export const apiPut = <T,>(path: string, body: unknown) => call<T>(path, { method: "PUT", body: JSON.stringify(body) });
export const apiDelete = <T,>(path: string) => call<T>(path, { method: "DELETE" });
