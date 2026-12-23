import { defineConfig } from "vitest/config";

/*
 * An integration test here runs Cade's real agent for several turns against
 * real databases: the longest takes about 4.5 seconds alone. Several agents run
 * the suites at once on one machine, so the default 5 seconds failed on tests
 * that pass alone. The limit guards against a test that hangs, not against a
 * slow one. It is the engine's limit (engine/vitest.config.ts).
 */
export default defineConfig({
  test: {
    testTimeout: 20_000,
  },
});
