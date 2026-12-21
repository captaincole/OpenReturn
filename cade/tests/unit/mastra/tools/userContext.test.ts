import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";
import { deductionsThreadId, mainThreadId } from "../../../../src/mastra/threads";

/*
 * The ID redactor and the tools must pick the same filing: a token is issued in
 * one vault and resolved in the same one. Both go through requireUserContext.
 */

process.env.APP_DB_PATH = path.join(
  mkdtempSync(path.join(tmpdir(), "openreturn-user-context-")),
  "app.db",
);
const { createOwnerFiling } = await import("../../../../src/mastra/db/filings");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const { requireProcessorUserContext, requireUserContext } =
  await import("../../../../src/mastra/tools/core/userContext");
const { tokenFor } = await import("../../../../src/mastra/db/idVault");
const { resolveDeep } = await import("../../../../src/mastra/redact/idResolve");

const userId = "test-user";
const contextOf = (user: string) =>
  new RequestContext<CadeRequestContext>([
    ["userId", user],
    ["userEmail", "owner@example.com"],
  ]);
/* A tool call as Mastra makes it: the request context, and the run's thread when it has memory. */
const tool = (threadId?: string, user = userId) =>
  requireUserContext({
    requestContext: contextOf(user),
    ...(threadId ? { agent: { threadId, resourceId: user } } : {}),
  });
const processor = (user = userId) =>
  requireProcessorUserContext({ requestContext: contextOf(user) as RequestContext });

beforeAll(async () => {
  await createOwnerFiling({ userId, filingId: "prior", taxYear: 2024 });
  await createOwnerFiling({ userId, filingId: "current", taxYear: 2025 });
});

describe("the filing a call works on", () => {
  it.each([
    ["no thread (an eval, a direct call)", undefined],
    ["the return conversation", mainThreadId(userId, 2025)],
    ["the deductions conversation", deductionsThreadId(userId, 2025)],
    ["a thread the web app did not build (Mastra Studio, curl)", "studio-thread-3f6c1d"],
    ["a thread named for another year", mainThreadId(userId, 2024)],
  ])("is the current year's for a tool on %s", async (_name, threadId) => {
    expect(await tool(threadId)).toMatchObject({
      taxYear: 2025,
      filingId: "current",
      scope: { userId, filingId: "current" },
    });
  });

  it("is the same for the redactor, so a token it issues resolves in the tool", async () => {
    const { scope } = await processor();
    expect(scope).toEqual((await tool(mainThreadId(userId, 2025))).scope);
    const token = await tokenFor(scope, "SSN", "666-12-3456");
    const resolved = await resolveDeep((await tool("studio-thread-3f6c1d")).scope, { ssn: token });
    expect(resolved.value).toEqual({ ssn: "666-12-3456" });
  });

  it("needs an active owner, for the redactor as for a tool", async () => {
    await createOwnerFiling({ userId: "left", filingId: "revoked", taxYear: 2025 });
    await getAppDb().execute({
      sql: "UPDATE filing_members SET revoked_at = ? WHERE user_id = ? AND filing_id = ?",
      args: [new Date().toISOString(), "left", "revoked"],
    });
    await expect(processor("left")).rejects.toThrow(/No owner filing/);
    await expect(tool(undefined, "left")).rejects.toThrow(/No owner filing/);
  });

  it("needs a signed-in request", async () => {
    await expect(requireProcessorUserContext({})).rejects.toThrow(/requestContext missing/);
  });
});
