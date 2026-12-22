import type { FastifyReply, FastifyRequest } from "fastify";
import { jwtVerify } from "jose";
import { env } from "../config/env.js";
import { query } from "./db.js";
import { AppError } from "./errors.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

declare module "fastify" {
  interface FastifyRequest {
    /** Set by requireUser: the signed-in devotee's id (a Supabase Auth user id). */
    userId?: string;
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
