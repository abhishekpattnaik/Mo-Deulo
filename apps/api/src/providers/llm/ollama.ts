import { env } from "../../config/env.js";
import { postJson, type LlmProvider } from "./index.js";

/** A local Llama served by Ollama (its native chat endpoint). */
export const ollamaLlm: LlmProvider = {
  name: "ollama",
  async complete({ messages, json }) {
    const data = (await postJson(`${env.LLM_BASE_URL}/api/chat`, {
      model: env.LLM_MODEL,
      messages,
      stream: false,
      ...(json ? { format: "json" } : {}),
      options: { temperature: env.LLM_TEMPERATURE, num_predict: env.LLM_MAX_OUTPUT_TOKENS },
    })) as { message?: { content?: string } };
    return data.message?.content ?? "";
  },
};
