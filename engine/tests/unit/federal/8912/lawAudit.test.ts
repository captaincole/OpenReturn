/*
 * Form 8912 law audit Class 1 findings: 8912-F1, F2, F3, F4, F5, F10, F15, F16.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_TAX_CREDIT_KEYS,
  makeBondTaxCreditStatementFactKey,
  makeTaxCreditBondFactKey,
  type BondTaxCreditStatementValue,
  type TaxCreditBondFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { claimsCredit, passThroughCrebs } from "../../../../src/federal/8912/bonds.js";
import {
  line12Of,
  line6kFrom8912,
  partIIOf,
  type Form8912CreditInfo,
} from "../../../../src/federal/8912/credit.js";
import { CALENDAR_2025, allowanceShares, line12 } from "../../../../src/federal/8912/lines.js";
import { evaluateScenario } from "../../../../src/index.js";
import { varilinScenario as varilin } from "../../../scenarios/synthetic/varilin/index.js";
import { SCHOOL_BOND } from "../../../scenarios/synthetic/yukiri/facts.js";
import { yukiriScenario as yukiri } from "../../../scenarios/synthetic/yukiri/index.js";

type Base = typeof varilin;

const SCHOOL = makeTaxCreditBondFactKey("cascade-valley-qscb");

function factsWith(
  base: Base,
  changes: Record<string, unknown>,
  extra: TaxFactRow[] = [],
): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

const bondRow = (base: Base, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "investment_income",
  key,
  value,
});

function evaluate(
  base: Base,
  facts: TaxFactRow[] = base.facts,
  decisions: AIDecisionRow[] = base.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-8912-law-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-8912", id);
  const missing = result.forms.get("form-8912")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* Minimal Form8912CreditInfo with a $2,000 Part IV credit and no pass-through CREBs. */
function creditInfo(extra: Record<string, unknown> = {}): Form8912CreditInfo {
  return {
    filingStatus: "single",
    mustFile: { "form-8912": { value: true } },
    missingInputs: {},
    form8912: {
      partIII: [],
      partIV: [
        {
          factKey: "tax_credit_bond.test",
          issuer: "Test Issuer",
          issuerEin: "00-0000001",
          lines: { rows: [{ f: 2000 }], line19: 2000, line20: 2000 },
        },
      ],
      passThroughCrebs: [],
    },
    ...extra,
  } as unknown as Form8912CreditInfo;
}

describe("8912-F1: Part II computes with Forms 5695, 8859, and 8834 and propagates only real gaps", () => {
  it("computes Part II and Schedule 3 line 6k when Form 5695 Part II only (line 5b) files", () => {
    const form = { "form-1040.line.16": 20_000, "schedule-3.0.line.5b": 1_200 };
    const info = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-5695": { value: true } },
    });
    const part2 = partIIOf(form, info);
    expect(part2).toMatchObject({ line10b: 1_200, line11: 18_800 });
    expect(line12Of(form, info)).toBe(2_000);
    expect(line6kFrom8912(form, info)).toEqual({ value: 2_000 });
  });

  it("computes Part II when Form 8859 (line 6h) or Form 8834 (line 6i) files without a gap", () => {
    const form8859 = {
      "form-1040.line.16": 20_000,
      "form-1040.line.18": 20_000,
      "schedule-3.0.line.6h": 500,
    };
    const info8859 = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-8859": { value: true } },
    });
    expect(partIIOf(form8859, info8859)).toMatchObject({ line10b: 500, line11: 19_500 });

    const form8834 = { "form-1040.line.16": 20_000, "schedule-3.0.line.6i": 400 };
    const info8834 = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-8834": { value: true } },
    });
    expect(partIIOf(form8834, info8834)).toMatchObject({ line10b: 400, line11: 19_600 });
  });

  it("propagates a real gap from Form 5695 Part I, Form 8859, or Form 8834", () => {
    // Schedule 8812 Worksheet B gap (Medicaid waiver choice) hits line5aFrom5695 and homebuyerCreditGap only.
    const worksheetBGapForm = {
      "form-1040.line.16": 20_000,
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
      "schedule-8812.0.line.12_credit_after_phaseout": 2_000,
      "schedule-1.0.line.8s": 500,
    };
    const info5695Gap = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-5695": { value: true } },
    });
    expect(
      partIIOf({ ...worksheetBGapForm, "form-5695.0.line.13": 1_000 }, info5695Gap),
    ).toMatchObject({ unsupported: true });

    const info8859Gap = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-8859": { value: true } },
    });
    expect(partIIOf(worksheetBGapForm, info8859Gap)).toMatchObject({ unsupported: true });

    const info8834Gap = creditInfo({
      mustFile: {
        "form-8912": { value: true },
        "form-8834": { value: true },
        "form-8582-cr": { value: false },
      },
      electricVehiclePassiveCarryovers: [{ amount: 500 }],
    });
    expect(partIIOf({ "form-1040.line.16": 20_000 }, info8834Gap)).toMatchObject({
      unsupported: true,
    });
  });
});

