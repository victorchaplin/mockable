import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import {
  DEFAULT_LLM_BASE_URL,
  DEFAULT_LLM_MODEL,
  LLM_HEADERS,
} from "./catalog";

export { LLM_HEADERS };

export type LlmConfig = {
  baseUrl: string;
  model: string;
  apiKey: string;
};

export type LlmConfigErrorCode =
  | "missing_key"
  | "invalid_base_url";

export class LlmConfigError extends Error {
  code: LlmConfigErrorCode;

  constructor(code: LlmConfigErrorCode, message: string) {
    super(message);
    this.name = "LlmConfigError";
    this.code = code;
  }
}

/**
 * Normalize a user-supplied deployment URL: trim it, drop trailing slashes and
 * a trailing "/chat/completions" (a common paste mistake).
 */
export function normalizeBaseUrl(raw: string): string {
  let url = raw.trim().replace(/\/+$/, "");
  url = url.replace(/\/chat\/completions$/i, "");
  return url.replace(/\/+$/, "");
}

/**
 * Read the per-request BYOK credentials from headers. Error messages are safe
 * to show to users and never include the key.
 */
export function parseLlmHeaders(headers: Headers): LlmConfig {
  const apiKey = headers.get(LLM_HEADERS.apiKey)?.trim() ?? "";
  const baseUrlHeader = headers.get(LLM_HEADERS.baseUrl)?.trim() ?? "";
  const modelHeader = headers.get(LLM_HEADERS.model)?.trim() ?? "";

  if (!apiKey) {
    throw new LlmConfigError(
      "missing_key",
      "No LLM API key provided. Open Settings and add your API key.",
    );
  }

  const baseUrl = baseUrlHeader
    ? normalizeBaseUrl(baseUrlHeader)
    : DEFAULT_LLM_BASE_URL;

  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new LlmConfigError(
      "invalid_base_url",
      "The model deployment URL is not a valid URL. Open Settings and use a full http(s) URL such as https://api.openai.com/v1.",
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new LlmConfigError(
      "invalid_base_url",
      "The model deployment URL must start with http:// or https://. Open Settings and check the URL.",
    );
  }

  return {
    baseUrl,
    model: modelHeader || DEFAULT_LLM_MODEL,
    apiKey,
  };
}

/**
 * Build one OpenAI-compatible provider instance for this request from the
 * user's deployment URL and key (design D3). Any provider is configuration,
 * not code: whatever OpenAI-compatible endpoint the user points at works.
 */
export function buildLanguageModel(config: LlmConfig): LanguageModel {
  return createOpenAICompatible({
    name: "byok",
    apiKey: config.apiKey,
    baseURL: config.baseUrl,
  })(config.model);
}
