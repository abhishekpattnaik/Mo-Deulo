#!/usr/bin/env node
/**
 * Creates .env from .env.example with freshly generated development secrets.
 * Safe to re-run: an existing .env is left untouched unless --force is given.
 */
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const target = `${root}.env`;
const force = process.argv.includes("--force");
const lan = process.argv.includes("--lan");

if (existsSync(target) && !force) {
  console.log(".env already exists. Nothing changed. Use --force to regenerate (this resets sign-ins).");
  process.exit(0);
}

const b64url = (input) => Buffer.from(input).toString("base64url");
/** A long-lived HS256 token carrying only a role, as Supabase's anon and service keys do. */
function signRoleToken(role, secret) {
  const now = Math.floor(Date.now() / 1000);
  const tenYears = 10 * 365 * 24 * 60 * 60;
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ role, iss: "modeula-dev", iat: now, exp: now + tenYears }));
  const signature = createHmac("sha256", secret).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${signature}`;
}

const jwtSecret = randomBytes(32).toString("hex");
const generated = {
  POSTGRES_PASSWORD: randomBytes(18).toString("hex"),
  JWT_SECRET: jwtSecret,
  SUPABASE_ANON_KEY: signRoleToken("anon", jwtSecret),
  SUPABASE_SERVICE_ROLE_KEY: signRoleToken("service_role", jwtSecret),
  PG_META_CRYPTO_KEY: randomBytes(24).toString("hex"),
};

/** This machine's address on the local network, for testing on a real phone. */
function lanAddress() {
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return null;
}

let text = readFileSync(`${root}.env.example`, "utf8");
for (const [key, value] of Object.entries(generated)) {
  text = text.replace(new RegExp(`^${key}=__GENERATE__$`, "m"), `${key}=${value}`);
}
const address = lan ? lanAddress() : null;
if (address) text = text.replace(/^(\w+_PUBLIC_URL=http:\/\/)localhost/gm, `$1${address}`);

writeFileSync(target, text, { mode: 0o600 });
console.log(`.env created with generated secrets${address ? ` and public URLs set to ${address}` : ""}.`);
if (!lan) console.log("Testing on a real phone? Re-run with --force --lan to use this machine's network address.");
