import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
 * Every tool an agent can call stands behind the ID-token wrapper
 * (redact/withIdTokens.ts). The wrapper's first act shows it is there: with
 * REDACT_IDS on, an input that holds a token the filing never issued is refused
 * before the tool's schema or body sees it. A tool that is not wrapped answers
 * something else, and would be handed "[SSN-1]" as if it were the number.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-tool-registries-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
/* A hosted model name: no model is called. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
delete process.env.CADE_MODEL_URL;

const filings = await import("../../../../src/mastra/db/filings");
const { cade } = await import("../../../../src/mastra/agents/cade");
const { cadeDeductions } = await import("../../../../src/mastra/agents/cadeDeductions");
const { ingestTools, ingestToolSet } =
  await import("../../../../src/mastra/tools/ingest/ingestTools");
const { UnknownTokenError } = await import("../../../../src/mastra/redact/idResolve");

const scope = { userId: "owner", filingId: crypto.randomUUID() };
const requestContext = new RequestContext([
  ["userId", scope.userId],
  ["userEmail", "owner@example.test"],
]);

type Tool = { execute?: (input: unknown, context: unknown) => Promise<unknown> };
const toolsOf = async (agent: typeof cade | typeof cadeDeductions) =>
  (await agent.listTools({ requestContext: requestContext as never })) as Record<string, Tool>;
const registries: Record<string, Record<string, Tool>> = {
  "the return agent's tools": await toolsOf(cade),
  "the deductions agent's tools": await toolsOf(cadeDeductions),
  "the ingest tools Cade loads by name": ingestTools as Record<string, Tool>,
};

beforeAll(async () => {
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});

describe.each(Object.entries(registries))("%s", (_name, tools) => {
  it.each(Object.entries(tools).filter(([, tool]) => tool.execute))(
    "%s refuses a token the filing never issued",
    async (_key, tool) => {
      await expect(tool.execute!({ note: "[SSN-987654]" }, { requestContext })).rejects.toThrow(
        UnknownTokenError,
      );
    },
  );
});

it("covers every ingest tool a skill names", () => {
  expect(Object.keys(ingestTools).sort()).toEqual([...ingestToolSet].map((tool) => tool.id).sort());
  expect(Object.keys(ingestTools).length).toBeGreaterThan(20);
});
