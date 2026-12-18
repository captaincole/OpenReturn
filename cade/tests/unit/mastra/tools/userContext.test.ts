import { MessageList } from "@mastra/core/agent";
import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";
import { deductionsThreadId, mainThreadId } from "../../../../src/mastra/threads";

process.env.APP_DB_PATH = path.join(
  mkdtempSync(path.join(tmpdir(), "openreturn-user-context-")),
  "app.db",
);
const { createOwnerFiling } = await import("../../../../src/mastra/db/filings");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const { requireProcessorUserContext, requireUserContext } =
  await import("../../../../src/mastra/tools/core/userContext");
const { tokenFor, valueFor } = await import("../../../../src/mastra/db/idVault");

const userId = "test-user";
const requestContext = new RequestContext<CadeRequestContext>([
  ["userId", userId],
  ["userEmail", "owner@example.com"],
]);
const tool = (threadId: string, resourceId = userId) =>
  requireUserContext({ requestContext, agent: { threadId, resourceId } });
const processor = (threadId: string) =>
  requireProcessorUserContext({
    requestContext: new RequestContext([["userId", userId]]),
    messageList: new MessageList({ threadId, resourceId: userId }),
  });

beforeAll(async () => {
  await createOwnerFiling({ userId, filingId: "first", taxYear: 2024 });
  await createOwnerFiling({ userId, filingId: "second", taxYear: 2025 });
  await createOwnerFiling({ userId: "another", filingId: "other", taxYear: 2024 });
});

describe("per-filing chat context", () => {
  it("uses the same vault for both conversations and tools, with separate values in another year", async () => {
    for (const [year, filingId, ssn] of [
      [2024, "first", "666-12-3456"],
      [2025, "second", "666-65-4321"],
    ] as const) {
      const main = mainThreadId(userId, year);
      const deductions = deductionsThreadId(userId, year);
      const { scope } = await processor(main);
      expect(scope).toEqual({ userId, filingId });
      expect((await processor(deductions)).scope).toEqual(scope);
      expect(await tokenFor(scope, "SSN", ssn)).toBe("[SSN-1]");
      expect(await valueFor((await tool(main)).scope, "[SSN-1]")).toBe(ssn);
      expect(await valueFor((await tool(deductions)).scope, "[SSN-1]")).toBe(ssn);
    }
  });

  it("rejects another user's thread or resource and malformed threads before choosing a filing", async () => {
    for (const thread of [
      mainThreadId("another", 2024),
      userId + "::2024::other",
      userId + "::02024",
      "unknown",
    ]) {
      await expect(tool(thread)).rejects.toThrow(/thread/);
      await expect(processor(thread)).rejects.toThrow(/thread/);
    }
    await expect(tool(mainThreadId(userId, 2024), "another")).rejects.toThrow(/another user/);
  });

  it("requires active ownership even on a correctly named thread", async () => {
    const thread = mainThreadId(userId, 2023);
    await createOwnerFiling({ userId, filingId: "revoked", taxYear: 2023 });
    await getAppDb().execute({
      sql: "UPDATE filing_members SET revoked_at = ? WHERE user_id = ? AND filing_id = ?",
      args: [new Date().toISOString(), userId, "revoked"],
    });
    await expect(processor(thread)).rejects.toThrow(/No owner filing/);
    await expect(tool(thread)).rejects.toThrow(/No owner filing/);
  });

  it("keeps the default for direct tool calls with no thread", async () => {
    expect((await requireUserContext({ requestContext })).filingId).toBe("second");
  });
});
