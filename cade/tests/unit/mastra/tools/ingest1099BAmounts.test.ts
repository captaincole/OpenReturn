/*
 * Form 1099-B box 1g (wash sale loss disallowed) and box 4 (federal income
 * tax withheld): the trade fact keeps both, and the return reads them. Form
 * 8949 code W with the loss in column (g) as a positive number
 * (irs-8949-inst-2025::sec::part-ii::b38); box 4 of a Form 1099 on Form 1040
 * line 25b (irs-1040-inst-2025::sec::line-25b-form-s-1099::b01).
 */

import { RequestContext } from "@mastra/core/request-context";
import { evaluateScenario } from "@openreturn/engine";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";

const tempDir = mkdtempSync(join(tmpdir(), "openreturn-ingest-1099b-amounts-"));
process.env.APP_DB_PATH = join(tempDir, "app.db");
process.env.DECISION_REVIEW = "off";

const { getAppDb, ensureAppSchema } = await import("../../../../src/mastra/db/appDb");
const { listDecisions } = await import("../../../../src/mastra/db/aiDecisions");
const { createOwnerFiling } = await import("../../../../src/mastra/db/filings");
const { listFacts } = await import("../../../../src/mastra/db/taxFacts");
const { ingest1099B } = await import("../../../../src/mastra/tools/ingest/ingest1099B");

const USER_ID = "user-ingest-1099b-amounts";
const FILING_ID = "filing-ingest-1099b-amounts";
const scope = { userId: USER_ID, filingId: FILING_ID };
const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", USER_ID],
    ["userEmail", "tester@example.com"],
  ]),
};

const SALE = {
  description: "TEST CORP",
  quantity: 10,
  dateAcquired: "01/02/25",
  dateSold: "06/02/25",
  proceeds: 5000,
  costBasis: 6000,
  term: "short_term",
  basisReported: true,
};

/* One 1099-B into an empty filing; returns the trade facts and decisions it wrote. */
async function ingest(trades: Array<Record<string, unknown>>) {
  await getAppDb().execute({ sql: "DELETE FROM tax_facts WHERE filing_id = ?", args: [FILING_ID] });
  await getAppDb().execute({
    sql: "DELETE FROM ai_decisions WHERE filing_id = ?",
    args: [FILING_ID],
  });
  const execute = ingest1099B.execute as (input: unknown, ctx: unknown) => Promise<unknown>;
  await execute(
    {
      year: 2025,
      accountSlug: "test-broker",
      payer: { name: "Test Broker", tin: "00-0000002" },
      form: "1099-B",
      trades,
    },
    context,
  );
  return { facts: await listFacts(scope), decisions: await listDecisions(scope) };
}

const tradeValue = async (trade: Record<string, unknown>) => {
  const { facts } = await ingest([trade]);
  const row = facts.find((fact) => fact.key.startsWith("account.test-broker.trades."));
  return row?.value as Record<string, unknown>;
};

