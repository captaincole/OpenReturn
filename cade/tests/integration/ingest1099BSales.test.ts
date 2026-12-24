/*
 * The sales of a Form 1099-B or 1099-DA, through the tool, a real app.db (a temp
 * file) and the engine: every sale that the statement lists is on the return
 * once, however the calls are split, repeated or corrected. "Enter all sales and
 * exchanges of capital assets" (irs-8949-inst-2025::sec::line-1::b01).
 */

import { RequestContext } from "@mastra/core/request-context";
import type { EvaluatedScenario } from "@openreturn/engine";
import {
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  PRIOR_YEAR_RETURN_KEYS,
} from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { describe, expect, it, vi } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/* Set before the db modules load: they read the paths when they first open. */
const dir = mkdtempSync(path.join(tmpdir(), "openreturn-1099b-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");
process.env.DECISION_REVIEW = "off";

const { getAppDb } = await import("../../src/mastra/db/appDb");
const filings = await import("../../src/mastra/db/filings");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const decisions = await import("../../src/mastra/db/aiDecisions");
const { loadAndEvaluateScenario } = await import("../../src/mastra/loadScenario");
const { ingest1099B } = await import("../../src/mastra/tools/ingest/ingest1099B");
const { ingest1099Int } = await import("../../src/mastra/tools/ingest/ingest1099Forms");
const { listAIDecisions } = await import("../../src/mastra/tools/core/aiDecisions");
const { confirmPriorYearCarryforward } =
  await import("../../src/mastra/tools/ingest/priorYearTools");

/*
 * Alex: single, one W-2 of $79,000, a federal refund of $585 and no sale. His
 * scenario records "Schedule D does not file"; with a sale the engine decides.
 */
const base = await loadScenario("alex");
const YEAR = base.taxYear;
const alexDecisions = base.decisions.filter(
  ({ decisionKey }) => !/must_file_(schedule_d|8949)$/.test(decisionKey),
);

interface Filing {
  scope: { userId: string; filingId: string };
  context: { requestContext: RequestContext<CadeRequestContext> };
}

async function alexFiling(): Promise<Filing> {
  const userId = crypto.randomUUID();
  const scope = { userId, filingId: crypto.randomUUID() };
  const row = { userId, filingId: scope.filingId, taxYear: YEAR };
  await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
  await taxFacts.recordFacts(
    scope,
    base.facts.map(({ category, key, value }) => ({
      ...row,
      id: crypto.randomUUID(),
      category,
      key,
      value,
    })),
  );
  for (const { decisionKey, decision, rationale, supportingFactKeys, confidence } of alexDecisions)
    await decisions.recordDecision(scope, {
      ...row,
      id: crypto.randomUUID(),
      decisionKey,
      decision,
      rationale,
      supportingFactKeys,
      confidence,
    });
  const requestContext = new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", `${userId}@example.test`],
  ]);
  return { scope, context: { requestContext } };
}

type Result = {
  tradeIds: string[];
  factsWritten: number;
  decisionsWritten: number;
  note?: string;
};

const run = <Output>(tool: { execute?: unknown }, input: object, { context }: Filing) =>
  (tool.execute as (input: unknown, context: unknown) => Promise<Output>)(
    { year: YEAR, ...input },
    context,
  );

/* The note of a call whose sale is already on the return. */
const ALREADY = expect.stringContaining("still counts once");

const ingest = async (
  filing: Filing,
  trades: object[],
  call: Record<string, unknown> = {},
): Promise<Result> => {
  /* The newest row of a key is the one that counts, to the millisecond. */
  await sleep(2);
  const payer = { name: "Example Broker", tin: "00-0000002" };
  return run(ingest1099B, { payer, form: "1099-B", trades, ...call }, filing);
};

/* Held 4 years, a $20,000 gain. */
const LONG = {
  description: "INDEX FUND ADM",
  symbol: "IDXF",
  quantity: 100,
  dateAcquired: "01/15/21",
  dateSold: "09/09/25",
  proceeds: 30000,
  costBasis: 10000,
  term: "long_term",
  basisReported: true,
};
/* The same security, sale date and quantity, held 6 months, a $5,000 gain. */
const SHORT = { ...LONG, dateAcquired: "03/03/25", costBasis: 25000, term: "short_term" };
const OTHER = { ...LONG, symbol: "BNDX", description: "BOND FUND", proceeds: 1500, costBasis: 500 };

