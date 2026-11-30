/**
 * Shared BYOK constants: the request header names and the settings defaults
 * (design D3). Kept free of SDK imports so client components can use it.
 */

/** Header names used by every LLM-bound request. */
export const LLM_HEADERS = {
  apiKey: "x-llm-api-key",
  baseUrl: "x-llm-base-url",
  model: "x-llm-model",
} as const;

export const DEFAULT_LLM_BASE_URL = "https://api.openai.com/v1";
export const DEFAULT_LLM_MODEL = "gpt-4o";