describe("8912-F2: pass-through CREB rounding and zero floor on line 12", () => {
  const makeCrebStatement = (
    filerName: string,
    filerTin: string,
    box1Total: number,
    attributableTaxableIncome: number,
  ): BondTaxCreditStatementValue => ({
    filerName,
    filerTin,
    filerIsBondIssuer: false,
    box1Total,
    box3BondType: "101",
    fromPassThroughEntity: true,
    attributableTaxableIncome,
  });

  it("two $100.60 pass-through CREB statements with $0 attributable income give line 12 = 0, not -1", () => {
    const facts = factsWith(yukiri as Base, { [SCHOOL]: undefined }, [
      bondRow(
        yukiri as Base,
        makeBondTaxCreditStatementFactKey("creb-a"),
        makeCrebStatement("CREB Partnership A", "00-0089131", 100.6, 0),
      ),
      bondRow(
        yukiri as Base,
        makeBondTaxCreditStatementFactKey("creb-b"),
        makeCrebStatement("CREB Partnership B", "00-0089132", 100.6, 0),
      ),
    ]);
    const { line, value } = evaluate(yukiri as Base, facts);
    expect(line("0.line.1_bond_credits_part_iii")).toBe(201);
    expect(line("0.line.4_total_credit")).toBe(201);
    expect(line("0.line.12_credit_allowed_current_year")).toBe(0);
    expect(value("schedule-3", "0.line.6k")).toBeUndefined();
  });

  it("two $100.40 pass-through CREB statements with $0 attributable income give line 12 = 0, not 1", () => {
    const facts = factsWith(yukiri as Base, { [SCHOOL]: undefined }, [
      bondRow(
        yukiri as Base,
        makeBondTaxCreditStatementFactKey("creb-a"),
        makeCrebStatement("CREB Partnership A", "00-0089131", 100.4, 0),
      ),
      bondRow(
        yukiri as Base,
        makeBondTaxCreditStatementFactKey("creb-b"),
        makeCrebStatement("CREB Partnership B", "00-0089132", 100.4, 0),
      ),
    ]);
    const { line, value } = evaluate(yukiri as Base, facts);
    expect(line("0.line.1_bond_credits_part_iii")).toBe(201);
    expect(line("0.line.12_credit_allowed_current_year")).toBe(0);
    expect(value("schedule-3", "0.line.6k")).toBeUndefined();
  });

  it("groups unrounded pass-through CREB statement amounts per entity before rounding", () => {
    const statements = [
      {
        key: "account.a.bond_tax_credit",
        value: makeCrebStatement("Same Partnership", "00-0089133", 100.4, 50_000),
      },
      {
        key: "account.b.bond_tax_credit",
        value: makeCrebStatement("Same Partnership", "00-0089133", 100.4, 50_000),
      },
    ];
    expect(passThroughCrebs(statements, [], [])).toEqual([
      { credit: 201, attributableTaxableIncome: 50_000 },
    ]);
  });

  it("line12 floors at 0 even if attributed credits exceed line 4", () => {
    expect(line12(201, 5_000, [{ credit: 202, attributableTaxableIncome: 0 }], 50_000)).toBe(0);
  });
});

