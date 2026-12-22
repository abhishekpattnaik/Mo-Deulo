#!/usr/bin/env node
/**
 * Enforces the project's structure rules. Run with `pnpm lint` (or `pnpm check`).
 *
 * 1. Feature isolation: a file in src/features/<a> may not import src/features/<b>.
 * 2. Layering: src/core and src/config may not import from src/features or the registry.
 * 3. Only route files (src/app) and src/registry.ts may import features.
 * 4. No hardcoded colours: hex and rgb() literals belong in packages/ui-tokens/tokens.json.
 * 5. No hardcoded storage keys or route strings outside src/config.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(fileURLToPath(new URL(".", import.meta.url)), "..", "src");
const errors = [];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const IMPORT = /from\s+["']([^"']+)["']|require\(\s*["']([^"']+)["']\s*\)/g;
const COLOUR = /#[0-9a-fA-F]{3,8}\b|rgba?\(/;
const STORAGE_KEY = /["']modeula\.[a-z]+\.v\d+["']/;
const ROUTE_CALL = /\b(navigate|push|replace)\(\s*["']\//;

for (const file of walk(SRC)) {
  const rel = relative(SRC, file).split(sep).join("/");
  const [top, featureName] = rel.split("/");
  const source = readFileSync(file, "utf8");
  const fail = (line, message) => errors.push(`${rel}:${line}  ${message}`);

  source.split("\n").forEach((text, i) => {
    const line = i + 1;
    const code = text.replace(/\/\/.*$/, ""); // ignore line comments
    if (/^\s*(\*|\/\*)/.test(text)) return; // ignore block-comment lines

    for (const m of code.matchAll(IMPORT)) {
      const target = m[1] ?? m[2];
      const feature = target.match(/^@\/features\/([^/]+)/)?.[1];
      if (feature) {
        if (top === "features" && feature !== featureName) {
          fail(line, `feature "${featureName}" must not import feature "${feature}"`);
        } else if (top !== "features" && top !== "app" && rel !== "registry.ts") {
          fail(line, `only route files and registry.ts may import features (found "${target}")`);
        } else if ((top === "app" || rel === "registry.ts") && target.split("/").length > 3) {
          fail(line, `import a feature through its index, not "${target}"`);
        }
      }
      if (target === "@/registry" && top !== "app") {
        fail(line, "only route files may import the registry");
      }
    }

    if (COLOUR.test(code)) fail(line, "hardcoded colour: move it to packages/ui-tokens/tokens.json");
    if (top !== "config" && STORAGE_KEY.test(code)) fail(line, "hardcoded storage key: use STORAGE_KEYS from @/config");
    if (top !== "config" && ROUTE_CALL.test(code)) fail(line, "hardcoded route: use ROUTES from @/config");
  });
}

if (errors.length > 0) {
  console.error(`Convention check failed (${errors.length}):\n` + errors.map((e) => `  ${e}`).join("\n"));
  process.exit(1);
}
console.log("Convention check passed: features are isolated and no hardcoded colours, storage keys or routes were found.");
