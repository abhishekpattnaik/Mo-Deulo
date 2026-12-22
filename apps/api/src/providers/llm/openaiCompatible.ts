import { env } from "../../config/env.js";
import { postJson, type LlmProvider } from "./index.js";

/**
 * Any server that speaks the OpenAI chat-completions format: a llama.cpp
 * server, Ollama's compatibility endpoint, or a cloud service.
 */
export const openAiCompatibleLlm: LlmProvider = {
  name: "openai_compatible",
  async complete({ messages, json }) {
    const data = (await postJson(
      `${env.LLM_BASE_URL}/v1/chat/completions`,
      {
        model: env.LLM_MODEL,
        messages,
        temperature: env.LLM_TEMPERATURE,
        max_tokens: env.LLM_MAX_OUTPUT_TOKENS,
        ...(json ? { response_format: { type: "json_object" } } : {}),
      },
      env.LLM_API_KEY ? { authorization: `Bearer ${env.LLM_API_KEY}` } : {},
    )) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? "";
  },
};
