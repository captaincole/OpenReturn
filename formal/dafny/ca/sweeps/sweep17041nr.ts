/*
 * California R&TC § 17041(b), (d) and (i), the tax of a nonresident or part-year resident: checks
 * Form 540NR lines 7 to 74, and Schedule CA (540NR) Part III line 30 and Part IV lines 1 to 5, on each
 * 2025 scenario that files Form 540NR.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep17041nr.ts
 *
 * Where each field of `Facts` comes from:
 *   - The scenario's facts and decisions: filingStatus, dependentOfAnother, spouseItemizes,
 *     personalExemptions (from the dates of birth and the answers on blindness and line 6), and the
 *     three household credits (`ca_household_credits.qualification`).
 *   - The engine says that a form files: creditsOnScheduleP (Schedule P (540NR)) and hasLumpSumTax
 *     (Schedule G-1). No checked return has Schedule G-1, because the engine reports a gap there.
 *   - Engine lines. No California sweep checks these amounts, so a wrong one passes here:
 *       federalAgi: Form 1040 line 11b.
 *       scheduleCaColumnB, scheduleCaColumnC, californiaAgi: Schedule CA (540NR) line 27, columns B, C
 *         and E. Column E adds the taxpayer's statements.
 *       itemizedDeductions: Schedule CA (540NR) line 29.
 *       dependentExemptions: the count on line 10.
 *       earnedIncome: the federal lines of the Standard Deduction Worksheet for Dependents.
 *       otherTax: line 41 (always blank: the engine reports a gap when a return needs it).
 *       creditsUsedBefore: Schedule P (540NR), Part III, lines 4 to 10, column (b).
 *       otherCredits: lines 50 and 58 to 61.   minimumTax: line 71.   otherTaxesAndRecapture: line 73.
 *
 * Every scenario is single, and none has a loss from another state. So the limits for the other
 * statuses, the worksheet for dependents and a ratio above 1 are compared with the engine's own
 * functions, on amounts that no scenario has.
 */

import lines540Mod from "../../../../engine/src/state/ca/540/lines.js";
import taxMod from "../../../../engine/src/state/ca/540/tax.js";
import linesNRMod from "../../../../engine/src/state/ca/540nr/lines.js";
import schedulePLinesMod from "../../../../engine/src/state/ca/schedule-p/lines.js";
import type { FilingStatus } from "../../../../engine/src/values.js";
import limitMod from "../../../../engine/src/worksheets/caAgiLimitation.js";
import { bool, num, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  blankLines,
  californiaStatus,
  dafnyStatus,
  dependentOfAnother,
  describeViolation,
  earnedIncome,
  factValue,
  federalAgi,
  files,
  forEachReturn,
  linesOf,
  loadModules,
  personalExemptions,
  toDafny,
  unnoticedChanges,
  violationsOf,
  type Evaluated,
  type Fields,
  type Scenario,
  type Violation,
} from "./californiaReturns.js";

const { caShare, californiaTaxableIncome, behavioralHealthServicesTax, prorated, caTaxRate } =
  linesNRMod as typeof import("../../../../engine/src/state/ca/540nr/lines.js");
const { custodyWorksheetLine3, proratedHouseholdCredits } =
  linesNRMod as typeof import("../../../../engine/src/state/ca/540nr/lines.js");
const { dependentStandardDeduction } =
  lines540Mod as typeof import("../../../../engine/src/state/ca/540/lines.js");
const { jointCustodyCredit, seniorHouseholdCredit } =
  schedulePLinesMod as typeof import("../../../../engine/src/state/ca/schedule-p/lines.js");
const { caTaxOnTaxableIncome } =
  taxMod as typeof import("../../../../engine/src/state/ca/540/tax.js");
const { caExemptionCreditsAfterLimit } =
  limitMod as typeof import("../../../../engine/src/worksheets/caAgiLimitation.js");

const FORM = "form-540nr";
const SCHEDULE = "schedule-ca-540nr";

/* === The compiled module === */

const dafny = loadModules(["CA__RTC__17041__NR__NonresidentRatio"]);
const nonresident = dafny.CA__RTC__17041__NR__NonresidentRatio;
const rules = nonresident.__default;
const int = (value: number) => toDafny(dafny, value);

