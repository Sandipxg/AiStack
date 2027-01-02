import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:3327";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 90_000,
  use: { baseURL },
  webServer: {
    command: "pnpm dev --hostname localhost --port 3327",
    url: baseURL + "/login",
    env: { DATABASE_URL: "" },
    reuseExistingServer: !process.env.CI,
  },
});
