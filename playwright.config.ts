import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const browser = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "test-results/browser-results.json" }]],
  use: {
    baseURL: "http://127.0.0.1:3137",
    launchOptions: browser ? { executablePath: browser } : {},
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node apps/api/dist/main.js",
    url: "http://127.0.0.1:3137/api/health",
    env: { PORT: "3137", HOST: "127.0.0.1", DATABASE_URL: "" },
    reuseExistingServer: false,
    timeout: 30000,
  },
});