interface NonresidentFacts {
  status: string;
  federalAgi: number;
  scheduleCaColumnB: number;
  scheduleCaColumnC: number;
  californiaAgi: number;
  itemizedDeductions: number;
  dependentOfAnother: boolean;
  earnedIncome: number;
  spouseItemizes: boolean;
  personalExemptions: number;
  dependentExemptions: number;
  hasLumpSumTax: boolean;
  otherTax: number;
  jointCustody: boolean;
  dependentParent: boolean;
  seniorHead: boolean;
  creditsOnScheduleP: boolean;
  creditsUsedBefore: number;
  otherCredits: number;
  minimumTax: number;
  otherTaxesAndRecapture: number;
}

const factsToDafny = (facts: NonresidentFacts): unknown => {
  const { status, ...rest } = facts;
  return nonresident.Facts.create_Facts(
    dafnyStatus(dafny, status),
    ...Object.values(rest).map((value) => toDafny(dafny, value)),
  );
};

/* The checked lines, in the order of the Dafny snapshot. A ratio is in ten-thousandths. */
const AMOUNT_LINES = {
  line10: `${FORM}.0.line.10_dependent_exemption_amount`,
  line11: `${FORM}.1.line.11_total_exemption_amount`,
  line13: `${FORM}.1.line.13_federal_agi`,
  line14: `${FORM}.1.line.14_ca_adjustments_subtractions`,
  line16: `${FORM}.1.line.16_ca_adjustments_additions`,
  line15: `${FORM}.1.line.15_agi_before_additions`,
  line17: `${FORM}.1.line.17_agi_all_sources`,
  line18: `${FORM}.1.line.18_deductions`,
  line19: `${FORM}.1.line.19_total_taxable_income`,
  line31: `${FORM}.1.line.31_tax_amount`,
  line32: `${FORM}.1.line.32_ca_agi`,
  partIIILine30: `${SCHEDULE}.4.part3.30_itemized_or_standard_deduction`,
  partIVLine1: `${SCHEDULE}.4.part4.1_california_agi`,
  partIVLine2: `${SCHEDULE}.4.part4.2_deductions_from_line_30`,
  partIVLine5: `${SCHEDULE}.4.part4.5_california_taxable_income`,
  partIVLine4: `${SCHEDULE}.4.part4.4_california_deductions_prorated`,
  line35: `${FORM}.1.line.35_ca_taxable_income`,
  line37: `${FORM}.1.line.37_ca_tax_before_exemption_credits`,
  line39: `${FORM}.1.line.39_ca_prorated_exemption_credits`,
  line40: `${FORM}.1.line.40_ca_regular_tax_before_credits`,
  line42: `${FORM}.1.line.42_tax_before_special_credits`,
  line51: `${FORM}.1.line.51_joint_custody_hoh_credit`,
  line52: `${FORM}.1.line.52_dependent_parent_credit`,
  line53: `${FORM}.1.line.53_senior_hoh_credit`,
  line55: `${FORM}.1.line.55_credit_amount`,
  line62: `${FORM}.2.line.62_total_credits`,
  line63: `${FORM}.2.line.63_tax_after_credits`,
  line72: `${FORM}.2.line.72_behavioral_health_services_tax`,
  line74: `${FORM}.2.line.74_total_tax`,
} as const;
const RATIO_LINES = {
  partIVLine3: `${SCHEDULE}.4.part4.3_deduction_percentage`,
  line36: `${FORM}.1.line.36_ca_tax_rate`,
  line38: `${FORM}.1.line.38_exemption_credit_percentage`,
  line54: `${FORM}.1.line.54_credit_percentage`,
} as const;
const PERSONAL_AMOUNTS = ["7_personal", "8_blind", "9_senior"].map(
  (name) => `${FORM}.0.line.${name}_exemption_amount`,
);
const SNAPSHOT_ORDER = [
  ...["lines7to9", "line10", "line11", "line13", "line14", "line15", "line16", "line17", "line18"],
  ...["line19", "taxTableBox", "rateScheduleBox", "line31", "line32", "partIIILine30"],
  ...[
    "partIVLine1",
    "partIVLine2",
    "partIVLine3",
    "partIVLine4",
    "partIVLine5",
    "line35",
    "line36",
  ],
  ...["line37", "line38", "line39", "line40", "line42", "line51", "line52", "line53", "line54"],
  ...["line55", "line62", "line63", "line72", "line74"],
];

/* A return prints these. The other checked lines are blank when they are 0. */
const MAY_BE_BLANK = ["line10", "line51", "line52", "line53", "line55", "line62", "line72"];
const KEY_LINES = [
  ...Object.entries(AMOUNT_LINES)
    .filter(([name]) => !MAY_BE_BLANK.includes(name))
    .map(([, fieldId]) => fieldId),
  `${FORM}.1.line.36_ca_tax_rate_decimal_digits`,
  `${FORM}.1.line.38_exemption_credit_percentage_decimal_digits`,
];
const SCHEDULE_KEY_LINES = [
  ...Object.values(AMOUNT_LINES).filter((fieldId) => fieldId.startsWith(SCHEDULE)),
  `${SCHEDULE}.3.line.c27_ca_amounts`,
  `${SCHEDULE}.4.part4.3_deduction_percentage_decimal_digits`,
];

