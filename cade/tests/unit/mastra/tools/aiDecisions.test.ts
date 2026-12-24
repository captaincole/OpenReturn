import { RequestContext } from "@mastra/core/request-context";
import { describe, expect, it, vi } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";
import { recordAIDecision } from "../../../../src/mastra/tools/core/aiDecisions";

/* The call must stop before any DB access: the filing lookup is a stub. */
vi.mock("../../../../src/mastra/db/filings", () => ({
  resolveOwnerFilingForYear: async () => {
    throw new Error("filing lookup reached (test stub)");
  },
}));

const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", "owner-test"],
    ["userEmail", "owner@example.test"],
  ]),
};

const record = (decisionKey: string, decision: unknown) =>
  (recordAIDecision.execute as (input: unknown, context: unknown) => Promise<unknown>)(
    {
      year: 2025,
      decisionKey,
      decision,
      rationale: "test",
      supportingFactKeys: [],
      confidence: "high",
      sourceNote: "test",
    },
    context,
  );

/* Form 8949 has no part for another value, so the sale would be on no line. */
describe("record-ai-decision: the Form 8949 box of a sale", () => {
  const KEY = "decisions.trade.acme-2025-03-04-q10.5.form_8949_box";

  it.each(["D", "long_term", "partII.boxA", true])("refuses %j", async (decision) => {
    await expect(record(KEY, decision)).rejects.toThrow(/partII\.boxD.*Nothing was recorded/);
  });

  it("takes a box of the form", async () => {
    await expect(record(KEY, "partII.boxD")).rejects.toThrow(/filing lookup reached/);
  });

  it("leaves other decisions alone", async () => {
    await expect(record("decisions.itemize_vs_standard", "standard")).rejects.toThrow(
      /filing lookup reached/,
    );
  });
});
