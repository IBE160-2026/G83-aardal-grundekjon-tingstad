import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Use a local .env when there is one (DATABASE_URL turns on the integration tests); in CI the
// variables come from the environment.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on the environment.
}

// Without DATABASE_URL the integration tests skip themselves; say so, or the run looks fully green.
// (In CI the integration tests throw instead, so they can never be skipped there.)
if (!process.env.DATABASE_URL && !process.env.CI) {
  console.warn(
    "\n⚠ DATABASE_URL is not set: the integration tests in tests/integration are SKIPPED.\n" +
      "  Run them with: cp .env.example .env (PowerShell: Copy-Item .env.example .env),\n" +
      "  docker compose up -d db, npm run db:migrate, npm test. See «Tester» in README.\n",
  );
}

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // `server-only` throws outside React Server Components; tests run server code directly.
      "server-only": path("./tests/stubs/server-only.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/e2e/**", "tests/lint/fixtures/**", "node_modules/**"],
    environment: "node",
    // The lint test loads ESLint with the TypeScript resolver, which is slow on first run.
    testTimeout: 30_000,
    server: {
      deps: {
        // Better Auth's nextCookies() imports next/headers itself; inlining Better Auth lets the
        // integration tests' mock of next/headers reach that import.
        inline: ["better-auth"],
      },
    },
  },
});
