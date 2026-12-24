import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/* What the processor asks of the reader: to stop with the request, and to try again when a message is new. */

process.env.APP_DB_PATH = path.join(
  mkdtempSync(path.join(tmpdir(), "openreturn-redactor-files-test-")),
  "app.db",
);

const reader = vi.hoisted(() => ({
  readDocument: vi.fn(async () => ({ refused: "failed" })),
  retryFailures: vi.fn(),
}));
vi.mock("../../../../src/mastra/documents/read", () => ({ ...reader, CHAT_LIMITS: {} }));
const filings = await import("../../../../src/mastra/db/filings");
const { IdRedactor } = await import("../../../../src/mastra/agents/idRedactor");

beforeEach(() => void (process.env.REDACT_IDS = "1"));
afterEach(() => void delete process.env.REDACT_IDS);

it.each([
  ["processInput", 1],
  ["processInputStep", 0],
] as const)("%s reads a file under the request's signal", async (hook, tries) => {
  vi.clearAllMocks();
  const scope = { userId: crypto.randomUUID(), filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  const { signal } = new AbortController();
  await new IdRedactor()[hook]({
    messages: [
      {
        id: "m1",
        role: "user",
        createdAt: new Date(),
        content: { format: 2, parts: [{ type: "file", mimeType: "image/png", data: "iVBO" }] },
      },
    ],
    requestContext: new RequestContext([["userId", scope.userId]]),
    abortSignal: signal,
  } as never);
  expect(reader.readDocument).toHaveBeenCalledWith(expect.anything(), expect.anything(), signal);
  expect(reader.retryFailures).toHaveBeenCalledTimes(tries);
});
