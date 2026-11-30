import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});

// Node >= 22.4 ships an experimental native `localStorage` that is `undefined`
// unless `--localstorage-file` is passed (and newer Node releases warn about it
// on every start). Inside Vitest's jsdom environment Node's own global shadows
// jsdom's implementation, leaving `window.localStorage` undefined and failing
// otherwise-valid browser tests. Node has no `sessionStorage` global yet, but
// guard it the same way so a future Node release cannot break the suite again.
// On Node versions without the native globals this block never runs, and the
// real jsdom storage is left untouched.
if (
  typeof window !== "undefined" &&
  typeof window.localStorage === "undefined"
) {
  const { JSDOM } = await import("jsdom");
  const storageWindow = new JSDOM("", { url: "http://localhost:3000/" }).window;
  window.localStorage = storageWindow.localStorage;
  if (typeof window.sessionStorage === "undefined") {
    window.sessionStorage = storageWindow.sessionStorage;
  }
}
