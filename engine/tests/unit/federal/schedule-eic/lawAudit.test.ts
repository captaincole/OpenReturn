/*
 * Law audit Class 1 findings on Schedule EIC (docs/law-audit/forms/schedule-eic.md).
 * Each describe block names its finding id and verifies both end-to-end return
 * evaluation (Form 1040 line 27a / 27c and Schedule EIC) and the targeted helper.
 */

import { describe, expect, it } from "vitest";
import { getFormatter } from "../../../../src/defineForm.js";
import {
  EIC_KEYS,
  FILER_ITIN_KEYS,
  isQualifyingChildRelationship,
  livedWithTaxpayerOverHalfYear,
  makeBusinessFactKey,
  makeDependentFactKey,
  makeDisabilityBeforeMinimumRetirementAgeKey,
  makeDividendFactKey,
  makeEmployeeBusinessExpensesFactKey,
  makeForeignEarnedIncomeFactKey,
  makeInterestFactKey,
  makeRetirementDistributionFactKey,
  makeTipsFactKey,
  makeUncollectedWagesFactKey,
  makeW2FactKey,
  NET_INVESTMENT_INCOME_KEYS,
  SPOUSE_KEYS,
  statutoryBusinessKey,
  type DependentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import {
  eicOutcome,
  STATUTORY_EMPLOYEE_GAP,
} from "../../../../src/federal/schedule-eic/outcome.js";
import { eicMayApply } from "../../../../src/federal/schedule-eic/possible.js";
import {
  eicQualifyingChildren,
  isEicQualifyingChild,
  scheduleEicChildren,
} from "../../../../src/federal/schedule-eic/qualifyingChild.js";
import { resolveScheduleEICInfo } from "../../../../src/federal/schedule-eic/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { ssn } from "../../../../src/values.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { tcbUs002Scenario as base } from "../../../scenarios/tcb-us-002/index.js";

const template = base.facts[0]!;

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const baseIdentity: TaxFactRow[] = [
  fact("identity", "identity.first_name", "Alex"),
  fact("identity", "identity.last_name", "Rivera"),
  fact("identity", "identity.ssn", "400-00-0001"),
  fact("identity", "identity.dob", "05/01/1990"),
  fact("identity", "identity.home_address_line1", "100 Main St"),
  fact("identity", "identity.home_address_city", "Austin"),
  fact("identity", "identity.home_address_state", "TX"),
  fact("identity", "identity.home_address_zip", "78701"),
];

const spouseIdentity: TaxFactRow[] = [
  fact("identity", SPOUSE_KEYS.firstName, "Jordan"),
  fact("identity", SPOUSE_KEYS.lastName, "Rivera"),
  fact("identity", SPOUSE_KEYS.ssn, "400-00-0002"),
  fact("identity", SPOUSE_KEYS.dob, "06/01/1991"),
  fact("identity", SPOUSE_KEYS.occupation, "Teacher"),
];

const eicCleanAnswers: TaxFactRow[] = [
  fact("other", EIC_KEYS.nonresidentAlien, false),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false),
  fact("other", EIC_KEYS.mainHomeInUs, true),
  fact("other", EIC_KEYS.claimableAsDependent, false),
  fact("other", EIC_KEYS.deniedInEarlierYear, false),
  fact("other", EIC_KEYS.barredByIrs, false),
];

const standardChild = (overrides: Partial<DependentFactValue> = {}): DependentFactValue => ({
  firstName: "Sam",
  lastName: "Rivera",
  ssn: "400-00-0011",
  relationship: "Son",
  dob: "03/15/2018",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
  ...overrides,
});

const w2Fact = (slug: string, box1: number, extra: Record<string, unknown> = {}): TaxFactRow =>
  fact("wages", makeW2FactKey(slug), {
    employerName: "Acme Corp",
    box1,
    box2: 0,
    box3: box1,
    box5: box1,
    ...extra,
  });

function baseDecisions(status = "single"): AIDecisionRow[] {
  const rows: Array<[string, unknown]> = [
    ["decisions.scope.must_file_federal", true],
    ["decisions.scope.filing_status", status],
    ["decisions.scope.has_digital_assets", false],
    ["decisions.itemize_vs_standard", "standard"],
    ["decisions.scope.must_file_ca_540", false],
    ["decisions.scope.ca_residency", "non_resident"],
    ["decisions.refund.refund_full_overpayment_federal", true],
  ];
  return rows.map(([key, decision]) =>
    decisionRow({ userId: base.userId, taxYear: 2025, key, decision, rationale: "law-audit" }),
  );
}

