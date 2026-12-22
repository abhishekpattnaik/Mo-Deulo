/**
 * Central configuration: the one place to change app behaviour.
 *
 * - Behaviour values (keys, routes, limits, timings, flags) live in this folder.
 * - Design values (colours, gradients, shadows, type, spacing) live in
 *   packages/ui-tokens/tokens.json.
 * - Sample data lives inside each feature's `data/` folder.
 *
 * Nothing outside this folder should contain a literal storage key, route,
 * timeout, limit or feature switch.
 */
export * from "./api";
export * from "./app";
export * from "./features";
export * from "./routes";
export * from "./booking";
export * from "./panji";
export * from "./darshan";
export * from "./temple";
export * from "./motion";
export * from "./additions";
