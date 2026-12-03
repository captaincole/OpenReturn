/*
 * Form 5695 Part II: the law-audit findings (docs/law-audit/fixes/5695.md).
 * Each test is a finding's dollar example on a whole return; the synthetic
 * barmellin scenario, with its energy facts removed, is the base.
 */

import { describe, expect, it } from "vitest";
import {
  HOME_ENERGY_KEYS,
  makeBusinessFactKey,
  makeEnergyInvoiceFactKey,
  type EnergyHomeAddress,
  type EnergyImprovementItem,
  type EnergyInvoiceFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Info } from "../../../../src/federal/5695/formRows.js";
import { spouseMainHomeAddress } from "../../../../src/federal/5695/mainHomes.js";
import { line18b, line27, line30 } from "../../../../src/federal/5695/partIICredits.js";
import { form5695Spec } from "../../../../src/federal/5695/spec.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { barmellinScenario as base } from "../../../scenarios/synthetic/barmellin/index.js";
import { morganScenario as morgan } from "../../../scenarios/synthetic/morgan/index.js";

const isHomeEnergy = (fact: TaxFactRow) => fact.category === "home_energy";
const otherFacts = base.facts.filter((fact) => !isHomeEnergy(fact));
const template = base.facts.find(isHomeEnergy)!;

const row = (key: string, value: unknown, category = "home_energy"): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  key,
  value,
  category,
});
const invoice = (
  slug: string,
  items: EnergyImprovementItem[],
  extra: Partial<EnergyInvoiceFactValue> = {},
) => row(makeEnergyInvoiceFactKey(slug), { vendorName: slug, items, ...extra });

type AnswerName = keyof typeof HOME_ENERGY_KEYS;
/* Every Part II answer that lets the credit through; an override of undefined leaves it unstated. */
const answers = (overrides: Partial<Record<AnswerName, boolean | undefined>> = {}) =>
  Object.entries({
    mainHomeInUs: true,
    originalUser: true,
    ownsMainHome: true,
    lastsFiveYears: true,
    newConstruction: false,
    placedInServiceByYou: true,
    auditQualifies: true,
    ...overrides,
  })
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => row(HOME_ENERGY_KEYS[name as AnswerName], value));

/* A consulting business with a simplified home office: 600 of 2,000 square feet. */
const homeOffice = row(
  makeBusinessFactKey("consulting"),
  {
    owner: "taxpayer",
    activity: "consultant",
    code: "541990",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: 40_000,
    homeOffice: { homeSquareFeet: 2_000, businessSquareFeet: 600, sameAreaAllYear: true },
  },
  "self_employment",
);