function runReturn(facts: TaxFactRow[], status = "single") {
  const result = evaluateScenario({
    filing: { id: "schedule-eic-law-audit", taxYear: 2025 },
    facts,
    decisions: baseDecisions(status),
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const formatted = (formId: string, id: string) => {
    const val = value(formId, id);
    if (val === undefined || val === null) return undefined;
    const fmt = getFormatter(`${formId}.${id}`);
    return fmt ? fmt(val) : String(val);
  };
  return {
    result,
    field,
    value,
    formatted,
    files: (formId: string) => result.filingInfo.mustFile?.[formId]?.value,
    missing: (formId: string) => result.filingInfo.missingInputs?.[formId] ?? [],
  };
}

describe("schedule-eic-F1: child born and died in 2025 without an SSN", () => {
  const newborn = standardChild({
    firstName: "Baby",
    ssn: undefined,
    dob: "04/10/2025",
    dateOfDeath: "04/25/2025",
    monthsLivedWithYou: 1,
  });

  it("counts as a second qualifying child with SSN and prints 'Died' on Schedule EIC line 2", () => {
    const run = runReturn([
      ...baseIdentity,
      ...eicCleanAnswers,
      w2Fact("acme", 18_000),
      fact("dependents", makeDependentFactKey("older"), standardChild()),
      fact("dependents", makeDependentFactKey("baby"), newborn),
    ]);
    // 2-child EIC at $18,000 single is $7,152 (vs. 1-child $4,328).
    expect(run.value("form-1040", "line.27a")).toBe(7_152);
    expect(run.files("schedule-eic")).toBe(true);
    expect(run.value("schedule-eic", "0.line.1_name_child_2")).toBe("Baby Rivera");
    expect(run.value("schedule-eic", "0.line.2_ssn_child_2")).toBe("Died");
    expect(run.formatted("schedule-eic", "0.line.2_ssn_child_2")).toBe("Died");
    expect(run.value("schedule-eic", "0.line.6_months_lived_in_us_child_2")).toBe(12);
  });

  it("qualifies as the sole qualifying child at $30,000 wages (1-child limit, not 0-child)", () => {
    const run = runReturn([
      ...baseIdentity,
      ...eicCleanAnswers,
      w2Fact("acme", 30_000),
      fact("dependents", makeDependentFactKey("baby"), newborn),
    ]);
    // 1-child EIC at $30,000 single is $3,261; previously hit 0-child limit ($19,104) -> blank.
    expect(run.value("form-1040", "line.27a")).toBe(3_261);
    expect(run.value("schedule-eic", "0.line.2_ssn_child_1")).toBe("Died");
    expect(run.formatted("schedule-eic", "0.line.2_ssn_child_1")).toBe("Died");
  });

  it("still requires an SSN when the child was born in an earlier year or did not die in 2025", () => {
    const livingNewborn = standardChild({
      ssn: undefined,
      dob: "04/10/2025",
      monthsLivedWithYou: 9,
    });
    const olderDeceased = standardChild({
      ssn: undefined,
      dob: "04/10/2020",
      dateOfDeath: "04/25/2025",
      monthsLivedWithYou: 4,
    });
    const resolved = makeResolverInputs({
      facts: [
        ...baseIdentity,
        fact("dependents", makeDependentFactKey("living"), livingNewborn),
        fact("dependents", makeDependentFactKey("older"), olderDeceased),
      ],
      decisions: baseDecisions("single"),
    });
    const result = eicQualifyingChildren(resolved);
    expect(result.children).toHaveLength(2);
    expect(result.withSsn).toHaveLength(0);
    expect(scheduleEicChildren(result.children)).toHaveLength(1);
  });
});

describe("schedule-eic-F3: IRC § 152(c)(2) qualifying-child relationship variants", () => {
  it.each([
    "eligible foster child",
    "Eligible Foster Child",
    "foster son",
    "foster daughter",
    "step-son",
    "step-daughter",
    "step-child",
    "step son",
    "step-brother",
    "step-sister",
    "halfbrother",
    "halfsister",
    "stepgrandchild",
    "step-grandson",
    "stepgranddaughter",
    "stepniece",
    "step-nephew",
    "great-great-grandchild",
    "great-great-granddaughter",
    "great-great-nephew",
  ])("accepts '%s' as a qualifying-child relationship", (relationship) => {
    expect(isQualifyingChildRelationship(relationship)).toBe(true);
  });

  it.each([
    "Parent",
    "Mother",
    "Stepmother",
    "Step-father",
    "Grandparent",
    "Great-grandmother",
    "Cousin",
    "Aunt",
    "Uncle",
    "Son-in-law",
    "Brother-in-law",
    "Spouse",
    "Friend",
    "Step",
    "Foster",
    "Eligible foster",
    "Great",
    "Half-son",
    "Great-son",
  ])("rejects '%s' as a qualifying-child relationship", (relationship) => {
    expect(isQualifyingChildRelationship(relationship)).toBe(false);
  });

  it("awards full EIC and files Schedule EIC for 'eligible foster child' and 'step-son'", () => {
    for (const relationship of ["eligible foster child", "step-son"]) {
      const run = runReturn([
        fact("identity", "identity.dob", "05/01/2003"), // age 22: no childless EIC (newest-first overrides baseIdentity)
        ...baseIdentity,
        ...eicCleanAnswers,
        w2Fact("acme", 15_000),
        fact("dependents", makeDependentFactKey("kid"), standardChild({ relationship })),
      ]);
      expect(run.files("schedule-eic"), relationship).toBe(true);
      expect(run.value("form-1040", "line.27a"), relationship).toBe(4_328);
    }
  });
});

describe("schedule-eic-F4: livedWithTaxpayerOverHalfYear uses exact day span", () => {
  it("qualifies a child born late in November who lived with the taxpayer for 1 month", () => {
    // Nov 25 – Dec 31 = 37 days alive; 1 month (~30.4 days) > 18.5 days.
    const lateNov = standardChild({ dob: "11/25/2025", monthsLivedWithYou: 1 });
    expect(livedWithTaxpayerOverHalfYear(lateNov, 2025)).toBe(true);
    expect(livedWithTaxpayerOverHalfYear({ ...lateNov, monthsLivedWithYou: 0 }, 2025)).toBe(false);
  });

  it("qualifies a foster child placed late in November who lived with the taxpayer for 1 month", () => {
    const placed = standardChild({
      relationship: "eligible foster child",
      dob: "03/03/2020",
      placedWithYou: "11/25/2025",
      monthsLivedWithYou: 1,
    });
    expect(livedWithTaxpayerOverHalfYear(placed, 2025)).toBe(true);
  });

  it("qualifies a child who died February 1 after living with the taxpayer for 1 month", () => {
    // Jan 1 – Feb 1 = 32 days alive; 1 month (~30.4 days) > 16 days.
    const febDeath = standardChild({
      dob: "05/01/2020",
      dateOfDeath: "02/01/2025",
      monthsLivedWithYou: 1,
    });
    expect(livedWithTaxpayerOverHalfYear(febDeath, 2025)).toBe(true);
  });

  it("qualifies a child alive across a month boundary (Mar 31 – Apr 2) by months or exact days", () => {
    // Mar 31 – Apr 2 = 3 days alive; half is 1.5 days.
    const acrossMonth = standardChild({
      dob: "03/31/2025",
      dateOfDeath: "04/02/2025",
      monthsLivedWithYou: 1,
    });
    expect(livedWithTaxpayerOverHalfYear(acrossMonth, 2025)).toBe(true);
    expect(
      livedWithTaxpayerOverHalfYear(
        { ...acrossMonth, monthsLivedWithYou: 0, daysLivedWithYouInUs: 2 },
        2025,
      ),
    ).toBe(true);
    expect(
      livedWithTaxpayerOverHalfYear(
        { ...acrossMonth, monthsLivedWithYou: 0, daysLivedWithYouInUs: 1 },
        2025,
      ),
    ).toBe(false);
  });

  it("awards EIC end-to-end for a child born Nov 25, 2025 with monthsLivedWithYou = 1", () => {
    const run = runReturn([
      fact("identity", "identity.dob", "05/01/2003"), // age 22 (newest-first overrides baseIdentity)
      ...baseIdentity,
      ...eicCleanAnswers,
      w2Fact("acme", 15_000),
      fact(
        "dependents",
        makeDependentFactKey("nov"),
        standardChild({ dob: "11/25/2025", monthsLivedWithYou: 1 }),
      ),
    ]);
    expect(run.files("schedule-eic")).toBe(true);
    expect(run.value("form-1040", "line.27a")).toBe(4_328);
  });
});

describe("schedule-eic-F5: passesAgeTest waits on permanentlyDisabled when child is not younger", () => {
  const olderUnder19 = standardChild({
    relationship: "Brother",
    dob: "03/01/2007", // age 18 at end of 2025
    fullTimeStudent: false,
    permanentlyDisabled: undefined,
  });
  const olderStudentUnder24 = standardChild({
    relationship: "Brother",
    dob: "03/01/2004", // age 21 at end of 2025
    fullTimeStudent: true,
    permanentlyDisabled: undefined,
  });

  it("returns undefined (waits) instead of false when permanentlyDisabled is omitted", () => {
    // 17-year-old filer (born 2008) with older 18-year-old or 21-year-old sibling.
    expect(isEicQualifyingChild(olderUnder19, ["05/01/2008"], 2025)).toBeUndefined();
    expect(isEicQualifyingChild(olderStudentUnder24, ["05/01/2008"], 2025)).toBeUndefined();
    // Once permanentlyDisabled is answered: false disqualifies, true qualifies.
    expect(
      isEicQualifyingChild({ ...olderUnder19, permanentlyDisabled: false }, ["05/01/2008"], 2025),
    ).toBe(false);
    expect(
      isEicQualifyingChild({ ...olderUnder19, permanentlyDisabled: true }, ["05/01/2008"], 2025),
    ).toBe(true);
  });

  it("keeps the dependent open so Form 1040 asks for the dependent fact instead of dropping EIC", () => {
    const depKey = makeDependentFactKey("bro");
    const run = runReturn([
      fact("identity", "identity.dob", "05/01/2008"), // age 17 filer (newest-first overrides baseIdentity)
      ...baseIdentity,
      ...eicCleanAnswers,
      w2Fact("acme", 15_000),
      fact("dependents", depKey, olderUnder19),
    ]);
    expect(run.missing("form-1040")).toContain(depKey);
    expect(run.value("form-1040", "line.27a")).toBeUndefined();

    // Once disability is confirmed, EIC ($4,328) and Schedule EIC line 4b Yes apply.
    const disabled = runReturn([
      fact("identity", "identity.dob", "05/01/2008"),
      ...baseIdentity,
      ...eicCleanAnswers,
      w2Fact("acme", 15_000),
      fact("dependents", depKey, { ...olderUnder19, permanentlyDisabled: true }),
    ]);
    expect(disabled.value("form-1040", "line.27a")).toBe(4_328);
    expect(disabled.value("schedule-eic", "0.line.4a_student_under_24_no_child_1")).toBe(true);
    expect(disabled.value("schedule-eic", "0.line.4b_permanently_disabled_yes_child_1")).toBe(true);
  });
});

describe("schedule-eic-F12: resolveScheduleEICInfo excludes Form 2555 and non-separated MFS", () => {
  it("does not file Schedule EIC and asks no EIC inputs when Form 2555 files", () => {
    const fei = fact("foreign", makeForeignEarnedIncomeFactKey("taxpayer"), {
      foreignAddress: "10 Downing St, London, UK",
      occupation: "Engineer",
      citizenship: "United States",
      taxHomes: [{ location: "London, UK", from: "01/01/2025", through: "12/31/2025" }],
      physicalPresence: {
        from: "01/01/2025",
        through: "12/31/2025",
        stays: [
          { country: "United Kingdom", arrived: "01/01/2025", left: "12/31/2025", fullDays: 365 },
        ],
      },
      wages: 20_000,
    });
    const info = resolveScheduleEICInfo(
      makeResolverInputs({
        facts: [
          ...baseIdentity,
          w2Fact("acme", 20_000),
          fact("dependents", makeDependentFactKey("kid"), standardChild()),
          fei,
        ],
        decisions: baseDecisions("single"),
      }),
    );
    expect(info.mustFile?.["schedule-eic"]?.value).toBe(false);
    expect(info.missingInputs?.["schedule-eic"]).toEqual([]);
  });

  it("does not file Schedule EIC and asks no EIC inputs for MFS failing the separated-spouse test", () => {
    const mfsFacts = [
      ...baseIdentity,
      ...spouseIdentity,
      w2Fact("acme", 20_000),
      fact("dependents", makeDependentFactKey("kid"), standardChild()),
      fact("filing_status", SPOUSE_KEYS.itemizesSeparately, false),
      fact("filing_status", SPOUSE_KEYS.livedApartLastSixMonths, false),
      fact("filing_status", SPOUSE_KEYS.legallySeparatedApartAtYearEnd, false),
    ];
    const info = resolveScheduleEICInfo(
      makeResolverInputs({
        facts: mfsFacts,
        decisions: baseDecisions("married_filing_separately"),
      }),
    );
    expect(info.mustFile?.["schedule-eic"]?.value).toBe(false);
    expect(info.missingInputs?.["schedule-eic"]).toEqual([]);

    // Form 1040 line 27a still settles to no credit (not stuck WAITING on suppressed EIC keys).
    const run = runReturn(mfsFacts, "married_filing_separately");
    expect(run.files("schedule-eic")).toBe(false);
    expect(run.value("form-1040", "line.27a")).toBeUndefined();
    // Line 32 equals ACTC (line 28) alone without waiting on line 27a; line 33 computes.
    expect(run.value("form-1040", "line.32")).toBe(run.value("form-1040", "line.28"));
    expect(run.field("form-1040", "line.33")?.ok).toBe(true);
  });
});

describe("schedule-eic-F14: MFJ nonresident alien requires § 6013(g)/(h) election", () => {
  const mfjNraFacts = [
    ...baseIdentity,
    ...spouseIdentity,
    ...eicCleanAnswers.filter((row) => row.key !== EIC_KEYS.nonresidentAlien),
    fact("other", EIC_KEYS.nonresidentAlien, true),
    w2Fact("acme", 25_000),
    fact("dependents", makeDependentFactKey("kid"), standardChild()),
  ];

  it("denies EIC (checking line 27c) and does not file Schedule EIC on MFJ without § 6013(g)/(h)", () => {
    const run = runReturn(mfjNraFacts, "married_filing_jointly");
    expect(run.files("schedule-eic")).toBe(false);
    expect(run.value("form-1040", "line.27a")).toBeUndefined();
    expect(run.value("form-1040", "line.27c_no_eic_claim")).toBe(true);
  });

  it.each(["section_6013g", "section_6013h"] as const)(
    "allows EIC and files Schedule EIC on MFJ with %s election",
    (election) => {
      const run = runReturn(
        [
          ...mfjNraFacts,
          fact("filing_status", NET_INVESTMENT_INCOME_KEYS.nonresidentSpouseElection, election),
        ],
        "married_filing_jointly",
      );
      expect(run.files("schedule-eic")).toBe(true);
      expect(run.value("form-1040", "line.27a")).toBe(4_328);
      expect(run.value("form-1040", "line.27c_no_eic_claim")).toBeUndefined();
    },
  );
});

describe("schedule-eic-F15: unconverted foreign-currency interest/dividends and waiting line 2a", () => {
  const baseEicReturn = [
    ...baseIdentity,
    ...eicCleanAnswers,
    w2Fact("acme", 20_000),
    fact("dependents", makeDependentFactKey("kid"), standardChild()),
  ];

  it("does not silently count an unsupported-currency 1099-INT as $0 investment income", () => {
    const arsInterest = fact("investment_income", makeInterestFactKey("peso-bank"), {
      payerName: "Banco Sur",
      box1: 20_000,
      foreignCurrency: { code: "ARS" },
    });
    const run = runReturn([...baseEicReturn, arsInterest]);
    expect(run.field("form-1040", "line.2b")).toMatchObject({ ok: false, unsupported: true });
    expect(run.value("form-1040", "line.27a")).toBeUndefined();
    expect(run.field("form-1040", "line.27a")).toMatchObject({
      ok: false,
      behindGap: { fieldId: "form-1040.line.2b" },
    });
  });

  it("waits on line 2b, line 11b, and line 27a when a foreign-currency 1099-INT waits for its rate date", () => {
    const waitingEurInterest = fact("investment_income", makeInterestFactKey("euro-bank"), {
      payerName: "Euro Bank",
      box1: 20_000,
      box6: 100,
      foreignCurrency: { code: "EUR" }, // box6 needs withholding date -> waits
    });
    const run = runReturn([...baseEicReturn, waitingEurInterest]);
    expect(run.field("form-1040", "line.2b")).toMatchObject({ ok: false });
    expect(run.field("form-1040", "line.2b")).not.toHaveProperty("unsupported", true);
    expect(run.value("form-1040", "line.11b")).toBeUndefined();
    expect(run.value("form-1040", "line.27a")).toBeUndefined();
  });

  it("does not silently count an unsupported-currency or waiting 1099-DIV as $0 investment income", () => {
    const arsDiv = fact("investment_income", makeDividendFactKey("peso-fund"), {
      payerName: "Fondo Sur",
      box1a: 20_000,
      foreignCurrency: { code: "ARS" },
    });
    const gapped = runReturn([...baseEicReturn, arsDiv]);
    expect(gapped.field("form-1040", "line.3b")).toMatchObject({ ok: false, unsupported: true });
    expect(gapped.value("form-1040", "line.27a")).toBeUndefined();
    expect(gapped.field("form-1040", "line.27a")).toMatchObject({
      ok: false,
      behindGap: { fieldId: "form-1040.line.3b" },
    });

    const waitingEurDiv = fact("investment_income", makeDividendFactKey("euro-fund"), {
      payerName: "Euro Fund",
      box1a: 20_000,
      box7: 100,
      foreignCurrency: { code: "EUR" }, // box7 needs withholding date -> waits
    });
    const waiting = runReturn([...baseEicReturn, waitingEurDiv]);
    expect(waiting.value("form-1040", "line.11b")).toBeUndefined();
    expect(waiting.value("form-1040", "line.27a")).toBeUndefined();
  });

  it("waits on line 27a when line 2a tax-exempt interest waits on a K-1 while AGI computes", () => {
    const form = {
      "form-1040.line.1z": 20_000,
      "form-1040.line.11b": 20_000,
      "form-1040.line.2a": undefined,
      "form-1040.line.2b": undefined,
      "form-1040.line.3b": undefined,
      "form-1040.line.7a": undefined,
    } as Parameters<typeof eicOutcome>[0];
    const outcome = eicOutcome(form, {
      filingStatus: "single",
      taxpayerSSN: ssn("400-00-0001"),
      taxpayerDateOfBirth: "05/01/1990",
      mustFile: {
        "schedule-se": {
          decisionKey: "decisions.scope.must_file_schedule_se",
          value: false,
          derivation: undefined,
        },
      },
      earnedIncomeCredit: {
        qualifyingChildren: 1,
        childrenWithSsn: 1,
        childrenOpen: false,
        nonresidentAlien: false,
        qualifyingChildOfAnother: false,
        deniedInEarlierYear: false,
        barredByIrs: false,
        selfEmployed: false,
        statutoryEmployee: false,
        openDependentKeys: [],
      },
      passThroughTaxExemptInterest: { kind: "waiting", factKeys: ["k1.1120s.acme"] },
    });
    expect(outcome).toEqual({ kind: "waiting" });
  });
});

describe("schedule-eic-F27: eicMayApply recognizes Form 2106 excess and non-W-2 line 1z earned income", () => {
  const noW2Base = [
    ...baseIdentity,
    ...eicCleanAnswers,
    fact("dependents", makeDependentFactKey("kid"), standardChild()),
  ];

  it("recognizes Form 8919 misclassified-worker wages (line 1g)", () => {
    const firm = fact("wages", makeUncollectedWagesFactKey("gig"), {
      firmName: "Gig Co",
      firmEin: "12-3456789",
      reasonCode: "G",
      wages: 10_000,
    });
    const inputs = makeResolverInputs({
      facts: [...noW2Base, firm],
      decisions: baseDecisions("single"),
    });
    expect(eicMayApply(inputs, 1)).toBe(true);
    const run = runReturn([...noW2Base, firm]);
    expect(run.files("schedule-eic")).toBe(true);
    // 1-child EIC at $10,000 single is $3,409.
    expect(run.value("form-1040", "line.27a")).toBe(3_409);
  });

  it("recognizes pre-retirement disability pension wages (line 1h)", () => {
    const pensionKey = makeRetirementDistributionFactKey("disab", "1");
    const pension = fact("retirement", pensionKey, {
      payerName: "Pension Plan",
      box1: 10_000,
      box2a: 10_000,
      box7: "3",
    });
    const beforeMinAge = fact(
      "retirement",
      makeDisabilityBeforeMinimumRetirementAgeKey("disab", "1"),
      true,
    );
    const run = runReturn([...noW2Base, pension, beforeMinAge]);
    expect(run.files("schedule-eic")).toBe(true);
    expect(run.value("form-1040", "line.27a")).toBe(3_409);
  });

  it("recognizes unreported tips (line 1c)", () => {
    const tips = fact("wages", makeTipsFactKey("diner"), {
      employerName: "Corner Diner",
      employerEin: "12-3456789",
      tipsReceived: 10_000,
      tipsReported: 0,
    });
    const run = runReturn([...noW2Base, tips]);
    expect(run.files("schedule-eic")).toBe(true);
    expect(run.value("form-1040", "line.27a")).toBe(3_409);
  });

  it("recognizes Form 2106 excess reimbursements (line 1a)", () => {
    const empExp = fact("other", makeEmployeeBusinessExpensesFactKey("official"), {
      owner: "taxpayer",
      qualification: "fee_basis_official",
      occupation: "Fee-basis official",
      otherExpenses: 2_000,
      reimbursements: { otherThanMeals: 12_000 },
    });
    const inputs = makeResolverInputs({
      facts: [...noW2Base, empExp],
      decisions: baseDecisions("single"),
    });
    expect(eicMayApply(inputs, 1)).toBe(true);
    const run = runReturn([...noW2Base, empExp]);
    expect(run.files("schedule-eic")).toBe(true);
    expect(run.value("form-1040", "line.27a")).toBe(3_409);
  });

  it("recognizes W-2 box 10 dependent care benefits (line 1e) even when box 1 is $0", () => {
    const w2Box10 = w2Fact("care", 0, { box10: 5_000 });
    const inputs = makeResolverInputs({
      facts: [...noW2Base, w2Box10],
      decisions: baseDecisions("single"),
    });
    expect(eicMayApply(inputs, 1)).toBe(true);
  });

  it("recognizes W-2 box 12 code T employer adoption benefits (line 1f) even when box 1 is $0", () => {
    const w2CodeT = w2Fact("adopt", 0, { box12: [{ code: "T", amount: 5_000 }] });
    const inputs = makeResolverInputs({
      facts: [...noW2Base, w2CodeT],
      decisions: baseDecisions("single"),
    });
    expect(eicMayApply(inputs, 1)).toBe(true);
  });
});

describe("schedule-eic-F28 (locking): statutory-employee W-2 without a business fact surfaces STATUTORY_EMPLOYEE_GAP", () => {
  it("routes through Schedule C / Worksheet B instead of running Worksheet A, and surfaces STATUTORY_EMPLOYEE_GAP", () => {
    const w2Key = makeW2FactKey("sales");
    const statutoryW2 = w2Fact("sales", 28_000, { box13: { statutoryEmployee: true } });
    // Without a business fact: Schedule C files and asks for the statutory business, rather than running Worksheet A.
    const withoutBiz = runReturn([
      ...baseIdentity,
      ...eicCleanAnswers,
      fact("identity", FILER_ITIN_KEYS.taxpayer, false),
      statutoryW2,
      fact("dependents", makeDependentFactKey("kid"), standardChild()),
    ]);
    expect(withoutBiz.value("form-1040", "line.1a")).toBeUndefined();
    expect(withoutBiz.files("schedule-c")).toBe(true);
    expect(withoutBiz.missing("schedule-c")).toContain(statutoryBusinessKey(w2Key));
    expect(withoutBiz.value("form-1040", "line.27a")).toBeUndefined();

    // Once the statutory-employee business answers are provided, line 27a surfaces STATUTORY_EMPLOYEE_GAP.
    const withBiz = runReturn([
      ...baseIdentity,
      ...eicCleanAnswers,
      fact("identity", FILER_ITIN_KEYS.taxpayer, false),
      statutoryW2,
      fact("self_employment", makeBusinessFactKey("statutory-employee-sales"), {
        activity: "Sales",
        statutoryEmployeeW2: w2Key,
        grossReceipts: 28_000,
        sellsGoods: false,
        materiallyParticipated: true,
        expenses: { supplies: 5_000 },
      }),
      fact("dependents", makeDependentFactKey("kid"), standardChild()),
    ]);
    expect(withBiz.value("form-1040", "line.11b")).toBe(23_000);
    expect(withBiz.field("form-1040", "line.27a")).toEqual({
      ok: false,
      unsupported: true,
      reason: STATUTORY_EMPLOYEE_GAP,
    });
  });
});