/* A sale and its box as an earlier version of the tool saved them. */
async function saveSale(
  { scope }: Filing,
  accountSlug: string,
  { term: _term, basisReported: _basisReported, ...sale }: typeof LONG,
  box: string,
): Promise<string> {
  await sleep(2);
  const row = { ...scope, taxYear: YEAR };
  const tradeId = `idxf-2025-09-09-q${sale.quantity}`;
  const key = `account.${accountSlug}.trades.${tradeId}`;
  await taxFacts.recordFacts(scope, [
    {
      ...row,
      id: crypto.randomUUID(),
      category: "investment_income",
      key,
      value: { tradeId, ...sale },
    },
  ]);
  await decisions.recordDecision(scope, {
    ...row,
    id: crypto.randomUUID(),
    decisionKey: `decisions.trade.${tradeId}.form_8949_box`,
    decision: box,
    rationale: "Saved by an earlier version",
    supportingFactKeys: [key],
    confidence: "high",
  });
  return tradeId;
}

const evaluate = (filing: Filing) =>
  loadAndEvaluateScenario(filing.scope, { id: filing.scope.filingId, taxYear: YEAR });

function line(scenario: EvaluatedScenario, formId: string, name: string): unknown {
  const field = scenario.forms
    .get(formId)
    ?.fields.find((each) => each.fieldId === `${formId}.${name}`);
  return field?.result.ok ? field.result.value : undefined;
}

/* Net short-term gain (Schedule D line 7) and net long-term gain (line 15). */
async function gains(filing: Filing): Promise<{ short: unknown; long: unknown }> {
  const scenario = await evaluate(filing);
  return {
    short: line(scenario, "schedule-d", "0.line.7_net_short_term_gain_loss"),
    long: line(scenario, "schedule-d", "0.line.15_net_long_term_gain_loss"),
  };
}

const tradeKeys = async ({ scope }: Filing): Promise<string[]> => {
  const facts = await taxFacts.listFacts(scope, { category: "investment_income" });
  return facts.map((fact) => fact.key);
};

describe("a sale of a fraction of a share", () => {
  it("is taxed: a $20,000 gain on 10.5 shares adds $3,000 of tax (15%)", async () => {
    const filing = await alexFiling();
    expect(line(await evaluate(filing), "form-1040", "line.35a")).toBe(585);
    await ingest(filing, [{ ...LONG, quantity: 10.5 }]);
    const scenario = await evaluate(filing);
    expect(line(scenario, "form-1040", "line.7a")).toBe(20000);
    expect(line(scenario, "form-1040", "line.37")).toBe(2415);
  });
});

describe("the same security, sale date and quantity at two brokers", () => {
  const atSecondBroker = { payer: { name: "Second Brokerage", tin: "00-0000003" } };

  it.each([
    ["long-term first", LONG, SHORT],
    ["short-term first", SHORT, LONG],
  ])("each sale keeps its own Form 8949 box: %s", async (_, first, second) => {
    const filing = await alexFiling();
    await ingest(filing, [first]);
    await expect(ingest(filing, [second], atSecondBroker)).rejects.toThrow(/additionalLots: true/);
    await ingest(filing, [second], { ...atSecondBroker, additionalLots: true });
    expect(await gains(filing)).toEqual({ short: 5000, long: 20000 });
    /* The second statement again: still one sale at each broker. */
    expect(await ingest(filing, [second], atSecondBroker)).toMatchObject({ note: ALREADY });
    expect(await gains(filing)).toEqual({ short: 5000, long: 20000 });
  });
});

