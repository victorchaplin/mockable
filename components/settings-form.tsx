"use client";

import { useEffect, useState } from "react";
import {
  clearSettings,
  defaultSettings,
  loadSettings,
  saveSettings,
  type LlmSettings,
} from "@/lib/settings";

export function SettingsForm() {
  const [settings, setSettings] = useState<LlmSettings>(defaultSettings);
  const [status, setStatus] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = loadSettings();
    // Hydrate browser-only settings after mount to keep SSR output deterministic.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setSettings(stored);
    setLoaded(true);
  }, []);

  function update<K extends keyof LlmSettings>(key: K, value: LlmSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setStatus(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    saveSettings(settings);
    setStatus("Settings saved in this browser.");
  }

  function handleClear() {
    clearSettings();
    setSettings(defaultSettings());
    setStatus("Settings cleared from this browser.");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-xl flex-col gap-5"
      aria-label="LLM settings"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="llm-base-url" className="text-sm font-medium">
          Model deployment URL
        </label>
        <input
          id="llm-base-url"
          value={settings.baseUrl}
          onChange={(event) => update("baseUrl", event.target.value)}
          disabled={!loaded}
          placeholder="https://api.openai.com/v1"
          spellCheck={false}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm shadow-sm outline-none focus:border-slate-900"
        />
        <p className="text-xs text-slate-500">
          Base URL of an OpenAI-compatible endpoint, e.g.
          https://api.openai.com/v1 or https://openrouter.ai/api/v1. A
          trailing /chat/completions is removed automatically.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="llm-model" className="text-sm font-medium">
          Model
        </label>
        <input
          id="llm-model"
          value={settings.model}
          onChange={(event) => update("model", event.target.value)}
          placeholder="gpt-4o"
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="llm-api-key" className="text-sm font-medium">
          API key
        </label>
        <input
          id="llm-api-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={settings.apiKey}
          onChange={(event) => update("apiKey", event.target.value)}
          placeholder="sk-..."
          className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm shadow-sm outline-none focus:border-slate-900"
        />
        <p className="text-xs text-slate-500">
          Stored in this browser only (localStorage). The server never stores or
          logs your key; it is sent per request to your model deployment.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Save settings
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Clear
        </button>
        {status ? (
          <span role="status" className="text-sm text-emerald-700">
            {status}
          </span>
        ) : null}
      </div>
    </form>
  );
}