type Lines = Record<string, number | boolean>;

const check = (facts: NonresidentFacts, lines: Lines): Violation[] =>
  violationsOf(
    rules.Check__CA__RTC__17041__NR(
      factsToDafny(facts),
      nonresident.ReturnSnapshot.create_ReturnSnapshot(
        ...SNAPSHOT_ORDER.map((name) => toDafny(dafny, lines[name])),
      ),
    ),
  );

/* === One return === */

/* The two boxes of a ratio: the digit before the decimal point, and the four after it. */
const ratioOf = (fields: Fields, stem: string): number =>
  num(fields, `${stem}_whole_digit`) * 10_000 + num(fields, `${stem}_decimal_digits`);

function linesOnReturn(fields: Fields): Lines {
  const amounts = Object.entries(AMOUNT_LINES).map(([name, id]) => [name, num(fields, id)]);
  const ratios = Object.entries(RATIO_LINES).map(([name, stem]) => [name, ratioOf(fields, stem)]);
  return {
    ...Object.fromEntries([...amounts, ...ratios]),
    lines7to9: sumOf(fields, PERSONAL_AMOUNTS),
    taxTableBox: bool(fields, `${FORM}.1.line.31_tax_from_tax_table`),
    rateScheduleBox: bool(fields, `${FORM}.1.line.31_tax_from_rate_schedule`),
  };
}

const sumOf = (fields: Fields, fieldIds: string[]): number =>
  fieldIds.reduce((total, fieldId) => total + num(fields, fieldId), 0);

interface HouseholdAnswers {
  jointCustodyHeadOfHousehold?: boolean;
  dependentParent?: boolean;
  seniorHeadOfHousehold?: boolean;
}

/* Schedule P (540NR), Part III, Section A: what these credits use, column (b). */
const SECTION_A_CREDITS = [
  "4_prison_inmate_labor_credit_col_b",
  "5_child_dependent_care_credit_col_b",
  "6_credit_used_col_b",
  "7_credit_used_col_b",
  "8_credit_used_col_b",
  "9_credit_used_col_b",
  "10_prior_year_amt_credit_used_col_b",
].map((name) => `schedule-p-540nr.2.part3.${name}`);

function factsOf(scenario: Scenario, result: Evaluated): NonresidentFacts {
  const fields = linesOf(result, FORM);
  const schedule = linesOf(result, SCHEDULE);
  const household = (factValue(scenario, "ca_household_credits.qualification") ??
    {}) as HouseholdAnswers;
  return {
    status: californiaStatus(scenario),
    federalAgi: federalAgi(result),
    scheduleCaColumnB: num(schedule, `${SCHEDULE}.3.line.c27_subtractions`),
    scheduleCaColumnC: num(schedule, `${SCHEDULE}.3.line.c27_additions`),
    californiaAgi: num(schedule, `${SCHEDULE}.3.line.c27_ca_amounts`),
    itemizedDeductions: num(schedule, `${SCHEDULE}.4.part3.29_itemized_after_agi_limit`),
    dependentOfAnother: dependentOfAnother(scenario),
    earnedIncome: earnedIncome(result),
    spouseItemizes: factValue(scenario, "filing_status.spouse_itemizes") === true,
    personalExemptions: personalExemptions(scenario),
    dependentExemptions: num(fields, `${FORM}.0.line.10_dependent_exemption_count`),
    hasLumpSumTax: files(result, "schedule-g-1"),
    otherTax: num(fields, `${FORM}.1.line.41_tax_amount`),
    jointCustody: household.jointCustodyHeadOfHousehold === true,
    dependentParent: household.dependentParent === true,
    seniorHead: household.seniorHeadOfHousehold === true,
    creditsOnScheduleP: files(result, "schedule-p-540nr"),
    creditsUsedBefore: sumOf(linesOf(result, "schedule-p-540nr"), SECTION_A_CREDITS),
    otherCredits: sumOf(fields, [
      `${FORM}.1.line.50_child_dependent_care_credit`,
      `${FORM}.2.line.58_credit_amount`,
      `${FORM}.2.line.59_credit_amount`,
      `${FORM}.2.line.60_schedule_p_credits`,
      `${FORM}.2.line.61_renters_credit`,
    ]),
    minimumTax: num(fields, `${FORM}.2.line.71_alternative_minimum_tax`),
    otherTaxesAndRecapture: num(fields, `${FORM}.2.line.73_other_taxes_credit_recapture`),
  };
}