describe("a statement in several calls", () => {
  it("refuses a sale that looks like a recorded one, and records nothing of the call", async () => {
    const filing = await alexFiling();
    await ingest(filing, [LONG]);
    await expect(ingest(filing, [OTHER, SHORT])).rejects.toThrow(
      /Nothing was recorded.*idxf-2025-09-09-q100 \(.*costBasis 10000 recorded, 25000 in this call.*additionalLots: true/s,
    );
    expect(await tradeKeys(filing)).toHaveLength(1);
    expect(await gains(filing)).toEqual({ short: 0, long: 20000 });
  });

  it.each([
    ["one way", LONG, SHORT],
    ["the other way", SHORT, LONG],
  ])("adds another lot when the call says so, once: %s", async (_, first, second) => {
    const filing = await alexFiling();
    await ingest(filing, [first]);
    await ingest(filing, [second], { additionalLots: true });
    expect(await gains(filing)).toEqual({ short: 5000, long: 20000 });
    const again = await ingest(filing, [second], { additionalLots: true });
    expect(again).toMatchObject({ note: ALREADY, tradeIds: ["idxf-2025-09-09-q100-2"] });
    expect(await gains(filing)).toEqual({ short: 5000, long: 20000 });
  });

  it("counts identical rows of one call, and a call sent twice once", async () => {
    const filing = await alexFiling();
    const first = await ingest(filing, [LONG, LONG]);
    expect(first.tradeIds).toEqual(["idxf-2025-09-09-q100", "idxf-2025-09-09-q100-2"]);
    const again = await ingest(filing, [LONG, LONG]);
    expect(again).toMatchObject({ tradeIds: first.tradeIds, note: ALREADY });
    expect(again.note).toContain("counts once: idxf-2025-09-09-q100, idxf-2025-09-09-q100-2.");
    expect((await gains(filing)).long).toBe(40000);
  });

  it("adds an identical row that comes in a later call", async () => {
    const filing = await alexFiling();
    await ingest(filing, [LONG]);
    await expect(ingest(filing, [LONG, OTHER])).rejects.toThrow(/\(the same amounts\)/);
    const bothRows = [LONG, LONG, OTHER];
    await ingest(filing, bothRows, { additionalLots: true });
    expect((await gains(filing)).long).toBe(41000);
    await ingest(filing, bothRows, { additionalLots: true });
    expect((await gains(filing)).long).toBe(41000);
  });

  it("knows a row read twice with another date format, name or CUSIP", async () => {
    const filing = await alexFiling();
    await ingest(filing, [LONG]);
    const reread = { ...LONG, dateSold: "9/9/2025", dateAcquired: "1/15/2021", cusip: "000000000" };
    const again = await ingest(filing, [{ ...reread, description: "Index Fund Admiral" }]);
    expect(again).toMatchObject({ note: ALREADY, tradeIds: ["idxf-2025-09-09-q100"] });
    expect((await gains(filing)).long).toBe(20000);
  });

  it.each(["symbol", "quantity"])("stops at a row read again without its %s", async (field) => {
    const filing = await alexFiling();
    await ingest(filing, [LONG]);
    const reread = { ...LONG, [field]: undefined };
    await expect(ingest(filing, [reread])).rejects.toThrow(/recorded as idxf-2025-09-09-q100 \(/);
    expect((await gains(filing)).long).toBe(20000);
  });

  it("sees the sales of a call sent at the same time", async () => {
    const filing = await alexFiling();
    const calls = await Promise.allSettled([ingest(filing, [LONG]), ingest(filing, [SHORT])]);
    expect(calls.map((call) => call.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await tradeKeys(filing)).toHaveLength(1);
  });

  it("can send a call again as it is after a failure", async () => {
    const filing = await alexFiling();
    vi.spyOn(getAppDb(), "batch").mockRejectedValueOnce(new Error("disk full"));
    await expect(ingest(filing, [LONG, OTHER])).rejects.toThrow("disk full");
    expect(await tradeKeys(filing)).toEqual([]);
    expect(await ingest(filing, [LONG, OTHER])).toMatchObject({ factsWritten: 2 });
    expect((await gains(filing)).long).toBe(21000);
  });
});

describe("a corrected sale", () => {
  it("replaces the recorded one, with its box", async () => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG]);
    const corrected = { ...SHORT, correctsTradeId: tradeIds[0] };
    expect(await ingest(filing, [corrected, OTHER])).toMatchObject({ factsWritten: 2 });
    expect(await gains(filing)).toEqual({ short: 5000, long: 1000 });
    await ingest(filing, [corrected, OTHER]);
    expect(await gains(filing)).toEqual({ short: 5000, long: 1000 });
  });

  it("can have another quantity or date than the recorded one", async () => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG]);
    await ingest(filing, [
      { ...LONG, quantity: 10, dateSold: "09/08/25", correctsTradeId: tradeIds[0] },
    ]);
    expect((await gains(filing)).long).toBe(20000);
  });

  it.each([
    ["quantity", { quantity: 10 }],
    ["sale date", { dateSold: "09/08/25" }],
    ["symbol", { symbol: "IDXX" }],
  ])("is not added when the first call comes again: another %s", async (_, change) => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG]);
    await ingest(filing, [{ ...LONG, ...change, correctsTradeId: tradeIds[0] }]);
    await expect(ingest(filing, [LONG])).rejects.toThrow(
      /recorded as idxf-2025-09-09-q100, replaced since \(/,
    );
    await expect(ingest(filing, [LONG], { additionalLots: true })).rejects.toThrow(
      /replaced since/,
    );
    expect((await gains(filing)).long).toBe(20000);
    /* The statement lists both sales after all. */
    await ingest(filing, [LONG, { ...LONG, ...change }], { additionalLots: true });
    expect((await gains(filing)).long).toBe(40000);
  });

  it("changes nothing when it fails", async () => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG]);
    const corrected = { ...SHORT, correctsTradeId: tradeIds[0] };
    vi.spyOn(getAppDb(), "batch").mockRejectedValueOnce(new Error("disk full"));
    await expect(ingest(filing, [corrected])).rejects.toThrow("disk full");
    expect(await gains(filing)).toEqual({ short: 0, long: 20000 });
    await ingest(filing, [corrected]);
    expect(await gains(filing)).toEqual({ short: 5000, long: 0 });
  });

  it("names a sale of the account, once", async () => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG]);
    await expect(ingest(filing, [{ ...SHORT, correctsTradeId: "idxf-1" }])).rejects.toThrow(
      /Nothing was recorded.*idxf-1.*list-ai-decisions, decisionKey decisions.scope.has_repor/s,
    );
    /* What the refusal tells Cade to look up. */
    const decisionKey = "decisions.scope.has_reportable_sales";
    const found = await run<{ decisions: object[] }>(listAIDecisions, { decisionKey }, filing);
    expect(found.decisions[0]).toMatchObject({
      supportingFactKeys: [`account.example-broker.trades.${tradeIds[0]}`],
    });
    const twice = [LONG, SHORT].map((sale) => ({ ...sale, correctsTradeId: tradeIds[0] }));
    await expect(ingest(filing, twice)).rejects.toThrow(/Nothing was recorded/);
    expect(await gains(filing)).toEqual({ short: 0, long: 20000 });
  });
});

