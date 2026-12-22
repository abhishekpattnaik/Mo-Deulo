import { env } from "../../config/env.js";
import { ollamaLlm } from "./ollama.js";
import { openAiCompatibleLlm } from "./openaiCompatible.js";

export interface LlmMessage { role: "system" | "user" | "assistant"; content: string }

/**
 * The reasoning model, behind one interface. The assistant imports this and
 * never a specific provider; LLM_PROVIDER in .env picks the adapter, so
 * moving from a local Llama to a cloud model is a configuration change.
 */
export interface LlmProvider {
  readonly name: string;
  /** Returns the model's reply. With `json: true` the reply is a JSON object as text. */
  complete(input: { messages: LlmMessage[]; json?: boolean }): Promise<string>;
}

/** Thrown when the model server cannot be reached or does not answer in time. */
export class LlmUnavailableError extends Error {}

/** Shared request helper: applies the configured timeout and turns failures into LlmUnavailableError. */
export async function postJson(url: string, body: unknown, headers: Record<string, string> = {}): Promise<unknown> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(env.LLM_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`model server answered ${response.status}`);
    return await response.json();
  } catch (error) {
    throw new LlmUnavailableError(error instanceof Error ? error.message : String(error));
  }
}

const PROVIDERS: Record<typeof env.LLM_PROVIDER, LlmProvider> = {
  ollama: ollamaLlm,
  openai_compatible: openAiCompatibleLlm,
};

export const llm: LlmProvider = PROVIDERS[env.LLM_PROVIDER];