describe("8912-F3: Part II waits when prior credits wait instead of treating them as $0", () => {
  const form = { "form-1040.line.16": 20_000 };

  it("waits when info.foreignTax.taxesWaiting is true", () => {
    const info = creditInfo({
      foreignTax: { sources: [], election: false, categories: [], taxesWaiting: true },
    });
    expect(partIIOf(form, info)).toBeUndefined();
    expect(line12Of(form, info)).toBeUndefined();
  });

  it("end-to-end on varilin: omitting the foreign-tax answer waits on line 11 and line 12", () => {
    const facts = factsWith(varilin, {
      [FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable]: undefined,
    });
    const { line, value } = evaluate(varilin, facts);
    expect(line("0.line.11_net_income_tax")).toBeUndefined();
    expect(line("0.line.12_credit_allowed_current_year")).toBeUndefined();
    expect(value("schedule-3", "0.line.6k")).toBeUndefined();
  });

  it("waits when Form 3800 files and line6aFrom3800 returns undefined", () => {
    // Form 3800 requires form-6251 line 7 when form-6251 files; leaving line 7 blank makes form3800Of return undefined.
    const waiting3800Info = creditInfo({
      mustFile: {
        "form-8912": { value: true },
        "form-3800": { value: true },
        "form-6251": { value: true },
      },
    });
    // Form 6251 line 11 present so line8Of doesn't wait, while form-6251 line 7 is absent so Form 3800 waits.
    const formWaiting3800 = { ...form, "form-6251.0.line.11_amt": 0 };
    expect(partIIOf(formWaiting3800, waiting3800Info)).toBeUndefined();
  });

  it("waits when Form 8801 files and waits on line 21 or lines 24-26, but computes when line 21 <= 0", () => {
    const waitingLine21 = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-8801": { value: true } },
    });
    expect(partIIOf(form, waitingLine21)).toBeUndefined();

    const waitingLine24 = creditInfo({
      mustFile: {
        "form-8912": { value: true },
        "form-8801": { value: true },
        "form-6251": { value: true },
      },
      form8801PriorYear: { partII: { line21: 1_500 } },
    });
    // line 11 of 6251 is known (so line8Of doesn't wait), but line 7 of 6251 is blank so Form 8801 line 23 waits.
    expect(partIIOf({ ...form, "form-6251.0.line.11_amt": 0 }, waitingLine24)).toBeUndefined();

    const stoppedAt21 = creditInfo({
      mustFile: { "form-8912": { value: true }, "form-8801": { value: true } },
      form8801PriorYear: { partII: { line21: 0 } },
    });
    expect(partIIOf(form, stoppedAt21)).toMatchObject({ line11: 20_000 });
  });

  it("waits when a line 10b credit source form files with missingInputs and a blank line", () => {
    const info = creditInfo({
      mustFile: { "form-8912": { value: true }, "schedule-8812": { value: true } },
      missingInputs: { "schedule-8812": ["dependent.child"] },
    });
    expect(partIIOf(form, info)).toBeUndefined();
    expect(partIIOf({ ...form, "form-1040.line.19": 2_000 }, info)).toMatchObject({
      line10b: 2_000,
      line11: 18_000,
    });
  });
});

describe("8912-F4: per-bond-type statutory issuance windows in claimsCredit", () => {
  const heldBond = (
    bondType: TaxCreditBondFactValue["bondType"],
    issueDate: string,
  ): TaxCreditBondFactValue => ({
    ...SCHOOL_BOND,
    bondType,
    issueDate,
  });

  it("enforces CREB (2006-01-01..2009-12-31) and BAB (2009-02-18..2010-12-31) windows", () => {
    expect(claimsCredit(heldBond("creb", "2005-12-31"))).toBe(false);
    expect(claimsCredit(heldBond("creb", "2006-01-01"))).toBe(true);
    expect(claimsCredit(heldBond("creb", "2009-12-31"))).toBe(true);
    expect(claimsCredit(heldBond("creb", "2010-01-01"))).toBe(false);
    expect(claimsCredit(heldBond("creb", "2012-06-01"))).toBe(false);

    expect(claimsCredit(heldBond("bab", "2009-02-17"))).toBe(false);
    expect(claimsCredit(heldBond("bab", "2009-02-18"))).toBe(true);
    expect(claimsCredit(heldBond("bab", "2010-12-31"))).toBe(true);
    expect(claimsCredit(heldBond("bab", "2011-01-01"))).toBe(false);
  });

  it("enforces NCREB/QECB (2008-10-04..2017-12-31), QSCB (2009-02-18..2017-12-31), and QZAB windows", () => {
    expect(claimsCredit(heldBond("ncreb", "2008-10-03"))).toBe(false);
    expect(claimsCredit(heldBond("ncreb", "2008-10-04"))).toBe(true);
    expect(claimsCredit(heldBond("ncreb", "2017-12-31"))).toBe(true);
    expect(claimsCredit(heldBond("ncreb", "2018-01-01"))).toBe(false);

    expect(claimsCredit(heldBond("qecb", "2008-10-03"))).toBe(false);
    expect(claimsCredit(heldBond("qecb", "2008-10-04"))).toBe(true);
    expect(claimsCredit(heldBond("qecb", "2017-12-31"))).toBe(true);
    expect(claimsCredit(heldBond("qecb", "2018-01-01"))).toBe(false);

    expect(claimsCredit(heldBond("qscb", "2009-02-17"))).toBe(false);
    expect(claimsCredit(heldBond("qscb", "2009-02-18"))).toBe(true);
    expect(claimsCredit(heldBond("qscb", "2017-12-31"))).toBe(true);
    expect(claimsCredit(heldBond("qscb", "2018-01-01"))).toBe(false);

    expect(claimsCredit(heldBond("qzab", "2008-10-04"))).toBe(true);
    expect(claimsCredit(heldBond("qzab", "2017-12-31"))).toBe(true);
    expect(claimsCredit(heldBond("qzab", "2018-01-01"))).toBe(false);

    const earlyPassThrough: TaxCreditBondFactValue = {
      source: "pass_through",
      bondType: "qzab_before_october_4_2008",
      issuerNameCityState: "Eligible Bank S Corp",
      issuerEin: "00-0089140",
      issueDate: "2008-10-04",
      passThroughCredit: 500,
    };
    expect(claimsCredit(earlyPassThrough)).toBe(false);
    expect(claimsCredit({ ...earlyPassThrough, issueDate: "2008-10-03" })).toBe(true);
  });

  it("end-to-end: a 2012 bond entered as CREB does not file Form 8912", () => {
    const badCreb: TaxCreditBondFactValue = {
      ...SCHOOL_BOND,
      bondType: "creb",
      issueDate: "2012-06-01",
    };
    expect(
      evaluate(yukiri as Base, factsWith(yukiri as Base, { [SCHOOL]: badCreb })).files("form-8912"),
    ).toBe(false);
  });
});