/* Every sale adds a fact and a decision, so an active trader's return holds many rows. */
describe("a return with more than 2,000 facts and 500 decisions", () => {
  async function addRows({ scope }: Filing, category = "investment_income"): Promise<void> {
    const row = { ...scope, taxYear: YEAR };
    await taxFacts.recordFacts(
      scope,
      Array.from({ length: 2001 }, (_, i) => ({
        ...row,
        id: crypto.randomUUID(),
        category,
        key: `test.row_${i}`,
        value: i,
      })),
    );
    for (let i = 0; i <= 500; i++)
      await decisions.recordDecision(scope, {
        ...row,
        id: crypto.randomUUID(),
        decisionKey: `decisions.row_${i}`,
        decision: i,
        rationale: "test",
        supportingFactKeys: [],
        confidence: "high",
      });
  }

  it("keeps the first sale and its box", async () => {
    const filing = await alexFiling();
    /* The dates say short-term; the broker says long-term. */
    await ingest(filing, [{ ...LONG, dateAcquired: "03/03/25" }]);
    await addRows(filing);
    expect(await gains(filing)).toEqual({ short: 0, long: 20000 });
  });

  it("keeps this year's filing status when last year's is confirmed", async () => {
    const filing = await alexFiling();
    await taxFacts.recordFact(filing.scope, {
      ...filing.scope,
      id: crypto.randomUUID(),
      taxYear: YEAR,
      category: "prior_year_return",
      key: PRIOR_YEAR_RETURN_KEYS.form1040,
      value: { returnYear: YEAR - 1, filingStatus: "married_filing_separately" },
    });
    await addRows(filing);
    const confirmed = await run(
      confirmPriorYearCarryforward,
      { fields: ["filing_status"] },
      filing,
    );
    expect(confirmed).toMatchObject({
      recorded: [],
      skipped: [{ key: "decisions.scope.filing_status" }],
    });
  });

  it("adds a child's second form to the first", async () => {
    const filing = await alexFiling();
    await taxFacts.recordFact(filing.scope, {
      ...filing.scope,
      id: crypto.randomUUID(),
      taxYear: YEAR,
      category: "dependents",
      key: makeDependentFactKey("kid"),
      value: { firstName: "Kid", lastName: "Example", relationship: "Daughter" },
    });
    const form = (name: string, box1: number) =>
      run(
        ingest1099Int,
        { payer: { name, tin: "00-0000004" }, dependentSlug: "kid", box1 },
        filing,
      );
    await form("First Bank", 3000);
    await addRows(filing, "dependents");
    await form("Second Bank", 100);
    const key = makeChildInvestmentIncomeFactKey("kid");
    const [income] = await taxFacts.listFactsByKeys(filing.scope, YEAR, [key]);
    expect(income?.value).toMatchObject({ taxableInterest: 3100 });
  });
});