/* === Known differences on a scenario === */

/*
 * rianna, Form 540NR line 39: $153 x 0.2843 = $43.4979, so $43 (§ 18623(a)(2) and (c)). The engine
 * rounds it to $43.50 first and prints $44. Lines 40, 42, 63 and 74 follow with $1. Pull request
 * #1176 fixes roundDollars. Remove this entry then: the sweep fails when an amount here changes or a
 * difference goes away, and every other line of the return stays checked.
 */
const KNOWN_ON_SCENARIOS: Record<string, Array<{ clause: string; law: number; engine: number }>> = {
  rianna: [
    { clause: "17055(a)/L39", law: 43, engine: 44 },
    { clause: "540NR/L40", law: 2981, engine: 2980 },
    { clause: "540NR/L42", law: 2981, engine: 2980 },
    { clause: "540NR/L63", law: 2981, engine: 2980 },
    { clause: "540NR/L74", law: 2981, engine: 2980 },
  ],
};

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const passing = new Map<string, [NonresidentFacts, Lines]>();
const knownSeen: string[] = [];
let checkedReturns = 0;

const reached = new Map<string, number>();
const count = (rule: string, isReached: boolean) =>
  reached.set(rule, (reached.get(rule) ?? 0) + (isReached ? 1 : 0));

function countRules(facts: NonresidentFacts, lines: Lines): void {
  const limited = lawAmount("Clause__17054__1__d__ExemptionCredits", facts) < Number(lines.line11);
  count("single", facts.status === "single");
  count("any other filing status", facts.status !== "single");
  count("tax table on line 31", lines.taxTableBox === true);
  count("rate schedule on line 31", lines.rateScheduleBox === true);
  count("itemized deductions on line 18", facts.itemizedDeductions === lines.line18);
  count("§ 17054.1, exemption credits limited", limited);
  count(
    "§ 17054.5, joint custody or dependent parent",
    facts.jointCustody || facts.dependentParent,
  );
  count("§ 17054.7, senior head of household", facts.seniorHead);
  count(
    "household credits on Schedule P (540NR)",
    facts.creditsOnScheduleP && Number(lines.line55) > 0,
  );
  count("minimum tax on line 71", facts.minimumTax > 0);
  count("other taxes on line 73", facts.otherTaxesAndRecapture > 0);
  count("tax over $1,000,000 on line 72", Number(lines.line72) > 0);
  count("the worksheet for dependents", facts.dependentOfAnother);
  count("a ratio of 1", lines.line38 === 10_000 || lines.partIVLine3 === 10_000);
  count("line 37 differs with the exact rate", exactRateDiffers(lines));
}

function exactRateDiffers(lines: Lines): boolean {
  const [income, tax, total] = [Number(lines.line35), Number(lines.line31), Number(lines.line19)];
  return total > 0 && Math.round((income * tax) / total) !== lines.line37;
}

/* The violations that no known difference explains. A listed difference that is gone is a failure. */
function unexplained(name: string, found: Violation[]): Violation[] {
  const known = KNOWN_ON_SCENARIOS[name] ?? [];
  const isSame = (one: (typeof known)[number], { clause, expected, actual }: Violation) =>
    one.clause === clause && one.law === expected && one.engine === actual;
  for (const one of known) {
    if (!found.some((violation) => isSame(one, violation)))
      tracker.recordFail(`${name}: the known difference at ${one.clause} changed or went away`);
    knownSeen.push(`${name} ${one.clause}: engine ${one.engine}, law ${one.law}`);
  }
  return found.filter((violation) => !known.some((one) => isSame(one, violation)));
}

/* Each amount from line 7 to line 74, and the lines of Schedule CA (540NR) that the module reads. */
const CHANGED_LINES = [
  ...Object.values(AMOUNT_LINES),
  ...PERSONAL_AMOUNTS,
  `${FORM}.0.line.10_dependent_exemption_count`,
  `${FORM}.1.line.41_tax_amount`,
  `${FORM}.1.line.50_child_dependent_care_credit`,
  `${FORM}.2.line.61_renters_credit`,
  `${FORM}.2.line.71_alternative_minimum_tax`,
  `${FORM}.2.line.73_other_taxes_credit_recapture`,
  `${SCHEDULE}.3.line.c27_subtractions`,
  `${SCHEDULE}.3.line.c27_additions`,
  `${SCHEDULE}.3.line.c27_ca_amounts`,
  `${SCHEDULE}.4.part3.29_itemized_after_agi_limit`,
];
const unnoticed = new Map<string, number>();

