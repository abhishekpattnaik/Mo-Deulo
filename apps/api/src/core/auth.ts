import type { FastifyReply, FastifyRequest } from "fastify";
import { jwtVerify } from "jose";
import { env } from "../config/env.js";
import { query } from "./db.js";
import { AppError } from "./errors.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export type StaffRole = "admin" | "trust" | "pandit";
export interface Membership { temple_id: string; role: StaffRole }

declare module "fastify" {
  interface FastifyRequest {
    /** Set by requireUser: the signed-in devotee's id (a Supabase Auth user id). */
    userId?: string;
    /** Set by requireStaff: the temples this person works for, and in what role. */
    memberships?: Membership[];
  }
}

/**
 * Verifies the Supabase Auth access token and makes sure a row exists for
 * the user. Tokens are issued by the Auth service; the API only checks them.
 */
export async function requireUser(request: FastifyRequest, _reply: FastifyReply) {
  const header = request.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new AppError(401, "UNAUTHENTICATED", "Sign-in is required.");
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret, { algorithms: ["HS256"], audience: "authenticated" }));
  } catch {
    throw new AppError(401, "UNAUTHENTICATED", "The sign-in token is invalid or has expired.");
  }
  if (typeof payload.sub !== "string") throw new AppError(401, "UNAUTHENTICATED", "The sign-in token has no user.");
  request.userId = payload.sub;
  await query(
    "insert into users (id, is_anonymous) values ($1, $2) on conflict (id) do nothing",
    [payload.sub, payload.is_anonymous === true],
  );
}

/** Like requireUser, and also requires at least one temple membership. For the portal. */
export async function requireStaff(request: FastifyRequest, reply: FastifyReply) {
  await requireUser(request, reply);
  const { rows } = await query<Membership>("select temple_id, role from temple_memberships where user_id = $1", [request.userId]);
  if (rows.length === 0) throw new AppError(403, "NOT_STAFF", "This account has no portal access.");
  request.memberships = rows;
}

/** Throws unless the signed-in staff member holds one of `roles` at this temple. */
export function assertTempleRole(request: FastifyRequest, templeId: string, roles: StaffRole[]) {
  const ok = request.memberships?.some((m) => m.temple_id === templeId && roles.includes(m.role));
  if (!ok) throw new AppError(403, "FORBIDDEN", "You do not have access to this temple.");
}

export const isAdmin = (request: FastifyRequest) => request.memberships?.some((m) => m.role === "admin") ?? false;
export function assertAdmin(request: FastifyRequest) {
  if (!isAdmin(request)) throw new AppError(403, "FORBIDDEN", "Platform admin access is required.");
}