/* A $1,000 loss; washSale.ts turns its wash sale into code W, box 4 goes to Form 1040 line 25b. */
describe("a sale with a wash sale or federal withholding", () => {
  const LOSS = { ...SHORT, costBasis: 31000 };
  const WASHED = { ...LOSS, washSaleLossDisallowed: 300 };
  const WITHHELD = { ...LOSS, federalIncomeTaxWithheld: 200 };
  const ID = "idxf-2025-09-09-q100";
  const loss = async (filing: Filing) => {
    const scenario = await evaluate(filing);
    return {
      gain: line(scenario, "schedule-d", "0.line.7_net_short_term_gain_loss"),
      withheld: line(scenario, "form-1040", "line.25b") ?? 0,
    };
  };

  it("counts once when its call comes twice, on a fraction of a share too", async () => {
    const filing = await alexFiling();
    const sale = { ...WASHED, federalIncomeTaxWithheld: 200, quantity: 10.5 };
    await ingest(filing, [sale]);
    expect(await loss(filing)).toEqual({ gain: -700, withheld: 200 });
    expect(await ingest(filing, [sale])).toMatchObject({ note: ALREADY });
    expect(await loss(filing)).toEqual({ gain: -700, withheld: 200 });
  });

  it("is the same sale when a blank box is read as 0", async () => {
    const filing = await alexFiling();
    const zeros = { washSaleLossDisallowed: 0, federalIncomeTaxWithheld: 0, adjustmentAmount: 0 };
    await ingest(filing, [LOSS]);
    expect(await ingest(filing, [{ ...LOSS, ...zeros }])).toMatchObject({ note: ALREADY });
  });

  /* A corrected statement, or a sale that a version without these amounts recorded. */
  it.each([
    ["the wash sale", WASHED, /adjustmentAmount blank recorded, 300/, { gain: -700, withheld: 0 }],
    ["the withholding", WITHHELD, /Withheld blank recorded, 200/, { gain: -1000, withheld: 200 }],
  ])("is corrected by a statement that adds only %s", async (_, sale, refusal, expected) => {
    const filing = await alexFiling();
    await saveSale(filing, "example-broker", LOSS, "partI.boxA");
    await expect(ingest(filing, [sale])).rejects.toThrow(refusal);
    await expect(ingest(filing, [sale], { additionalLots: true })).rejects.toThrow(refusal);
    expect(await loss(filing)).toEqual({ gain: -1000, withheld: 0 });
    await ingest(filing, [{ ...sale, correctsTradeId: ID }]);
    expect(await loss(filing)).toEqual(expected);
    expect(await ingest(filing, [sale])).toMatchObject({ note: ALREADY, tradeIds: [ID] });
    expect(await loss(filing)).toEqual(expected);
  });

  it("is one of two lots when only one lot has a wash sale", async () => {
    const filing = await alexFiling();
    await ingest(filing, [LOSS]);
    for (let call = 0; call < 2; call++) {
      await ingest(filing, [LOSS, WASHED], { additionalLots: true });
      expect((await loss(filing)).gain).toBe(-1700);
    }
  });

  it("records nothing of a call with a wash sale that cannot be one", async () => {
    const filing = await alexFiling();
    const onGain = { ...OTHER, washSaleLossDisallowed: 300 };
    await expect(ingest(filing, [LOSS, onGain])).rejects.toThrow(
      /Nothing was recorded.*"BOND FUND".*no larger than the loss/s,
    );
    expect(await tradeKeys(filing)).toEqual([]);
  });
});

describe("one account in two spellings", () => {
  it.each([
    ["j-p-morgan", "j.p.morgan"],
    ["j.p.morgan", "j-p-morgan"],
    ["fidelity", "Fidelity"],
  ])("%s, then %s: the statement counts once", async (first, second) => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG], { accountSlug: first });
    const again = await ingest(filing, [LONG], { accountSlug: second });
    expect(again).toMatchObject({ note: ALREADY, tradeIds });
    await ingest(filing, [{ ...SHORT, correctsTradeId: tradeIds[0] }], { accountSlug: second });
    expect(await gains(filing)).toEqual({ short: 5000, long: 0 });
  });
});