function sweepReturn(scenario: Scenario, result: Evaluated): void {
  if (!files(result, FORM)) return;
  const fields = { ...linesOf(result, FORM), ...linesOf(result, SCHEDULE) };
  const onForm = KEY_LINES.filter((fieldId) => fieldId.startsWith(FORM));
  const forms = [
    blankLines(result, FORM, onForm),
    blankLines(result, SCHEDULE, SCHEDULE_KEY_LINES),
  ];
  const blank = forms.flatMap((form) => form.blank);
  if (blank.length > 0) {
    const reason = forms.find((form) => form.blank.length > 0)?.reason;
    if (reason === undefined)
      tracker.recordFail(`${scenario.name}: blank with no reason: ${blank.join(", ")}`);
    else leftOut.push(`${scenario.name}: ${reason}`);
    return;
  }
  const facts = factsOf(scenario, result);
  const lines = linesOnReturn(fields);
  checkedReturns += 1;
  countRules(facts, lines);
  const found = check(facts, lines);
  const violations = unexplained(scenario.name, found);
  if (violations.length > 0)
    tracker.recordFail(`${scenario.name}: ${violations.map(describeViolation).join("; ")}`);
  else tracker.recordPass();
  if (found.length === 0) passing.set(scenario.name, [facts, lines]);
  const isNoticed = (changed: Evaluated) => {
    const changedFields = { ...linesOf(changed, FORM), ...linesOf(changed, SCHEDULE) };
    const now = check(factsOf(scenario, changed), linesOnReturn(changedFields));
    return now.length !== found.length || JSON.stringify(now) !== JSON.stringify(found);
  };
  for (const fieldId of unnoticedChanges(result, CHANGED_LINES, isNoticed))
    unnoticed.set(fieldId, (unnoticed.get(fieldId) ?? 0) + 1);
}

/* === The engine's functions on amounts that no scenario has === */

const STATUSES: FilingStatus[] = [
  "single",
  "married_filing_jointly",
  "married_filing_separately",
  "head_of_household",
  "qualifying_surviving_spouse",
];

const NO_FACTS: NonresidentFacts = {
  status: "single",
  federalAgi: 0,
  scheduleCaColumnB: 0,
  scheduleCaColumnC: 0,
  californiaAgi: 0,
  itemizedDeductions: 0,
  dependentOfAnother: false,
  earnedIncome: 0,
  spouseItemizes: false,
  personalExemptions: 1,
  dependentExemptions: 0,
  hasLumpSumTax: false,
  otherTax: 0,
  jointCustody: false,
  dependentParent: false,
  seniorHead: false,
  creditsOnScheduleP: false,
  creditsUsedBefore: 0,
  otherCredits: 0,
  minimumTax: 0,
  otherTaxesAndRecapture: 0,
};

const lawAmount = (clause: string, facts: Partial<NonresidentFacts>): number =>
  rules[clause](factsToDafny({ ...NO_FACTS, ...facts })).toNumber();

/* § 17054.1 on both sides of each step of the limit, for each filing status. */
function compareExemptionLimit(): number {
  let compared = 0;
  for (const status of STATUSES) {
    for (let federalAgi = 250_000; federalAgi <= 720_000; federalAgi += 401) {
      const [personalExemptions, dependentExemptions] = [2, 3];
      const engine = caExemptionCreditsAfterLimit({
        filingStatus: status,
        federalAgi,
        personalCount: personalExemptions,
        personalAmount: personalExemptions * 153,
        dependentCount: dependentExemptions,
        dependentAmount: dependentExemptions * 475,
      });
      const facts = { status, federalAgi, personalExemptions, dependentExemptions };
      const law = lawAmount("Clause__17054__1__d__ExemptionCredits", facts);
      compared += 1;
      if (engine !== law)
        tracker.recordFail(
          `exemption limit, ${status}, ${federalAgi}: engine ${engine}, law ${law}`,
        );
    }
  }
  return compared;
}

/* The standard deduction of a dependent of another, for each filing status. */
function compareDependentDeduction(): number {
  let compared = 0;
  for (const status of STATUSES) {
    for (let earned = 0; earned <= 12_000; earned += 150) {
      const engine = dependentStandardDeduction(earned, status);
      const facts = { status, dependentOfAnother: true, earnedIncome: earned };
      const law = lawAmount("Clause__540NR__Line18", facts);
      compared += 1;
      if (engine !== law)
        tracker.recordFail(`dependent's deduction, ${status}, ${earned}: ${engine}, law ${law}`);
    }
  }
  return compared;
}

