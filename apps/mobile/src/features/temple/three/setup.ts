/**
 * Must be imported before anything that loads three.js.
 * three's CommonJS build calls process.emitWarning, which exists in Node but
 * not in React Native. Without this the app crashes at start-up.
 */
const proc = globalThis.process as unknown as { emitWarning?: (...args: unknown[]) => void } | undefined;
if (proc && typeof proc.emitWarning !== "function") {
  proc.emitWarning = () => {};
}

export {};
