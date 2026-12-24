import { execFileSync } from "node:child_process";
import { afterEach, expect, it, vi } from "vitest";
import { nodeFor } from "../../../../src/mastra/documents/install";

afterEach(() => vi.unstubAllEnvs());

it("gives the process that opens files where programs are, and no key of the server", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-of-the-server");
  vi.stubEnv("NODE_OPTIONS", "--title=server");
  const { execPath, env } = nodeFor("reader.mjs");
  const print = "JSON.stringify(process.env)";
  const its = JSON.parse(execFileSync(execPath, ["-p", print], { env, encoding: "utf8" }));
  expect(its).toMatchObject({ PATH: process.env.PATH, ELECTRON_RUN_AS_NODE: "1" });
  expect(Object.keys(its)).not.toContain("NODE_OPTIONS");
  expect(JSON.stringify(its)).not.toContain("sk-of-the-server");
});
