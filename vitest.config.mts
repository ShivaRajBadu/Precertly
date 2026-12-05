import { defineConfig } from "vitest/config";
import path from "node:path";
import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";

if (existsSync(".env")) loadEnvFile(".env");
// Integration tests create and delete practices: never run them against Neon production.
// They use TEST_DATABASE_URL (local Docker Postgres or a throwaway Neon branch) or are skipped.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { include: ["src/**/*.test.ts"], environment: "node", fileParallelism: false, testTimeout: 30_000 },
});
