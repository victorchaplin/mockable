import { describe, expect, it } from "vitest";
import {
  LLM_HEADERS,
  LlmConfigError,
  buildLanguageModel,
  normalizeBaseUrl,
  parseLlmHeaders,
} from "@/lib/llm/providers";
import { DEFAULT_LLM_BASE_URL, DEFAULT_LLM_MODEL } from "@/lib/llm/catalog";

function headers(values: Record<string, string>): Headers {
  const result = new Headers();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
}

describe("normalizeBaseUrl", () => {
  it("strips trailing slashes and a trailing /chat/completions", () => {
    expect(normalizeBaseUrl("https://api.openai.com/v1/")).toBe(
      "https://api.openai.com/v1",
    );
    expect(
      normalizeBaseUrl("https://api.openai.com/v1/chat/completions"),
    ).toBe("https://api.openai.com/v1");
    expect(normalizeBaseUrl("  http://localhost:11434/v1  ")).toBe(
      "http://localhost:11434/v1",
    );
  });
});

describe("parseLlmHeaders", () => {
  it("reads the deployment URL, model, and key from request headers", () => {
    const config = parseLlmHeaders(
      headers({
        [LLM_HEADERS.apiKey]: "sk-test-123",
        [LLM_HEADERS.baseUrl]: "https://api.openai.com/v1/",
        [LLM_HEADERS.model]: "gpt-4o-mini",
      }),
    );
    expect(config).toEqual({
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4o-mini",
      apiKey: "sk-test-123",
    });
  });

  it("falls back to the default deployment URL and model", () => {
    const config = parseLlmHeaders(
      headers({ [LLM_HEADERS.apiKey]: "sk-test-123" }),
    );
    expect(config.baseUrl).toBe(DEFAULT_LLM_BASE_URL);
    expect(config.model).toBe(DEFAULT_LLM_MODEL);
  });

  it("rejects a missing key without echoing any secret", () => {
    try {
      parseLlmHeaders(
        headers({
          [LLM_HEADERS.baseUrl]: "https://api.openai.com/v1",
          [LLM_HEADERS.model]: "gpt-4o",
        }),
      );
      throw new Error("expected parseLlmHeaders to throw");
    } catch (error) {
      const info = error as LlmConfigError;
      expect(info.code).toBe("missing_key");
      expect(info.message).toMatch(/Settings/);
      expect(info.message).not.toMatch(/sk-/);
    }
  });

  it("rejects a non-http(s) deployment URL and never includes the key", () => {
    const secret = "sk-super-secret-key-value";
    try {
      parseLlmHeaders(
        headers({
          [LLM_HEADERS.apiKey]: secret,
          [LLM_HEADERS.baseUrl]: "ftp://example.com/v1",
          [LLM_HEADERS.model]: "whatever",
        }),
      );
      throw new Error("expected parseLlmHeaders to throw");
    } catch (error) {
      const info = error as LlmConfigError;
      expect(info.code).toBe("invalid_base_url");
      expect(info.message).not.toContain(secret);
      expect(info.message).toMatch(/http/);
    }
  });

  it("rejects a deployment URL that is not a URL at all", () => {
    try {
      parseLlmHeaders(
        headers({
          [LLM_HEADERS.apiKey]: "sk-test",
          [LLM_HEADERS.baseUrl]: "not a url",
        }),
      );
      throw new Error("expected parseLlmHeaders to throw");
    } catch (error) {
      expect((error as LlmConfigError).code).toBe("invalid_base_url");
    }
  });
});

describe("buildLanguageModel", () => {
  it("builds a model for a custom deployment URL", () => {
    const model = buildLanguageModel({
      baseUrl: "http://localhost:11434/v1",
      model: "llama3",
      apiKey: "test-key",
    }) as unknown as { modelId?: string };
    expect(model).toBeTruthy();
    expect(model.modelId).toBe("llama3");
  });

  it("builds a model for the default OpenAI-compatible URL", () => {
    const model = buildLanguageModel({
      baseUrl: DEFAULT_LLM_BASE_URL,
      model: DEFAULT_LLM_MODEL,
      apiKey: "test-key",
    });
    expect(model).toBeTruthy();
  });
});