/*
 * Appeal of Williams, 2023-OTA-041P, pages 3 and 4: the opinion's own 2016 amounts, on the module and
 * on the engine. (https://ota.ca.gov/wp-content/uploads/sites/54/2023/02/21047552-Williams-Opinion-112222wm-1.pdf)
 */
function williamsOpinion(): void {
  const FOUR_DIGITS = nonresident.RatioDigits.create_FourDigits();
  const law = (amount: number, part: number, whole: number): number =>
    rules.InTheRatio(int(amount), int(part), int(whole), FOUR_DIGITS).toNumber();
  const amounts = [
    ["deduction", 2613, law(4129, 75_581, 119_429), prorated(4129, caShare(75_581, 119_429))],
    ["tax", 5159, law(72_968, 8146, 115_300), prorated(72_968, caTaxRate(8146, 115_300))],
    ["exemption credit", 70, law(111, 72_968, 115_300), prorated(111, caShare(72_968, 115_300))],
  ] as const;
  for (const [what, opinion, module, engine] of amounts) {
    if (module === opinion && engine === opinion) tracker.recordPass();
    else tracker.recordFail(`Williams, ${what}: ${opinion}, module ${module}, engine ${engine}`);
  }
  console.log("Appeal of Williams: deduction $2,613, tax $5,159 and credit $70, module and engine");
}

/*
 * Schedule P (540NR), Part III: Section A comes before Section B1. With $1,639 on line 42 and $1,500
 * used by the child care credit on line 5, $139 is left for the credits on lines 12 to 14.
 */
function scheduleOrderExample(): void {
  const facts = {
    federalAgi: 55_706,
    californiaAgi: 55_706,
    personalExemptions: 0,
    jointCustody: true,
  };
  const onScheduleP = { ...facts, creditsOnScheduleP: true };
  const line42 = lawAmount("Clause__540NR__Line42", facts);
  const used = (creditsUsedBefore: number) =>
    lawAmount("Clause__17055__a__HouseholdCredits", { ...onScheduleP, creditsUsedBefore });
  const amounts = [used(0), used(line42 - 139), used(line42)];
  if (JSON.stringify(amounts) === JSON.stringify([Math.min(610, amounts[0]), 139, 0]))
    tracker.recordPass();
  else tracker.recordFail(`Schedule P (540NR) order: line 42 ${line42}, line 55 ${amounts}`);
  console.log(`Schedule P (540NR) order: line 42 ${line42}, line 55 ${amounts.join(", ")}`);
}

/* A made-up return for each known difference that no scenario reaches, with the engine's amount. */
interface KnownDifference {
  what: string;
  why: string;
  engine: () => number;
  law: () => number;
  amounts: [engine: number, law: number];
}

/*
 * California AGI $45,706 and a loss of $8,000 from another state: total taxable income is $32,000, and
 * California taxable income is $40,000, a ratio of 1.25. The joint custody credit is 30% of the tax on
 * $32,000 less one exemption credit.
 */
const LOSS_ELSEWHERE = { federalAgi: 37_706, californiaAgi: 45_706, jointCustody: true };
const engineLossElsewhere = (): number => {
  const credit = jointCustodyCredit(
    custodyWorksheetLine3(caTaxOnTaxableIncome(32_000, "single") ?? 0, 153, 0),
  );
  return proratedHouseholdCredits({ jointCustody: credit }, caShare(40_000, 32_000));
};

/*
 * § 17304: the ratio of Part IV, line 3, in ten-thousandths, and the deductions of line 4 in both
 * readings of the digits, by hand, for each pair of signs. The deductions are $5,706.
 */
const SIGNS: Array<[total: number, california: number, ratio: number, deductions: number]> = [
  [100_000, 50_000, 5000, 2853],
  [100_000, 200_000, 10_000, 5706],
  [100_000, -50_000, 0, 0],
  [1, 2_000_000, 10_000, 5706],
  [0, 2_000_000, 10_000, 5706],
  [0, -50_000, 0, 0],
  [-1, 2_000_000, 0, 0],
  [-100_000, 2_000_000, 0, 0],
  [-100_000, -50_000, 5000, 2853],
  [-100_000, -200_000, 10_000, 5706],
  [-100_000, 0, 0, 0],
];