function evaluate(
  extra: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  facts: TaxFactRow[] = otherFacts,
) {
  const result = evaluateScenario({
    filing: { id: "form-5695-law-audit", taxYear: base.taxYear },
    facts: [...facts, ...extra],
    decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((field) => field.fieldId === `${formId}.${id}`);
    const res = found?.result as
      { ok: boolean; value?: unknown; unsupported?: boolean } | undefined;
    if (!res) return "absent";
    if (res.ok) return res.value;
    return res.unsupported ? "unsupported" : undefined;
  };
  return {
    info: result.filingInfo,
    missing: result.forms.get("form-5695")?.missingInputs ?? [],
    line: (id: string) => value("form-5695", id),
  };
}

const insulation = (cost: number, extra: Partial<EnergyImprovementItem> = {}) =>
  ({ kind: "insulation", cost, ...extra }) as EnergyImprovementItem;
const ac = (cost: number, extra: Partial<EnergyImprovementItem> = {}): EnergyImprovementItem => ({
  kind: "central_air_conditioner",
  cost,
  qmid: "C1A1",
  ...extra,
});
const audit = (cost: number): EnergyImprovementItem => ({ kind: "home_energy_audit", cost });

describe("5695-F1: an item used less than 80% for nonbusiness purposes", () => {
  it("counts only the nonbusiness share: 70% of $2,000 of insulation is $1,400, a $420 credit", () => {
    const result = evaluate([
      homeOffice,
      invoice("attic", [insulation(2_000, { nonbusinessUsePercent: 70 })]),
      ...answers(),
    ]);
    expect(["1.line.18a", "1.line.18b"].map(result.line)).toEqual([1_400, 420]);
  });

  it("counts the whole cost at 80% or more of nonbusiness use", () => {
    const result = evaluate([
      homeOffice,
      invoice("attic", [insulation(2_000, { nonbusinessUsePercent: 85 })]),
      ...answers(),
    ]);
    expect(["1.line.18a", "1.line.18b"].map(result.line)).toEqual([2_000, 600]);
  });

  it("with a home office, asks each item's share, and Part II waits for it", () => {
    const result = evaluate([homeOffice, invoice("attic", [insulation(2_000)]), ...answers()]);
    expect(result.missing).toContain(makeEnergyInvoiceFactKey("attic"));
    expect(["1.line.18a", "1.line.18b", "3.line.27"].map(result.line)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("with no home office, asks nothing and counts the whole cost", () => {
    const result = evaluate([invoice("attic", [insulation(2_000)]), ...answers()]);
    expect(result.missing).not.toContain(makeEnergyInvoiceFactKey("attic"));
    expect(result.line("1.line.18b")).toBe(600);
  });
});

describe("5695-F2: specified property needs a valid QMID", () => {
  it("a central air conditioner with no QMID: the lines wait for it", () => {
    const result = evaluate([invoice("hvac", [ac(2_000, { qmid: undefined })]), ...answers()]);
    expect(result.missing).toContain(makeEnergyInvoiceFactKey("hvac"));
    expect(["2.line.22a", "2.line.22d", "3.line.27", "3.line.30"].map(result.line)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("a QMID that is not four letters or digits is asked again", () => {
    const result = evaluate([invoice("hvac", [ac(2_000, { qmid: "C1-" })]), ...answers()]);
    expect(result.missing).toContain(makeEnergyInvoiceFactKey("hvac"));
    expect(result.line("2.line.22d")).toBeUndefined();
  });

  it("a valid QMID counts: $600", () => {
    const result = evaluate([invoice("hvac", [ac(2_000)]), ...answers()]);
    expect(result.missing).not.toContain(makeEnergyInvoiceFactKey("hvac"));
    expect(result.line("2.line.22d")).toBe(600);
  });
});

describe("5695-F3: Section A needs a main home the taxpayer owned", () => {
  it("a renter's insulation gets no credit", () => {
    const result = evaluate([
      invoice("attic", [insulation(2_000)]),
      ...answers({ ownsMainHome: false }),
    ]);
    expect(["1.line.18a", "1.line.18b", "3.line.27"].map(result.line)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("asks whether the taxpayer owned the main home, for Section A property only", () => {
    const sectionA = evaluate([
      invoice("attic", [insulation(2_000)]),
      ...answers({ ownsMainHome: undefined }),
    ]);
    expect(sectionA.missing).toContain(HOME_ENERGY_KEYS.ownsMainHome);
    const sectionB = evaluate([
      invoice("hvac", [ac(2_000)]),
      ...answers({ ownsMainHome: undefined }),
    ]);
    expect(sectionB.missing).not.toContain(HOME_ENERGY_KEYS.ownsMainHome);
    expect(sectionB.line("2.line.22d")).toBe(600);
  });
});

describe("5695-F4: line 21a is any home in the United States used as a residence", () => {
  const cabin: EnergyHomeAddress = {
    street: "12 Pine Rd",
    city: "Truckee",
    state: "CA",
    zip: "96161",
  };

  it("an air conditioner at a second home in the United States counts when the main home is abroad", () => {
    const result = evaluate([
      invoice("hvac", [ac(2_000)], { home: cabin }),
      ...answers({ mainHomeInUs: false }),
      row(HOME_ENERGY_KEYS.residenceInUs, true),
    ]);
    expect(result.line("2.line.21a_yes")).toBe(true);
    expect(result.line("2.line.22d")).toBe(600);
  });

  it("asks line 21a when an invoice names another home", () => {
    const result = evaluate([invoice("hvac", [ac(2_000)], { home: cabin }), ...answers()]);
    expect(result.missing).toContain(HOME_ENERGY_KEYS.residenceInUs);
  });

  it("does not ask line 21a when the property is at the main home in the United States", () => {
    const result = evaluate([invoice("hvac", [ac(2_000)]), ...answers()]);
    expect(result.missing).not.toContain(HOME_ENERGY_KEYS.residenceInUs);
    expect(result.line("2.line.21a_yes")).toBe(true);
  });
});

describe("5695-F5: line 21b is its own answer, and its No still goes to line 26", () => {
  it("a No on line 17b does not bar Section B property", () => {
    const result = evaluate([invoice("hvac", [ac(2_000)]), ...answers({ originalUser: false })]);
    expect(result.line("2.line.21b_yes")).toBe(true);
    expect(result.line("2.line.22d")).toBe(600);
  });

  it("a No on line 21b skips lines 22 to 25 and keeps the $150 audit", () => {
    const result = evaluate([
      invoice("mixed", [ac(3_000), audit(500)]),
      ...answers({ placedInServiceByYou: false }),
    ]);
    expect(result.line("2.line.21b_no")).toBe(true);
    expect(result.line("2.line.22d")).toBeUndefined();
    expect(["3.line.26a_yes", "3.line.26c"].map(result.line)).toEqual([true, 150]);
  });

  it("asks line 21b for Section B property", () => {
    const result = evaluate([
      invoice("hvac", [ac(2_000)]),
      ...answers({ placedInServiceByYou: undefined }),
    ]);
    expect(result.missing).toContain(HOME_ENERGY_KEYS.placedInServiceByYou);
  });
});

describe("5695-F34: line 26a is asked, not inferred from the invoice", () => {
  it("an audit with no written report by a qualified auditor: line 26a No and no credit", () => {
    const result = evaluate([
      invoice("audit", [audit(500)]),
      ...answers({ auditQualifies: false }),
    ]);
    expect(["3.line.26a_yes", "3.line.26a_no"].map(result.line)).toEqual([false, true]);
    expect(["3.line.26b", "3.line.26c"].map(result.line)).toEqual([undefined, undefined]);
  });

  it("asks line 26a for an audit, and the audit lines wait", () => {
    const result = evaluate([
      invoice("audit", [audit(500)]),
      ...answers({ auditQualifies: undefined }),
    ]);
    expect(result.missing).toContain(HOME_ENERGY_KEYS.auditQualifies);
    expect(["3.line.26c", "3.line.27"].map(result.line)).toEqual([undefined, undefined]);
  });

  it("a qualifying audit: $150", () => {
    const result = evaluate([invoice("audit", [audit(500)]), ...answers()]);
    expect(result.line("3.line.26c")).toBe(150);
  });
});

describe("5695-F19: a gap in a credit line 31 subtracts", () => {
  it("makes lines 31 and 32 a gap, not a limit that leaves the credit out", () => {
    const foreignTax = decisionRow({
      userId: base.userId,
      taxYear: base.taxYear,
      key: "decisions.scope.must_file_1116",
      decision: true,
      rationale: "test",
    });
    const result = evaluate(
      [invoice("hvac", [ac(2_000)]), ...answers()],
      [...base.decisions, foreignTax],
    );
    expect(result.line("3.line.30")).toBe(600);
    expect(["3.line.31", "3.line.32"].map(result.line)).toEqual(["unsupported", "unsupported"]);
  });
});

describe("5695-F20: spouses who owned and lived apart in separate main homes", () => {
  const spouseHome: EnergyHomeAddress = {
    street: "40 Lake St",
    city: "Bend",
    state: "OR",
    zip: "97701",
  };
  // morgan files jointly; Form 1040 line 18 is $16,248, far above the credit.
  const joint = (extra: TaxFactRow[]) => evaluate(extra, morgan.decisions, morgan.facts);
  const homes = [
    invoice("taxpayer-attic", [insulation(4_000)]),
    invoice("spouse-attic", [insulation(4_000)], { spouseMainHome: true, home: spouseHome }),
  ];

  it("each spouse's home has its own $1,200 limit: line 30 combines them to $2,400", () => {
    const result = joint([...homes, ...answers()]);
    expect(["1.line.18a", "1.line.18b", "3.line.28"].map(result.line)).toEqual([
      4_000, 1_200, 1_200,
    ]);
    expect(["3.line.30", "3.line.32"].map(result.line)).toEqual([2_400, 2_400]);
  });

  it("prints a second copy of Part II for the spouse's main home", () => {
    const result = joint([...homes, ...answers()]);
    const info = result.info as Info;
    expect(form5695Spec.copies?.count(info)).toBe(2);
    const spouseCopy = form5695Spec.copies!.select(info, 1)!;
    expect([line18b(spouseCopy), line27(spouseCopy), line30(spouseCopy)]).toEqual([
      1_200, 1_200, 1_200,
    ]);
    expect(spouseMainHomeAddress(spouseCopy)?.street).toBe("40 Lake St");
  });

  it("one main home: one copy and one $1,200 limit", () => {
    const result = joint([
      invoice("taxpayer-attic", [insulation(4_000)]),
      invoice("garage", [insulation(4_000)]),
      ...answers(),
    ]);
    expect(result.line("3.line.30")).toBe(1_200);
    expect(form5695Spec.copies?.count(result.info as Info) ?? 1).toBe(1);
  });

  it("the spouse's main home needs its address (line 17d of the second copy)", () => {
    const result = joint([
      invoice("taxpayer-attic", [insulation(4_000)]),
      invoice("spouse-attic", [insulation(4_000)], { spouseMainHome: true }),
      ...answers(),
    ]);
    expect(result.missing).toContain(makeEnergyInvoiceFactKey("spouse-attic"));
    expect(result.line("3.line.30")).toBeUndefined();
  });
});
