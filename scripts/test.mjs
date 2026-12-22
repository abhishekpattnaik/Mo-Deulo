#!/usr/bin/env node
/**
 * `pnpm test`: runs the automated tests inside the API container, against the
 * live development stack (the real API, database and Redis). Nothing outside
 * this machine is contacted and no keys are needed.
 *
 * The stack must be running first: `pnpm dev:stack`.
 * Pass file names to run only some tests, e.g. `pnpm test bookings`.
 */
import { spawnSync } from "node:child_process";

const COMPOSE = ["compose", "-p", "modeula-dev", "-f", "docker/docker-compose.dev.yml", "--env-file", ".env"];
const TIMEOUT_SECONDS = 240;

const running = spawnSync("docker", [...COMPOSE, "ps", "--status", "running", "--services"], { encoding: "utf8" });
if (running.status !== 0 || !running.stdout.split("\n").includes("api")) {
  console.error("The development stack is not running. Start it with `pnpm dev:stack`, wait for it to be healthy, then run `pnpm test` again.");
  process.exit(1);
}

// Test files run one after another: they share one database, and several of them count or change the
// same temples. Each file still cleans up only what it created.
const only = process.argv.slice(2);
const files = only.length > 0 ? only.map((name) => `src/tests/${name.replace(/\.test\.ts$/, "")}.test.ts`).join(" ") : '"src/tests/*.test.ts"';
const command = `cd /repo/apps/api && timeout ${TIMEOUT_SECONDS} pnpm exec tsx --test --test-concurrency=1 --test-force-exit --test-reporter=spec ${files}`;
const result = spawnSync("docker", [...COMPOSE, "exec", "-T", "api", "sh", "-c", command], { stdio: "inherit" });
process.exit(result.status ?? 1);
