// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsForm } from "@/components/settings-form";
import { SETTINGS_STORAGE_KEY } from "@/lib/settings";

beforeEach(() => {
  window.localStorage.clear();
});

describe("SettingsForm", () => {
  it("saves the deployment URL, model, and key, then restores them after a reload", async () => {
    const user = userEvent.setup();
    const first = render(<SettingsForm />);

    const baseUrl = screen.getByLabelText("Model deployment URL");
    await waitFor(() => expect(baseUrl).not.toBeDisabled());

    await user.clear(baseUrl);
    await user.type(baseUrl, "https://openrouter.ai/api/v1");
    const model = screen.getByLabelText("Model");
    await user.clear(model);
    await user.type(model, "openai/gpt-4o-mini");

    const key = screen.getByLabelText("API key");
    expect(key).toHaveAttribute("type", "password");
    await user.type(key, "sk-or-super-secret");
    expect(key).toHaveValue("sk-or-super-secret");

    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(screen.getByRole("status")).toHaveTextContent(/saved/i);

    const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    expect(stored).toContain("https://openrouter.ai/api/v1");
    expect(stored).toContain("openai/gpt-4o-mini");
    expect(stored).toContain("sk-or-super-secret");

    first.unmount();

    render(<SettingsForm />);
    await waitFor(() =>
      expect(screen.getByLabelText("API key")).toHaveValue(
        "sk-or-super-secret",
      ),
    );
    expect(screen.getByLabelText("Model deployment URL")).toHaveValue(
      "https://openrouter.ai/api/v1",
    );
    expect(screen.getByLabelText("Model")).toHaveValue("openai/gpt-4o-mini");
    expect(screen.getByLabelText("API key")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("clears saved settings from the browser", async () => {
    const user = userEvent.setup();
    render(<SettingsForm />);
    await waitFor(() =>
      expect(screen.getByLabelText("Model deployment URL")).not.toBeDisabled(),
    );

    await user.type(screen.getByLabelText("API key"), "sk-to-delete");
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(window.localStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
    expect(screen.getByLabelText("API key")).toHaveValue("");
  });
});
