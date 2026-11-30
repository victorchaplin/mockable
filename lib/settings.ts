"use client";

import { DEFAULT_LLM_BASE_URL, DEFAULT_LLM_MODEL } from "./llm/catalog";

/**
 * BYOK settings live in the browser only (design D3). Nothing here ever talks
 * to the server except as per-request headers added by `lib/llm-client.ts`.
 */

export type LlmSettings = {
  baseUrl: string;
  model: string;
  apiKey: string;
};

export const SETTINGS_STORAGE_KEY = "mockable:llm-settings";

export function defaultSettings(): LlmSettings {
  const envBaseUrl = process.env.NEXT_PUBLIC_DEFAULT_LLM_BASE_URL;
  const envModel = process.env.NEXT_PUBLIC_DEFAULT_LLM_MODEL;
  return {
    baseUrl: envBaseUrl?.trim() || DEFAULT_LLM_BASE_URL,
    model: envModel?.trim() || DEFAULT_LLM_MODEL,
    apiKey: "",
  };
}

/** Read saved settings; returns null when nothing valid is stored. */
export function loadSettings(): LlmSettings | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LlmSettings>;
    if (typeof parsed !== "object" || parsed === null) return null;
    const fallback = defaultSettings();
    return {
      baseUrl:
        typeof parsed.baseUrl === "string" && parsed.baseUrl.trim()
          ? parsed.baseUrl
          : fallback.baseUrl,
      model:
        typeof parsed.model === "string" && parsed.model.trim()
          ? parsed.model
          : fallback.model,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
    };
  } catch {
    return null;
  }
}

export function saveSettings(settings: LlmSettings): void {
  if (typeof window === "undefined") return;
  const fallback = defaultSettings();
  window.localStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({
      baseUrl: settings.baseUrl.trim() || fallback.baseUrl,
      model: settings.model.trim() || fallback.model,
      apiKey: settings.apiKey.trim(),
    }),
  );
}

export function clearSettings(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
}

export function hasApiKey(settings: LlmSettings | null): boolean {
  return Boolean(settings?.apiKey?.trim());
}
