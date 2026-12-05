import { defineConfig } from "@playwright/test";

// Browser tests run against a production build with the mock AI model and a disposable database.
// Local:  docker compose up -d db && npm run build && npm run test:e2e
// CI:     see .github/workflows/ci.yml
const port = 3200;
const db = process.env.TEST_DATABASE_URL ?? "postgres://precertly:precertly@localhost:5433/precertly";

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    channel: process.env.CI ? undefined : "chrome", // locally use installed Chrome
    trace: "retain-on-failure",
    acceptDownloads: true,
  },
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATABASE_URL: db,
      APP_URL: `http://localhost:${port}`,
      AI_MODEL: "mock/test",
      STORAGE_DRIVER: "db",
      PHI_ENCRYPTION_KEY: process.env.PHI_ENCRYPTION_KEY ?? "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=",
    },
  },
});
