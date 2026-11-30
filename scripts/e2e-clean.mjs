#!/usr/bin/env node
/**
 * Cross-platform reset of the Playwright E2E workspace (runs from the
 * webServer command in playwright.config.ts). Uses Node APIs instead of
 * POSIX-only `rm -rf`/`mkdir -p` so the E2E suite boots on Windows, macOS,
 * and Linux alike. The `.e2e` directory itself is recreated automatically by
 * `createDatabase()` in lib/db/client.ts when the server opens its database.
 */
import { rmSync } from "node:fs";

rmSync(".e2e", { recursive: true, force: true });
