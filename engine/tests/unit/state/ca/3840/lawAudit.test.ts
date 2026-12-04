/*
 * FTB 3840 law audit findings (docs/law-audit/fixes/3840.md) on whole returns.
 * The synthetic ingtar scenario (Placer County land traded in 2025 for Reno
 * land, with a sister as the related party) is the base, changed one answer at
 * a time. FTB 3840 Side 1 copies Form 8824, so the federal rules of the
 * exchange hold for it too.
 */

import { describe, expect, it } from "vitest";
import {
  isCaLikeKindExchangeFactKey,
  isLikeKindExchangeFactKey,
  makeCaLikeKindExchangeFactKey,
  makeLikeKindExchangeFactKey,
  type CaLikeKindExchangeFactValue,
  type LikeKindExchangeFactValue,
} from "../../../../../src/facts/index.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import {
  INGTAR_CA_EXCHANGE,
  INGTAR_EXCHANGE,
} from "../../../../scenarios/synthetic/ingtar/facts.js";
import { ingtarScenario as base } from "../../../../scenarios/synthetic/ingtar/index.js";

const FEDERAL_KEY = makeLikeKindExchangeFactKey("placer-land");
const CALIFORNIA_KEY = makeCaLikeKindExchangeFactKey("placer-land");

const withoutExchanges = base.facts.filter(
  (fact) => !isLikeKindExchangeFactKey(fact.key) && !isCaLikeKindExchangeFactKey(fact.key),
);

function evaluate(federal: LikeKindExchangeFactValue, california = INGTAR_CA_EXCHANGE) {
  const template = base.facts.find((fact) => fact.key === FEDERAL_KEY)!;
  const facts = [
    ...withoutExchanges,
    { ...template, id: "f-federal", key: FEDERAL_KEY, value: federal },
    { ...template, id: "f-california", key: CALIFORNIA_KEY, value: california },
  ];
  const result = evaluateScenario({
    filing: { id: "form-3840-law-audit", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-3840");
  const field = (id: string) =>
    form?.fields.find((each) => each.fieldId === `form-3840.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    field,
    value,
    pending: pendingInputs(result).pendingFacts,
  };
}

/* The ingtar exchange moved to another year, with no related party. */
const exchangeOf = (transferred: string, identified: string, received: string) => ({
  ...INGTAR_EXCHANGE,
  givenUp: { ...INGTAR_EXCHANGE.givenUp, dateTransferred: transferred },
  received: { ...INGTAR_EXCHANGE.received, dateIdentified: identified, dateReceived: received },
  relatedParty: undefined,
});

describe("3840-F1: exchanges before 2014 (ca-rtc-2025::sec::s18032::d)", () => {
  it("files nothing for a 2013 exchange of California land for Nevada land", () => {
    expect(evaluate(exchangeOf("2013-04-11", "2013-05-02", "2013-07-21")).files).toBe(false);
  });

  it("files an Annual form for a 2014 exchange", () => {
    const run = evaluate(exchangeOf("2014-04-11", "2014-05-02", "2014-07-21"));
    expect(run.files).toBe(true);
    expect(run.value("0.header.b_filing_type")).toBe("annual");
  });
});

describe("3840-F4: the section 1250 property received (irs-8824-inst-2025::sec::line-21::b01)", () => {
  /*
   * The audit's example: a depreciated California building given up, $35,000
   * of section 1250 ordinary income if sold, no boot, for an out-of-state
   * building worth $250,000. Form 8824 waits for the FMV of the section 1250
   * property received; FTB 3840 read it as $0 and put $35,000 on line 16.
   */
  const building: LikeKindExchangeFactValue = {
    givenUp: {
      description: "Office building, Sacramento, CA",
      dateAcquired: "2010-03-01",
      dateTransferred: "2025-04-11",
      use: "business_or_rental",
      adjustedBasis: 150000,
      recapture: { section1250OrdinaryIfSold: 35000, section1250Depreciation: 60000 },
    },
    received: {
      description: "Office building, Reno, NV",
      dateIdentified: "2025-05-02",
      dateReceived: "2025-07-21",
      fairMarketValue: 250000,
    },
  };
  const california: CaLikeKindExchangeFactValue = {
    ...INGTAR_CA_EXCHANGE,
    givenUp: { ...INGTAR_CA_EXCHANGE.givenUp, californiaAdjustedBasis: undefined },
  };

  it("asks for it, and lines 16 to 20 wait instead of taking $35,000", () => {
    const run = evaluate(building, california);
    expect(run.pending).toContain(FEDERAL_KEY);
    expect(run.value("0.line.16_ordinary_income_recapture")).toBeUndefined();
    expect(run.value("0.line.19_deferred_gain_loss")).toBeUndefined();
  });

  it("with the whole $250,000 stated as section 1250 property: line 16 is $0 and line 19 is $100,000", () => {
    const stated = { ...building, received: { ...building.received, section1250Value: 250000 } };
    const run = evaluate(stated, california);
    expect(run.pending).not.toContain(FEDERAL_KEY);
    expect(run.value("0.line.16_ordinary_income_recapture") ?? 0).toBe(0);
    expect(run.value("0.line.19_deferred_gain_loss")).toBe(100000);
  });
});

describe("FTB 3840 and the federal deadline of a deferred exchange (irs-8824-inst-2025::sec::line-6::b01)", () => {
  /*
   * Transferred 2025-12-01, received 2026-05-01: after the return's April 15
   * due date. Form 8824 asks whether the return was extended; FTB 3840 copies
   * its lines, so it waits too, and with no extension the exchange fails.
   */
  const late = exchangeOf("2025-12-01", "2025-12-20", "2026-05-01");

  it("asks whether the 2025 return was extended, and Side 1 waits", () => {
    const run = evaluate(late);
    expect(run.pending).toContain(FEDERAL_KEY);
    expect(run.value("0.line.19_deferred_gain_loss")).toBeUndefined();
  });

  it("with no extension, the exchange lines are the federal gap", () => {
    const run = evaluate({ ...late, returnExtended: false });
    expect(run.field("0.line.19_deferred_gain_loss")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });

  it("with an extension, the 180 days decide and the lines print", () => {
    const run = evaluate({ ...late, returnExtended: true });
    expect(run.value("0.line.19_deferred_gain_loss")).toBeTypeOf("number");
  });
});