function checkSignsOfTheRatio(): void {
  const { create_FourDigits, create_Exact } = nonresident.RatioDigits;
  console.log("§ 17304 for each pair of signs, with deductions of $5,706:");
  for (const [total, california, ratio, deductions] of SIGNS) {
    const share = rules.Clause__17304__Share(int(california), int(total));
    const allowed = [create_FourDigits(), create_Exact()].map((digits) =>
      rules.DeductionsInTheShare(int(5706), share, digits).toNumber(),
    );
    const facts = { federalAgi: total, californiaAgi: california };
    const [line3, line4] = ["DeductionRatio", "CaliforniaDeductions"].map((name) =>
      lawAmount(`Clause__17304__${name}`, facts),
    );
    const what = `total AGI ${total}, California AGI ${california}`;
    console.log(`  - ${what}: ratio ${line3}, deductions ${line4} (exact ratio: ${allowed[1]})`);
    if (line3 === ratio && [line4, ...allowed].every((amount) => amount === deductions))
      tracker.recordPass();
    else
      tracker.recordFail(
        `${what}: ${line3}, ${line4}, ${allowed}; by hand ${ratio}, ${deductions}`,
      );
  }
}

/* § 17048(b)(1): with Schedule G-1 the tax on $50,040 is $1,537 from the brackets, not $1,535. */
function lumpSumExample(): void {
  const facts = { federalAgi: 55_746, californiaAgi: 55_746 };
  const found = [false, true].map((hasLumpSumTax) => {
    const given = { ...facts, hasLumpSumTax };
    const isTable = rules.Clause__540NR__Line31__TaxTableBox(
      factsToDafny({ ...NO_FACTS, ...given }),
    );
    return `${isTable ? "table" : "brackets"} ${lawAmount("Clause__17041__b__2__TaxAsAResident", given)}`;
  });
  console.log(`Schedule G-1 on Form 540NR, total taxable income $50,040: ${found.join(", ")}`);
  if (found.join() === "table 1535,brackets 1537") tracker.recordPass();
  else tracker.recordFail(`Schedule G-1 on Form 540NR: ${found}`);
}

const LOSS_IN_BOTH = { federalAgi: -100_000, californiaAgi: -50_000 };
const NEGATIVE_TOTAL = { federalAgi: -100_000, californiaAgi: 2_000_000 };
const SENIOR = { status: "married_filing_separately", spouseItemizes: true, seniorHead: true };

const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    what: "line 55, joint custody credit, California taxable income $40,000 of a total of $32,000",
    why: "§ 17055(a) does not limit the ratio to 1. FTB Tax News, September/October 2002: only the credit's own limit applies ($610). The engine multiplies by line 54, which the form limits to 1.0000 (CA17055-RATIO-ABOVE-ONE, open for a tax professional)",
    engine: engineLossElsewhere,
    law: () => lawAmount("Clause__17055__a__HouseholdCredits", LOSS_ELSEWHERE),
    amounts: [147, 184],
  },
  {
    what: "line 53, senior head of household, separate return, spouse itemizes, AGI $98,000 with no deductions",
    why: "Stats. 1993, ch. 877, took the maximum out of § 17054.7. The engine takes the $1,860 of the worksheet (CA17054_7-SENIOR-MAXIMUM, open for a tax professional)",
    engine: () => seniorHouseholdCredit(98_000, 98_000),
    law: () => lawAmount("Clause__17054__7__SeniorCredit", { ...SENIOR, federalAgi: 98_000 }),
    amounts: [1860, 1960],
  },
  {
    what: "line 72, California AGI $2,000,000 and total AGI -$100,000",
    why: "An open question (CA17304-TOTAL-BELOW-ZERO), and not a sure error of the engine. The module follows Part IV line 3, 'If less than zero, enter -0-'. The engine allows the whole deduction (caShare in 540nr/lines.ts)",
    engine: () =>
      behavioralHealthServicesTax(
        californiaTaxableIncome(2_000_000, prorated(5706, caShare(2_000_000, -100_000))),
      ) ?? 0,
    law: () => lawAmount("Clause__17043__a__BehavioralHealthTax", NEGATIVE_TOTAL),
    amounts: [9943, 10_000],
  },
  {
    what: "Schedule CA (540NR) Part IV line 3, California AGI -$50,000 and total AGI -$100,000, in ten-thousandths",
    why: "The line divides column E by column D, which is .5000. The engine's caShare enters 0 when the total is not above 0. No tax changes: California taxable income is 0",
    engine: () => Math.round(caShare(-50_000, -100_000) * 10_000),
    law: () => lawAmount("Clause__17304__DeductionRatio", LOSS_IN_BOTH),
    amounts: [0, 5000],
  },
];

