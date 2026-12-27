import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    /* Reading a photo with the real OCR engine can take several seconds. */
    testTimeout: 20_000,
    setupFiles: ["./tests/support/reader.ts"],
  },
});
