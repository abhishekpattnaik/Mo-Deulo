import { API, AUTH_ENDPOINTS } from "@/config";
import { readSession, writeSession } from "./session";

/** A failed server call. `code` is the server's stable error code, or NETWORK when it could not be reached. */
export class ApiError extends Error {
  constructor(public code: string, public status: number, message: string) {
    super(message);
  }
}

interface Session { access_token: string; refresh_token: string; expires_at: number }

let session: Session | null = null;
let loading: Promise<Session | null> | null = null;
let signingIn: Promise<Session> | null = null;

async function request(url: string, init: RequestInit, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError("NETWORK", 0, "The server could not be reached.");
  } finally {
    clearTimeout(timer);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(error?.code ?? "HTTP_ERROR", response.status, error?.message ?? `Request failed (${response.status}).`);
  }
  return body;
}

const authHeaders = { "content-type": "application/json", apikey: API.anonKey };

async function save(raw: unknown): Promise<Session> {
  const data = raw as { access_token: string; refresh_token: string; expires_in: number };
  session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + data.expires_in * 1000 };
  await writeSession(JSON.stringify(session));
  return session;
}

/**
 * A valid access token for the devotee. The first call signs them in
 * anonymously (no details are asked for); later calls reuse or renew the
 * saved session. Phone sign-in replaces this before the pilot.
 */
async function accessToken(): Promise<string> {
  if (!session) {
    loading ??= readSession().then((raw) => (raw ? (JSON.parse(raw) as Session) : null)).catch(() => null);
    session = await loading;
  }
  if (session && session.expires_at - Date.now() > API.tokenRefreshSkewMs) return session.access_token;

  signingIn ??= (async () => {
    try {
      if (session?.refresh_token) {
        try {
          return await save(await request(`${API.authUrl}${AUTH_ENDPOINTS.refresh}`, {
            method: "POST", headers: authHeaders, body: JSON.stringify({ refresh_token: session.refresh_token }),
          }, API.timeoutMs));
        } catch (error) {
          if (error instanceof ApiError && error.code === "NETWORK") throw error;
          // The saved session is no longer valid: fall through to a fresh one.
        }
      }
      return await save(await request(`${API.authUrl}${AUTH_ENDPOINTS.signUp}`, { method: "POST", headers: authHeaders, body: "{}" }, API.timeoutMs));
    } finally {
      signingIn = null;
    }
  })();
  return (await signingIn).access_token;
}

interface Options { auth?: boolean; timeoutMs?: number }

/** GET a server path. Pass `auth` for the devotee's own data. */
export async function apiGet<T>(path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.auth) headers.authorization = `Bearer ${await accessToken()}`;
  return (await request(`${API.baseUrl}${path}`, { headers }, options.timeoutMs ?? API.timeoutMs)) as T;
}

async function send<T>(method: "POST" | "PUT" | "DELETE", path: string, body: unknown, options: Options): Promise<T> {
  // A content type is sent only with a body: the server rejects an empty JSON body.
  const headers: Record<string, string> = body === undefined ? {} : { "content-type": "application/json" };
  if (options.auth) headers.authorization = `Bearer ${await accessToken()}`;
  return (await request(`${API.baseUrl}${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }, options.timeoutMs ?? API.timeoutMs)) as T;
}

/** POST JSON to a server path. */
export const apiPost = <T>(path: string, body: unknown, options: Options = {}) => send<T>("POST", path, body, options);

/** PUT JSON to a server path: replaces what is saved there. */
export const apiPut = <T>(path: string, body: unknown, options: Options = {}) => send<T>("PUT", path, body, options);

/** DELETE a server path. */
export const apiDelete = <T>(path: string, options: Options = {}) => send<T>("DELETE", path, undefined, options);

/** Removes null fields, so server rows match schemas that use "absent" for missing values. */
export function dropNulls<T>(value: T): T {
  if (Array.isArray(value)) return value.map(dropNulls) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null).map(([k, v]) => [k, dropNulls(v)])) as T;
  }
  return value;
}