describe("8912-F5: pass-through pre-October 4, 2008 QZAB requires eligible-taxpayer S corporation", () => {
  const baseEarlyPassThrough: TaxCreditBondFactValue = {
    source: "pass_through",
    bondType: "qzab_before_october_4_2008",
    issuerNameCityState: "Granite Ridge Entity",
    issuerEin: "00-0089129",
    passThroughCredit: 410,
  };

  it("rejects pass-through early QZAB when fromEligibleSCorp is false", () => {
    const ineligible = { ...baseEarlyPassThrough, fromEligibleSCorp: false };
    expect(claimsCredit(ineligible)).toBe(false);
    const { files } = evaluate(yukiri as Base, factsWith(yukiri as Base, { [SCHOOL]: ineligible }));
    expect(files("form-8912")).toBe(false);
  });

  it("waits when fromEligibleSCorp is omitted on a pass-through early QZAB", () => {
    const { line, missing } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: baseEarlyPassThrough }),
    );
    expect(missing).toContain(SCHOOL);
    expect(line("0.line.2_bond_credits_part_iv")).toBeUndefined();
    expect(line("0.line.12_credit_allowed_current_year")).toBeUndefined();
  });

  it("allows pass-through early QZAB when fromEligibleSCorp is true", () => {
    const eligible = { ...baseEarlyPassThrough, fromEligibleSCorp: true };
    const { line, missing } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: eligible }),
    );
    expect(missing).not.toContain(SCHOOL);
    expect(line("0.line.2_bond_credits_part_iv")).toBe(410);
  });

  it("also enforces fromEligibleSCorp for pass-through bondType qzab with issueDate before 2008-10-04", () => {
    const datedEarly = {
      ...baseEarlyPassThrough,
      bondType: "qzab" as const,
      issueDate: "2007-05-01",
    };
    expect(claimsCredit({ ...datedEarly, fromEligibleSCorp: false })).toBe(false);
    const { line, missing } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: datedEarly }),
    );
    expect(missing).toContain(SCHOOL);
    expect(line("0.line.2_bond_credits_part_iv")).toBeUndefined();
  });
});

describe("8912-F10: bond maturing or redeemed Dec. 16-31, 2024 gets no 2025 credit", () => {
  it("allowanceShares returns no 2025 share when ended in Dec. 16-31, 2024", () => {
    expect(allowanceShares(CALENDAR_2025, { ended: "2024-12-16" })).toEqual([]);
    expect(allowanceShares(CALENDAR_2025, { ended: "2024-12-31" })).toEqual([]);
    // January 1, 2025 is in tax year 2025: 17/90 = 0.189 x 25% = 5%.
    expect(allowanceShares(CALENDAR_2025, { ended: "2025-01-01" })).toEqual([
      { date: "2025-03-15", percent: 5 },
    ]);
  });

  it("excludes pre-2025 maturities and redemptions from claimsCredit and Form 8912", () => {
    const matured2024: TaxCreditBondFactValue = {
      ...SCHOOL_BOND,
      maturityDate: "2024-12-31",
    };
    expect(claimsCredit(matured2024)).toBe(false);
    const maturedRun = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: matured2024 }),
    );
    expect(maturedRun.files("form-8912")).toBe(false);
    expect(maturedRun.value("form-1040", "line.2b")).toBeUndefined();

    const redeemed2024: TaxCreditBondFactValue = {
      ...SCHOOL_BOND,
      disposal: "redeemed",
      disposedDate: "2024-12-20",
    };
    expect(claimsCredit(redeemed2024)).toBe(false);
  });
});

