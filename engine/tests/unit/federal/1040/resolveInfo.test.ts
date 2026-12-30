import { describe, expect, it } from "vitest";
import {
  SPOUSE_KEYS,
  makeGamblingWinningsFactKey,
  makeMiscIncomeFactKey,
  makeNonemployeeCompensationFactKey,
  makePaymentTransactionsFactKey,
  makeTradeFactKey,
  makeW2FactKey,
  type GamblingWinningsFactValue,
  type RetirementDistributionFactValue,
  type TradeFactValue,
} from "../../../../src/facts/index.js";
import { resolve1040Info } from "../../../../src/federal/1040/resolveInfo.js";
import { traditionalTaxable } from "../../../../src/federal/1040/retirementSlots.js";
import { rowTaxable } from "../../../../src/federal/1040/rowTaxable.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const distribution = (
  change: Partial<RetirementDistributionFactValue>,
): RetirementDistributionFactValue => ({
  payerName: "Test Payer",
  box1: 35800,
  box7: "7",
  box7IraSepSimple: false,
  ...change,
});

describe("who files Form 1040 (1040-5)", () => {
  const FEDERAL = "decisions.scope.must_file_federal";
  const w2 = { category: "wages", key: makeW2FactKey("helix"), value: { box1: 9000 } };
  const mustFile = (
    facts: (typeof w2)[],
    decisions: { decisionKey: string; decision: unknown }[] = [],
  ) => resolve1040Info(makeResolverInputs({ facts, decisions })).mustFile?.["form-1040"]?.value;

  it("a W-2 puts the form on the return, below the filing limit too", () => {
    expect(mustFile([w2])).toBe(true);
  });

  it("a recorded decision wins over the W-2", () => {
    expect(mustFile([w2], [{ decisionKey: FEDERAL, decision: false }])).toBe(false);
  });

  it("with no W-2 and no decision the form waits: it is not off the return", () => {
    expect(mustFile([])).toBeUndefined();
  });
});

describe("rowTaxable", () => {
  it.each([
    ["box 2a given", distribution({ box2a: 12000 }), 12000],
    ["no box 2a: box 1", distribution({}), 35800],
    [
      "box 2b taxable amount not determined",
      distribution({ box2b: { taxableAmountNotDetermined: true } }),
      undefined,
    ],
    ["Roth code Q: not taxable", distribution({ box7: "Q", box2a: 35800 }), 0],
    ["Roth code J: Form 8606 not modeled", distribution({ box7: "J", box2a: 35800 }), undefined],
    ["Roth code T: Form 8606 not modeled", distribution({ box7: "T" }), undefined],
    [
      "code Y: box 2a, the QCD comes off line 4b later",
      distribution({ box7: "7Y", box2a: 10000 }),
      10000,
    ],
  ] as Array<[string, RetirementDistributionFactValue, number | undefined]>)(
    "%s",
    (_, row, expected) => {
      expect(rowTaxable(row)).toBe(expected);
    },
  );
});

describe("traditionalTaxable", () => {
  const ira = (change: Partial<RetirementDistributionFactValue>) =>
    distribution({ box7IraSepSimple: true, ...change });
  const direct = ira({ box1: 20000, box2a: 0, box7: "G" });
  const normal = ira({ box1: 10000, box2a: 10000, box7: "7" });

  it("does not take a direct rollover off twice", () => {
    expect(traditionalTaxable([direct, normal], 20000)).toBe(10000);
  });
  it("takes an indirect rollover off the other rows", () => {
    expect(traditionalTaxable([direct, normal], 24000)).toBe(6000);
  });
  it("does not go below zero", () => {
    expect(traditionalTaxable([normal], 15000)).toBe(0);
  });
  it("takes box 1 when a row's taxable amount is not determined (1040-F30)", () => {
    // "If the distribution from your IRA is fully taxable, enter the total distribution on line 4b."
    const unknown = ira({ box2b: { taxableAmountNotDetermined: true } });
    expect(traditionalTaxable([direct, unknown], 20000)).toBe(35800);
  });
  it("takes nothing for a 2025 recharacterization, code N (1040-F32)", () => {
    expect(traditionalTaxable([ira({ box1: 6000, box2a: 0, box7: "N" })], 0)).toBe(0);
  });
});

describe("line 25c W-2G slot", () => {
  const w2g = (winId: string, change: Partial<GamblingWinningsFactValue>) => ({
    key: makeGamblingWinningsFactKey("casino", winId),
    category: "other",
    value: { payerName: "Casino", box1: 5000, ...change },
  });
  const slot = (facts: ReturnType<typeof w2g>[]) =>
    resolve1040Info(makeResolverInputs({ facts, decisions: [] })).w2gFederalWithholding;

  it("sums box 4 and keeps cents", () => {
    expect(slot([w2g("a", { box4: 1200.4 }), w2g("b", { box4: 300.3 })])).toBeCloseTo(1500.7);
  });

  it("is blank when no W-2G has box 4", () => {
    expect(slot([w2g("a", {})])).toBeUndefined();
    expect(slot([])).toBeUndefined();
  });
});