function reportKnownDifferences(): void {
  console.log("KNOWN DIFFERENCES between the engine and the law on scenarios:");
  for (const each of knownSeen) console.log(`  - ${each}`);
  console.log("KNOWN DIFFERENCES that no scenario reaches:");
  for (const { what, why, engine, law, amounts } of KNOWN_DIFFERENCES) {
    const found = [engine(), law()];
    console.log(`  - ${what}: engine ${found[0]}, law ${found[1]}. ${why}.`);
    if (found[0] !== amounts[0] || found[1] !== amounts[1])
      tracker.recordFail(`the known difference changed or went away: ${what} (${found})`);
  }
}

/* === Negative tests === */

function expectClause(what: string, found: Violation[], suffix: string): void {
  tracker.recordNeg(
    found.some(({ clause }) => clause.endsWith(suffix)),
    `${what}: no violation from a clause ending in ${suffix}`,
  );
}

const suffixOf = (name: string): string => {
  if (name === "partIIILine30") return "/Part III L30";
  if (name.startsWith("partIV")) return `/Part IV L${name.at(-1)}`;
  return name === "lines7to9" ? "/L7 to 9" : `/L${name.slice("line".length)}`;
};

/* Each checked line of a passing return, changed by 1,000 and by 1, then wrong facts. */
function negativeTests(name: string): void {
  const found = passing.get(name);
  if (found === undefined) {
    tracker.recordNeg(false, `${name}, the sample for the negative tests, did not pass`);
    return;
  }
  const [facts, lines] = found;
  for (const key of SNAPSHOT_ORDER.filter((name) => !name.endsWith("Box"))) {
    for (const change of [1000, 1]) {
      const wrong = { ...lines, [key]: Number(lines[key]) + change };
      expectClause(`${name} ${key} + ${change}`, check(facts, wrong), suffixOf(key));
    }
  }
  const boxes = { ...lines, taxTableBox: !lines.taxTableBox, rateScheduleBox: lines.taxTableBox };
  expectClause(`${name} method box`, check(facts, boxes), "/L31 Tax Table");
  expectClause(`${name} schedule box`, check(facts, boxes), "/L31 Tax Rate Schedule");
  const wrongFacts: Array<[Partial<NonresidentFacts>, string]> = [
    [{ californiaAgi: facts.californiaAgi + 1000 }, "/L35"],
    [{ federalAgi: facts.federalAgi + 1000 }, "/L13"],
    [{ scheduleCaColumnB: facts.scheduleCaColumnB + 1000 }, "/L14"],
    [{ status: "head_of_household" }, "/L31"],
    [{ personalExemptions: facts.personalExemptions + 1 }, "/L39"],
    [{ jointCustody: !facts.jointCustody }, "/L55"],
    [{ minimumTax: facts.minimumTax + 1000 }, "/L74"],
    [{ otherTaxesAndRecapture: facts.otherTaxesAndRecapture + 1000 }, "/L74"],
    [{ dependentExemptions: -1 }, "/facts"],
    [{ otherCredits: -1 }, "/facts"],
  ];
  if (lines.taxTableBox === true) wrongFacts.push([{ hasLumpSumTax: true }, "/L31 Tax Table"]);
  for (const [change, suffix] of wrongFacts)
    expectClause(`${name} ${Object.keys(change)}`, check({ ...facts, ...change }, lines), suffix);
}

async function main(): Promise<void> {
  const total = await forEachReturn([FORM], tracker, leftOut, sweepReturn);
  console.log(`2025 scenarios: ${total}`);
  console.log(
    `Returns with Form 540NR checked, ${SNAPSHOT_ORDER.length} answers each: ${checkedReturns}`,
  );
  console.log("Checked returns that reach each rule (0: only the comparisons below reach it):");
  for (const [rule, found] of reached) console.log(`  ${String(found).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log(
    "Lines where $1,000 more passes, and on how many returns (inputs that nothing repeats):",
  );
  for (const [fieldId, found] of unnoticed)
    console.log(`  ${String(found).padStart(4)}  ${fieldId}`);
  scheduleOrderExample();
  console.log(`Exemption credits after the AGI limit: ${compareExemptionLimit()} returns compared`);
  console.log(`Standard deduction of a dependent: ${compareDependentDeduction()} returns compared`);
  williamsOpinion();
  checkSignsOfTheRatio();
  lumpSumExample();
  reportKnownDifferences();
  for (const name of ["malind", "pevin"]) negativeTests(name);
  tracker.finish("CA-17041-NR");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