describe("8912-F15: directly held bond sold between dates without Form 1099-INT triggers an interest gap", () => {
  it("flags a non-BAB sold between quarterly credit allowance dates (May 1, 2025)", () => {
    const sold = { ...SCHOOL_BOND, disposal: "sold" as const, disposedDate: "2025-05-01" };
    const { files, field, value } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: sold }),
    );
    expect(files("schedule-b")).toBe(true);
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(true);
    expect(value("form-1040", "line.2b")).toBeUndefined();
  });

  it("flags a non-BAB sold before March 15 (even though line 20 is $0)", () => {
    const soldEarly = { ...SCHOOL_BOND, disposal: "sold" as const, disposedDate: "2025-02-01" };
    const { files, field, line } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: soldEarly }),
    );
    expect(line("2.line.20_bond_credit_not_on_1097btc")).toBe(0);
    expect(files("schedule-b")).toBe(true);
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(true);
  });

  it("flags a non-BAB sold on a credit allowance date (buyer receives that date's credit)", () => {
    const soldOnDate = { ...SCHOOL_BOND, disposal: "sold" as const, disposedDate: "2025-03-15" };
    const { files, field } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: soldOnDate }),
    );
    expect(files("schedule-b")).toBe(true);
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(true);
  });

  it("does not flag a non-BAB sold the day immediately after a quarterly credit allowance date", () => {
    const soldDayAfter = { ...SCHOOL_BOND, disposal: "sold" as const, disposedDate: "2025-03-16" };
    const { files, value } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: soldDayAfter }),
    );
    expect(files("schedule-b")).toBe(false);
    // Held on March 15 only: 25% of 910 = 228.
    expect(value("form-1040", "line.2b")).toBe(228);
  });

  it("flags a BAB sold on any 2025 date (even March 16, 2025)", () => {
    const babSold: TaxCreditBondFactValue = {
      source: "held",
      bondType: "bab",
      issuerNameCityState: "Lakeview Unified Water District, Lakeview, TX",
      issuerEin: "00-0089124",
      issueDate: "2010-06-15",
      maturityDate: "2034-06-15",
      disposal: "sold",
      disposedDate: "2025-03-16",
      rows: [{ identifier: "99999BAB2, interest 01/01/2025", outstandingAmount: 10_000 }],
      creditOnForm1099Int: false,
    };
    const { files, field } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: babSold }),
    );
    expect(files("schedule-b")).toBe(true);
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(true);
  });
});

describe("8912-F16: Build America Bonds bought between interest payment dates", () => {
  const baseBab: TaxCreditBondFactValue = {
    source: "held",
    bondType: "bab",
    issuerNameCityState: "Lakeview Unified Water District, Lakeview, TX",
    issuerEin: "00-0089124",
    issueDate: "2010-06-15",
    maturityDate: "2034-06-15",
    rows: [{ identifier: "99999BAB2, interest 01/01/2025", outstandingAmount: 10_000 }],
    creditOnForm1099Int: false,
  };

  it("flags a BAB bought in 2024 on or before Dec. 15, 2024 (e.g., Oct. 1, 2024)", () => {
    const bab = { ...baseBab, acquiredDate: "2024-10-01" };
    const { files, field, value } = evaluate(
      yukiri as Base,
      factsWith(yukiri as Base, { [SCHOOL]: bab }),
    );
    expect(files("schedule-b")).toBe(true);
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(true);
    expect(value("form-1040", "line.2b")).toBeUndefined();
  });

  it("flags a BAB bought on a quarterly QTCB allowance date (June 15, 2025)", () => {
    const bab = { ...baseBab, acquiredDate: "2025-06-15" };
    const { files, field } = evaluate(yukiri as Base, factsWith(yukiri as Base, { [SCHOOL]: bab }));
    expect(files("schedule-b")).toBe(true);
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(true);
  });

  it("does not flag a BAB bought before 2024", () => {
    const bab = { ...baseBab, acquiredDate: "2023-12-31" };
    const { field, value } = evaluate(yukiri as Base, factsWith(yukiri as Base, { [SCHOOL]: bab }));
    expect(isGap(field("schedule-b", "0.line.1_amount_1"))).toBe(false);
    expect(value("form-1040", "line.2b")).toBe(3_500);
  });
});
