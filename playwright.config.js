import { defineConfig } from "@playwright/test";
import process from "node:process";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:5174",
    channel: process.env.ELBHERY_BROWSER || undefined,
    viewport: { width: 1366, height: 768 },
  },
  webServer: {
    command: "pnpm dev --host 127.0.0.1 --port 5174 --strictPort",
    url: "http://127.0.0.1:5174",
    reuseExistingServer: true,
  },
});