describe("line 25b 1099-K slot", () => {
  const form1099K = (box4?: number) => ({
    key: makePaymentTransactionsFactKey("tin-00-0000006", "a"),
    category: "self_employment",
    value: { filerName: "Platform", box1a: 20000, box4 },
  });
  const slot = (facts: ReturnType<typeof form1099K>[]) =>
    resolve1040Info(makeResolverInputs({ facts, decisions: [] })).form1099FederalWithholding;

  it("adds 1099-K box 4", () => {
    expect(slot([form1099K(4800.25)])).toBeCloseTo(4800.25);
  });

  it("is blank when the 1099-K has no box 4", () => {
    expect(slot([form1099K()])).toBeUndefined();
  });
});

describe("line 25b 1099-MISC slot", () => {
  const form1099Misc = (slug: string, box4?: number, businessId?: string) => ({
    key: makeMiscIncomeFactKey(slug),
    category: "other",
    value: { payerName: "Payer", box3: 500, box4, businessId },
  });
  const slot = (facts: ReturnType<typeof form1099Misc>[]) =>
    resolve1040Info(makeResolverInputs({ facts, decisions: [] })).form1099FederalWithholding;

  it("adds box 4 with or without a business", () => {
    expect(slot([form1099Misc("a", 3), form1099Misc("b", 4.5, "business-1")])).toBeCloseTo(7.5);
  });

  it("is blank when no 1099-MISC has box 4", () => {
    expect(slot([form1099Misc("a")])).toBeUndefined();
  });
});

describe("line 25b 1099-NEC slot", () => {
  const form1099Nec = (box4?: number) => ({
    key: makeNonemployeeCompensationFactKey("tin-12-3456789", "a"),
    category: "self_employment",
    value: { payerName: "Client", box1: 3882, box4 },
  });
  const slot = (facts: ReturnType<typeof form1099Nec>[]) =>
    resolve1040Info(makeResolverInputs({ facts, decisions: [] })).form1099FederalWithholding;

  it("adds 1099-NEC box 4", () => {
    expect(slot([form1099Nec(388.2)])).toBeCloseTo(388.2);
  });

  it("is blank when the 1099-NEC has no box 4", () => {
    expect(slot([form1099Nec()])).toBeUndefined();
  });
});

describe("line 25b 1099-B slot", () => {
  const sale = (tradeId: string, federalIncomeTaxWithheld?: number) => ({
    key: makeTradeFactKey("test-broker", tradeId),
    category: "investment_income",
    value: {
      tradeId,
      description: "TEST CORP",
      dateSold: "06/02/25",
      proceeds: 5000,
      costBasis: 6000,
      federalIncomeTaxWithheld,
    } satisfies TradeFactValue,
  });
  const slot = (facts: ReturnType<typeof sale>[]) =>
    resolve1040Info(makeResolverInputs({ facts, decisions: [] })).form1099FederalWithholding;

  it("adds box 4 of each sale", () => {
    expect(slot([sale("a", 200), sale("b", 12.5)])).toBeCloseTo(212.5);
  });

  it("is blank when no sale has box 4", () => {
    expect(slot([sale("a")])).toBeUndefined();
  });
});

describe("the lived-apart answers a separate return asks", () => {
  const fact = (key: string, value: boolean) => ({ key, category: "filing_status", value });
  const pending = (status: string, facts: ReturnType<typeof fact>[]) =>
    resolve1040Info(
      makeResolverInputs({
        facts,
        decisions: [{ decisionKey: "decisions.scope.filing_status", decision: status }],
      }),
    ).missingInputs?.["form-1040"] ?? [];
  const SIX = SPOUSE_KEYS.livedApartLastSixMonths;
  const SEPARATED = SPOUSE_KEYS.legallySeparatedApartAtYearEnd;

  it.each([
    ["MFS with no answer: the six-months answer", "married_filing_separately", [], [SIX]],
    [
      "MFS, apart all year: covers the six months",
      "married_filing_separately",
      [fact(SPOUSE_KEYS.livedApartAllYear, true)],
      [],
    ],
    [
      "MFS, apart the last 6 months: nothing more",
      "married_filing_separately",
      [fact(SIX, true)],
      [],
    ],
    [
      "MFS, not apart the last 6 months: the legal-separation answer",
      "married_filing_separately",
      [fact(SIX, false)],
      [SEPARATED],
    ],
    [
      "MFS, both answered",
      "married_filing_separately",
      [fact(SIX, false), fact(SEPARATED, true)],
      [],
    ],
    ["head of household: neither (most are unmarried)", "head_of_household", [], []],
    ["single: neither", "single", [], []],
  ] as Array<[string, string, ReturnType<typeof fact>[], string[]]>)(
    "%s",
    (_, status, facts, expected) => {
      const asked = pending(status, facts).filter((key) => key === SIX || key === SEPARATED);
      expect(asked).toEqual(expected);
    },
  );
});
