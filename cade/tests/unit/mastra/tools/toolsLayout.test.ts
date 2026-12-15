import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Keeps `src/mastra/tools/` organized into its four role folders (2S) so new
 * tools do not land as loose files at the root. Files inside each folder remain
 * inactive until explicitly imported and registered.
 */
const TOOLS_ROOT = resolve(__dirname, "../../../../src/mastra/tools");
const EXPECTED_SUBFOLDERS = ["core", "deductions", "entities", "ingest"];

describe("cade tools folder layout", () => {
  it("contains only the four role subfolders and no loose files at the root", () => {
    const entries = readdirSync(TOOLS_ROOT, { withFileTypes: true });
    const looseFiles = entries.filter((entry) => !entry.isDirectory()).map((entry) => entry.name);
    const dirs = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    expect(looseFiles).toEqual([]);
    expect(dirs).toEqual(EXPECTED_SUBFOLDERS);
  });
});