/* The slug is Cade's own: two readings of one statement can give its account two. */
describe("a sale like one of another account", () => {
  const elsewhere = { accountSlug: "example-individual" };

  it.each([
    ["as it is", {}, /the same amounts/],
    ["without its symbol", { symbol: undefined }, /security idxf recorded/],
    ["without its quantity", { quantity: undefined }, /quantity 100 recorded, blank/],
    ["with VARIOUS dates", { dateAcquired: "VARIOUS" }, /dateAcquired 2021-01-15 recorded/],
    ["corrected", { costBasis: 12000 }, /costBasis 10000 recorded, 12000 in this call/],
  ])("is refused, and counts once: read %s", async (_, change, differs) => {
    const filing = await alexFiling();
    await ingest(filing, [LONG], elsewhere);
    const refused = ingest(filing, [{ ...LONG, ...change }, OTHER]);
    await expect(refused).rejects.toThrow(/Nothing was recorded.*account example-individual \(/s);
    await expect(refused).rejects.toThrow(differs);
    expect(await gains(filing)).toEqual({ short: 0, long: 20000 });
  });

  it("is added to the account the error names, or to its own", async () => {
    const filing = await alexFiling();
    const { tradeIds } = await ingest(filing, [LONG], elsewhere);
    const corrected = { ...LONG, costBasis: 12000 };
    await expect(ingest(filing, [corrected])).rejects.toThrow(tradeIds[0]);
    await ingest(filing, [{ ...corrected, correctsTradeId: tradeIds[0] }, OTHER], elsewhere);
    expect((await gains(filing)).long).toBe(19000);
    await ingest(filing, [LONG], { additionalLots: true });
    expect((await gains(filing)).long).toBe(39000);
    /* Both accounts have it now, so each statement can come again. */
    expect(await ingest(filing, [LONG])).toMatchObject({ note: ALREADY });
    expect((await gains(filing)).long).toBe(39000);
  });
});

describe("a return saved by an earlier version", () => {
  it("keeps the sale of an account with a dot in its slug, and does not add it again", async () => {
    const filing = await alexFiling();
    const sale = { ...LONG, quantity: 10.5 };
    const tradeId = await saveSale(filing, "j.p.example", sale, "partII.boxD");
    expect((await gains(filing)).long).toBe(20000);
    const again = await ingest(filing, [sale], { accountSlug: "j-p-example" });
    expect(again).toMatchObject({ note: ALREADY, tradeIds: [tradeId] });
    expect((await gains(filing)).long).toBe(20000);
  });

  /* That version read no key with a dot in the account, so only the second one was on the return. */
  it("counts a statement saved in two spellings once, and corrects it", async () => {
    const filing = await alexFiling();
    await saveSale(filing, "j.p.example", LONG, "partII.boxD");
    const tradeId = await saveSale(filing, "j-p-example", LONG, "partII.boxD");
    expect((await gains(filing)).long).toBe(20000);
    const call = { accountSlug: "j.p.example" };
    expect(await ingest(filing, [LONG], call)).toMatchObject({ note: ALREADY });
    await ingest(filing, [{ ...SHORT, correctsTradeId: tradeId }], call);
    expect(await gains(filing)).toEqual({ short: 5000, long: 0 });
  });

  it("can be put right when two brokers' sales share an id, and so one box", async () => {
    const filing = await alexFiling();
    const tradeId = await saveSale(filing, "example-broker", LONG, "partII.boxD");
    await saveSale(filing, "second-brokerage", SHORT, "partI.boxA");
    expect(await gains(filing)).toEqual({ short: 25000, long: 0 });
    const secondBroker = { payer: { name: "Second Brokerage", tin: "00-0000003" } };
    await expect(ingest(filing, [LONG])).rejects.toThrow(/box partI.boxA recorded, partII.boxD/);
    const corrected = { ...LONG, correctsTradeId: tradeId };
    for (let call = 0; call < 2; call++) {
      expect(await ingest(filing, [corrected])).toMatchObject({ tradeIds: [tradeId] });
      expect(await gains(filing)).toEqual({ short: 5000, long: 20000 });
    }
    expect(await ingest(filing, [LONG])).toMatchObject({ note: ALREADY });
    expect(await ingest(filing, [SHORT], secondBroker)).toMatchObject({ note: ALREADY });
    await ingest(filing, [{ ...SHORT, costBasis: 26000, correctsTradeId: tradeId }], secondBroker);
    expect(await gains(filing)).toEqual({ short: 4000, long: 20000 });
  });
});