/* The jonan return with its sales replaced by what the tool wrote. */
async function evaluateWith(trades: Array<Record<string, unknown>>) {
  const jonan = await loadScenario("jonan");
  const written = await ingest(trades);
  const facts = [
    ...jonan.facts.filter((fact) => fact.category !== "investment_income"),
    ...written.facts,
  ];
  const decisions = [
    ...jonan.decisions.filter((row) => !row.decisionKey.endsWith(".form_8949_box")),
    ...written.decisions,
  ];
  const result = evaluateScenario({
    filing: { id: "ingest-1099b-amounts", taxYear: 2025 },
    facts: facts as typeof jonan.facts,
    decisions: decisions as typeof jonan.decisions,
    authEmail: null,
  });
  return (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
}

describe("ingest-1099-b keeps box 1g and box 4", () => {
  beforeAll(async () => {
    await ensureAppSchema();
    await getAppDb().execute({
      sql: `INSERT INTO users (id, email, display_name) VALUES (?, ?, ?)`,
      args: [USER_ID, "tester@example.com", "Test User"],
    });
    await createOwnerFiling({ filingId: FILING_ID, userId: USER_ID, taxYear: 2025 });
  });

  afterAll(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("records a box 1g amount as code W and a column (g) adjustment", async () => {
    const value = await tradeValue({ ...SALE, washSaleLossDisallowed: 300 });
    expect(value.adjustmentCode).toBe("W");
    expect(value.adjustmentAmount).toBe(300);
  });

  it("records box 4 on the trade", async () => {
    const value = await tradeValue({ ...SALE, federalIncomeTaxWithheld: 200 });
    expect(value.federalIncomeTaxWithheld).toBe(200);
  });

  it("does not count a wash sale twice when code W and its amount are given too", async () => {
    const value = await tradeValue({
      ...SALE,
      adjustmentCode: "W",
      adjustmentAmount: 300,
      washSaleLossDisallowed: 300,
    });
    expect(value.adjustmentCode).toBe("W");
    expect(value.adjustmentAmount).toBe(300);
  });

  it("adds the wash sale to another code's adjustment", async () => {
    const value = await tradeValue({
      ...SALE,
      adjustmentCode: "B",
      adjustmentAmount: -100,
      washSaleLossDisallowed: 300,
    });
    expect(value.adjustmentCode).toBe("BW");
    expect(value.adjustmentAmount).toBe(200);
  });

  it("takes an uncoded column (g) amount equal to the wash sale amount as the wash sale", async () => {
    const value = await tradeValue({
      ...SALE,
      adjustmentAmount: 300,
      washSaleLossDisallowed: 300,
    });
    expect(value.adjustmentCode).toBe("W");
    expect(value.adjustmentAmount).toBe(300);
  });

  it.each([
    ["another code with no amount", { adjustmentCode: "B" }],
    ["an uncoded amount that is not the wash sale amount", { adjustmentAmount: 50 }],
  ])("refuses a wash sale with %s, and writes no sale", async (_, adjustment) => {
    await expect(
      ingest([SALE, { ...SALE, quantity: 5, ...adjustment, washSaleLossDisallowed: 300 }]),
    ).rejects.toThrow(/cannot be combined with the other adjustment/);
    expect(await listFacts(scope)).toEqual([]);
  });

  /* Section 1091(a) disallows only a loss (usc-26-2025::sec::s1091::a). */
  it.each([
    ["a negative amount", { washSaleLossDisallowed: -300 }],
    ["an amount on a gain", { costBasis: 4000, washSaleLossDisallowed: 300 }],
    ["an amount larger than the loss", { washSaleLossDisallowed: 1000.01 }],
  ])("refuses %s, and writes no sale", async (_, change) => {
    await expect(ingest([SALE, { ...SALE, quantity: 5, ...change }])).rejects.toThrow(
      /no larger than the loss/,
    );
    expect(await listFacts(scope)).toEqual([]);
  });

  it("keeps an amount above the net loss of a row of several lots (VARIOUS)", async () => {
    const value = await tradeValue({
      ...SALE,
      dateAcquired: "VARIOUS",
      costBasis: 4000,
      washSaleLossDisallowed: 300,
    });
    expect(value.adjustmentCode).toBe("W");
    expect(value.adjustmentAmount).toBe(300);
  });

  it("takes a wash sale equal to the whole loss", async () => {
    const value = await tradeValue({ ...SALE, washSaleLossDisallowed: 1000 });
    expect(value.adjustmentCode).toBe("W");
    expect(value.adjustmentAmount).toBe(1000);
  });

  it("ignores an amount of exactly 0: no code W", async () => {
    const value = await tradeValue({ ...SALE, washSaleLossDisallowed: 0 });
    expect(value).not.toHaveProperty("adjustmentCode", expect.anything());
    expect(value).not.toHaveProperty("adjustmentAmount", expect.anything());
  });

  it("keeps the amount of a noncovered sale with no basis: the loss is not known yet", async () => {
    const { costBasis: _basis, ...noBasis } = SALE;
    const value = await tradeValue({
      ...noBasis,
      basisReported: false,
      washSaleLossDisallowed: 300,
    });
    expect(value.adjustmentCode).toBe("W");
    expect(value.adjustmentAmount).toBe(300);
  });

  /* Code B on box B: "enter -0- in column (g)" (irs-8949-inst-2025::sec::part-ii::b31). */
  it("nets a wash sale onto code B of a box B sale with no amount", async () => {
    const value = await tradeValue({
      ...SALE,
      basisReported: false,
      adjustmentCode: "B",
      washSaleLossDisallowed: 300,
    });
    expect(value.adjustmentCode).toBe("BW");
    expect(value.adjustmentAmount).toBe(300);
  });

  it("leaves a sale with neither amount as before", async () => {
    const value = await tradeValue(SALE);
    expect(value).not.toHaveProperty("adjustmentCode", expect.anything());
    expect(value).not.toHaveProperty("adjustmentAmount", expect.anything());
    expect(value).not.toHaveProperty("federalIncomeTaxWithheld", expect.anything());
  });

  it("a $300 wash sale reaches Form 8949 and Schedule D; $200 of box 4 reaches line 25b", async () => {
    const without = await evaluateWith([SALE]);
    expect(without("form-8949", "0.part1.row1_gain_loss")).toBe(-1000);
    const before25b = without("form-1040", "line.25b");

    const value = await evaluateWith([
      { ...SALE, washSaleLossDisallowed: 300, federalIncomeTaxWithheld: 200 },
    ]);
    expect(value("form-8949", "0.part1.row1_adjustment_code")).toBe("W");
    expect(value("form-8949", "0.part1.row1_adjustment_amount")).toBe(300);
    expect(value("form-8949", "0.part1.row1_gain_loss")).toBe(-700);
    expect(value("schedule-d", "0.line.1b_adjustments")).toBe(300);
    expect(value("schedule-d", "0.line.1b_gain_loss")).toBe(-700);
    expect(value("form-1040", "line.25b")).toBe(((before25b as number | undefined) ?? 0) + 200);
  });
});
