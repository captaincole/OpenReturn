/*
 * Runs the section 36B module (Form 8962) on every 2025 scenario, on changed copies of one scenario,
 * and on the worked examples of the regulations and of Pub. 974.
 *
 * Every scenario is figured as a whole return. One with Form 8962 is checked line by line: lines 1 to
 * 10, every column of line 11 or of lines 12 to 23, lines 24 to 29, Schedule 3 line 9 and Schedule 2
 * line 1a. One without it must show no credit and no repayment on those two schedules.
 *
 * Only one scenario files Form 8962 (tcb-us-007), and it may not take the credit. So the sweep also
 * figures copies of it through the engine, with the Form 1095-A, the income or an answer changed.
 *
 * Where each `Facts` field comes from:
 *   - Facts and decisions of the scenario: the filing status, the exception for a separate return, who
 *     can be claimed, the dependents, the regions (home, each Form 1095-A, the stated state), and the
 *     months: enrollment, premiums, benchmark premium, advance payments, employer arrangement.
 *   - Engine lines that belong to other sections: Form 1040 lines 11a (section 62), 2a (section 103)
 *     and 6a and 6b (section 86). Only line 6b has a module that checks it, so a wrong line 11a, 2a or
 *     6a passes here.
 *   - Constants:
 *       An alien without Medicaid (no), the Exchange's estimate (no), a dependent's income and a child
 *       on Form 8814 (none), the section 911 amounts (0). The engine reports a gap on a return with a
 *       dependent, with Form 2555, or with income below 100 percent of the poverty line, so these never
 *       hide a difference.
 *       Refunded or unpaid premiums (none), a month in which the issuer gave no coverage (none), people
 *       not lawfully present (none). The engine does not ask, so a return with one passes here.
 *       Other coverage (none). The engine asks only for its effect: see the intake gap that the sweep
 *       prints.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import type {
  MarketplaceCoverageAmounts,
  MarketplaceCoverageFactValue,
  QsehraMonth,
} from "../../../../engine/src/facts/index.js";
import factsMod from "../../../../engine/src/facts/index.js";
import coreMod from "../../../../engine/src/federal/8962/core.js";
import engineMod from "../../../../engine/src/index.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { savedEngineResult } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const {
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_HEALTH_COVERAGE_KEYS,
  CHILD_UNEARNED_INCOME_KEYS,
  CLEAN_VEHICLE_KEYS,
  EIC_KEYS,
  PREMIUM_TAX_CREDIT_KEYS,
  STUDENT_LOAN_KEYS,
  getDependentFacts,
  getMarketplaceCoverageFacts,
  isMarketplaceCoverageFactKey,
  isW2FactKey,
  makeInterestFactKey,
  makeMarketplaceCoverageFactKey,
  makeSocialSecurityFactKey,
  readQsehraMonths,
  rowShowsCoverage,
} = factsMod as typeof import("../../../../engine/src/facts/index.js");
const { applicableFigure2025, repaymentCap2025 } =
  coreMod as typeof import("../../../../engine/src/federal/8962/core.js");
const { evaluateScenario } = engineMod as typeof import("../../../../engine/src/index.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Evaluated = ReturnType<typeof evaluateScenario>;
type FactRow = Scenario["facts"][number];
type DecisionRow = Scenario["decisions"][number];

const TAX_YEAR = 2025;
const FORM = "form-8962";
const MONTH_NUMBERS = Array.from({ length: 12 }, (_unused, index) => index + 1);

const here = dirname(fileURLToPath(import.meta.url));
const { M, TaxCore, _dafny, BigNumber } = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8")}
  ;({ M: IRC__036B__PremiumTaxCredit, TaxCore, _dafny, BigNumber })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const clauses = M.__default;

/* === Facts as plain values, amounts in dollars, then as the module's datatypes === */

type Status = "Single" | "MFJ" | "MFS" | "HOH" | "QSS";
type Region = "Contiguous48" | "Alaska" | "Hawaii";

interface Arrangement {
  permittedBenefit: number;
  selfOnlyPermittedBenefit: number;
  selfOnlyBenchmarkPremium: number;
}

interface MonthFacts {
  enrollment: "FromTheFirst" | "OnAnEventDate" | "LaterInTheMonth" | "NotEnrolled";
  eligibleForOtherCoverage: boolean;
  enrollmentPremiums: number[];
  premiumRefunded: number;
  premiumUnpaid: number;
  paidEnoughToKeepCoverage: boolean;
  benchmarkPremium: number;
  advancePayments: number[];
  coverageNotProvided: boolean;
  premiumNotLawfullyPresent: number;
  benchmarkPremiumOfAll?: number;
  arrangement?: Arrangement;
}

interface ElectedChild {
  interestAndDividends: number;
  taxExemptInterest: number;
  nontaxableSocialSecurity: number;
}

interface CreditFacts {
  filingStatus: Status;
  abuseOrAbandonment: boolean;
  taxpayerClaimable: boolean;
  spouseClaimable: boolean;
  claimedDependents: number;
  residences: Region[];
  adjustedGrossIncome: number;
  foreignIncomeExcluded: number;
  foreignDeductionsDenied: number;
  foreignHousingDeduction: number;
  taxExemptInterest: number;
  socialSecurityBenefits: number;
  taxableSocialSecurity: number;
  dependentsIncome: number;
  electedChildren: ElectedChild[];
  taxpayerAlienWithoutMedicaid: boolean;
  memberAlienWithoutMedicaid: boolean;
  exchangeEstimatedPovertyLine: boolean;
  disregardedTheFacts: boolean;
  months: MonthFacts[];
}

const NO_COVERAGE: MonthFacts = {
  enrollment: "NotEnrolled",
  eligibleForOtherCoverage: false,
  enrollmentPremiums: [],
  premiumRefunded: 0,
  premiumUnpaid: 0,
  paidEnoughToKeepCoverage: false,
  benchmarkPremium: 0,
  advancePayments: [],
  coverageNotProvided: false,
  premiumNotLawfullyPresent: 0,
};

const month = (premium: number, benchmark: number, advance = 0): MonthFacts => ({
  ...NO_COVERAGE,
  enrollment: "FromTheFirst",
  enrollmentPremiums: [premium],
  benchmarkPremium: benchmark,
  advancePayments: [advance],
});

const times = (count: number, each: MonthFacts): MonthFacts[] =>
  Array.from({ length: count }, () => each);

const NOBODY: CreditFacts = {
  filingStatus: "Single",
  abuseOrAbandonment: false,
  taxpayerClaimable: false,
  spouseClaimable: false,
  claimedDependents: 0,
  residences: ["Contiguous48"],
  adjustedGrossIncome: 0,
  foreignIncomeExcluded: 0,
  foreignDeductionsDenied: 0,
  foreignHousingDeduction: 0,
  taxExemptInterest: 0,
  socialSecurityBenefits: 0,
  taxableSocialSecurity: 0,
  dependentsIncome: 0,
  electedChildren: [],
  taxpayerAlienWithoutMedicaid: false,
  memberAlienWithoutMedicaid: false,
  exchangeEstimatedPovertyLine: false,
  disregardedTheFacts: false,
  months: times(12, NO_COVERAGE),
};

const int = (value: number) => new BigNumber(value);
const cents = (dollars: number) => int(Math.round(dollars * 100));
const seq = (items: unknown[]) => _dafny.Seq.of(...items);

const arrangementOf = (value: Arrangement | undefined) =>
  value === undefined
    ? M.Arrangement.create_NoArrangement()
    : M.Arrangement.create_Provided(
        cents(value.permittedBenefit),
        cents(value.selfOnlyPermittedBenefit),
        cents(value.selfOnlyBenchmarkPremium),
      );

const monthOf = (value: MonthFacts) =>
  M.Month.create_Month(
    M.Enrollment[`create_${value.enrollment}`](),
    value.eligibleForOtherCoverage,
    seq(value.enrollmentPremiums.map(cents)),
    cents(value.premiumRefunded),
    cents(value.premiumUnpaid),
    value.paidEnoughToKeepCoverage,
    cents(value.benchmarkPremium),
    seq(value.advancePayments.map(cents)),
    value.coverageNotProvided,
    cents(value.premiumNotLawfullyPresent),
    cents(value.benchmarkPremiumOfAll ?? value.benchmarkPremium),
    arrangementOf(value.arrangement),
  );

const factsOf = (value: CreditFacts) =>
  M.Facts.create_Facts(
    TaxCore.FilingStatus[`create_${value.filingStatus}`](),
    value.abuseOrAbandonment,
    value.taxpayerClaimable,
    value.spouseClaimable,
    int(value.claimedDependents),
    seq(value.residences.map((region) => M.PovertyRegion[`create_${region}`]())),
    int(value.adjustedGrossIncome),
    int(value.foreignIncomeExcluded),
    int(value.foreignDeductionsDenied),
    int(value.foreignHousingDeduction),
    int(value.taxExemptInterest),
    int(value.socialSecurityBenefits),
    int(value.taxableSocialSecurity),
    int(value.dependentsIncome),
    seq(
      value.electedChildren.map((child) =>
        M.ElectedChild.create_ElectedChild(
          int(child.interestAndDividends),
          int(child.taxExemptInterest),
          int(child.nontaxableSocialSecurity),
        ),
      ),
    ),
    value.taxpayerAlienWithoutMedicaid,
    value.memberAlienWithoutMedicaid,
    value.exchangeEstimatedPovertyLine,
    value.disregardedTheFacts,
    seq(value.months.map(monthOf)),
  );

/* === The lines of the return === */

interface Row {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/* The boxes of the form, in the order of the module's CheckBoxes. */
const BOXES = [
  ["separateReturnException", "0.header.a_mfs_exception", "/Item A"],
  ["alaska", "0.line.4_alaska", "/L4a"],
  ["hawaii", "0.line.4_hawaii", "/L4b"],
  ["other48States", "0.line.4_other_48_states_dc", "/L4c"],
  ["allocatesYes", "0.line.9_allocate_or_alt_calc_yes", "/L9 Yes"],
  ["allocatesNo", "0.line.9_allocate_or_alt_calc_no", "/L9 No"],
  ["annualYes", "0.line.10_use_annual_calc_yes", "/L10 Yes"],
  ["annualNo", "0.line.10_use_annual_calc_no", "/L10 No"],
] as const;
type Boxes = Record<(typeof BOXES)[number][0], boolean>;

interface Lines {
  familySize: number;
  modifiedAgi: number;
  dependentsIncome: number;
  householdIncome: number;
  povertyLine: number;
  incomePercent: number;
  applicableFigure: number;
  annualContribution: number;
  monthlyContribution: number;
  boxes: Boxes;
  rows: Row[];
  totalCredit: number;
  advancePayments: number;
  netCredit: number;
  excessAdvance: number;
  repaymentLimit: number;
  repayment: number;
  creditOnReturn: number;
  taxIncrease: number;
}

const snapshotOf = (lines: Lines) =>
  M.ReturnSnapshot.create_ReturnSnapshot(
    int(lines.familySize),
    int(lines.modifiedAgi),
    int(lines.dependentsIncome),
    int(lines.householdIncome),
    int(lines.povertyLine),
    int(lines.incomePercent),
    int(lines.applicableFigure),
    int(lines.annualContribution),
    int(lines.monthlyContribution),
    M.CheckBoxes.create_CheckBoxes(...BOXES.map(([name]) => lines.boxes[name])),
    seq(
      lines.rows.map(({ a, b, c, d, e, f }) =>
        M.Row.create_Row(int(a), int(b), int(c), int(d), int(e), int(f)),
      ),
    ),
    int(lines.totalCredit),
    int(lines.advancePayments),
    int(lines.netCredit),
    int(lines.excessAdvance),
    int(lines.repaymentLimit),
    int(lines.repayment),
    int(lines.creditOnReturn),
    int(lines.taxIncrease),
  );

interface Violation {
  clause: string;
  text: string;
}

function check(facts: CreditFacts, lines: Lines): Violation[] {
  const compiled = factsOf(facts);
  const found = clauses.Check__IRC__036B(compiled, snapshotOf(lines));
  return Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    const clause: string = each.dtor_clause.toVerbatimString(false);
    return {
      clause,
      text: `${clause}: statute ${each.dtor_expected.toString()}, return ${each.dtor_actual.toString()}`,
    };
  });
}

/* === Reading a figured return === */

function files(result: Evaluated, formId: string): boolean {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
}

function lineValue(result: Evaluated, formId: string, suffix: string): unknown {
  const fieldId = `${formId}.${suffix}`;
  assertCatalogFieldId(fieldId);
  if (formId !== "form-1040" && !files(result, formId)) return undefined;
  const found = result.forms.get(formId)?.fields.find((field) => field.fieldId === fieldId)?.result;
  return found?.ok ? found.value : undefined;
}

function amount(result: Evaluated, formId: string, suffix: string): number {
  const value = lineValue(result, formId, suffix);
  return typeof value === "number" ? value : 0;
}

const on8962 = (result: Evaluated, suffix: string) => amount(result, FORM, `0.line.${suffix}`);

const rowOf = (result: Evaluated, line: number): Row => ({
  a: on8962(result, `${line}_col_a`),
  b: on8962(result, `${line}_col_b`),
  c: on8962(result, `${line}_col_c`),
  d: on8962(result, `${line}_col_d`),
  e: on8962(result, `${line}_col_e`),
  f: on8962(result, `${line}_col_f`),
});

function linesOf(result: Evaluated): Lines {
  const boxes = Object.fromEntries(
    BOXES.map(([name, suffix]) => [name, lineValue(result, FORM, suffix) === true]),
  ) as Boxes;
  const figure = lineValue(result, FORM, "0.line.7_applicable_figure");
  return {
    familySize: on8962(result, "1_tax_family_size"),
    modifiedAgi: on8962(result, "2a_modified_agi"),
    dependentsIncome: on8962(result, "2b_dependents_modified_agi"),
    householdIncome: on8962(result, "3_household_income"),
    povertyLine: on8962(result, "4_federal_poverty_line"),
    incomePercent: on8962(result, "5_household_income_percent_fpl"),
    applicableFigure: typeof figure === "string" ? Math.round(Number(figure) * 10000) : 0,
    annualContribution: on8962(result, "8a_annual_contribution_amount"),
    monthlyContribution: on8962(result, "8b_monthly_contribution_amount"),
    boxes,
    rows: boxes.annualYes
      ? [rowOf(result, 11)]
      : MONTH_NUMBERS.map((number) => rowOf(result, 11 + number)),
    totalCredit: on8962(result, "24_total_ptc"),
    advancePayments: on8962(result, "25_advance_payment_ptc"),
    netCredit: on8962(result, "26_net_ptc"),
    excessAdvance: on8962(result, "27_excess_advance_ptc"),
    repaymentLimit: on8962(result, "28_repayment_limitation"),
    repayment: on8962(result, "29_excess_advance_ptc_repayment"),
    creditOnReturn: amount(result, "schedule-3", "0.line.9"),
    taxIncrease: amount(result, "schedule-2", "0.line.1a_excess_aptc_repayment"),
  };
}

/* === Facts from the scenario === */

const factValue = (facts: readonly FactRow[], key: string): unknown =>
  facts.find((fact) => fact.key === key)?.value;

const regionOf = (state: string): Region =>
  state === "AK" ? "Alaska" : state === "HI" ? "Hawaii" : "Contiguous48";

function residencesOf(facts: readonly FactRow[], statements: MarketplaceCoverageFactValue[]) {
  const states = [
    factValue(facts, "identity.address.state"),
    factValue(facts, PREMIUM_TAX_CREDIT_KEYS.povertyLineState),
    ...statements.map(({ address }) => address?.state),
  ];
  return states.filter((state): state is string => typeof state === "string").map(regionOf);
}

/* The first day that a statement shows coverage: its covered people, else the policy. MM/DD/YYYY. */
function startsAfterTheFirst(statement: MarketplaceCoverageFactValue, number: number): boolean {
  const people = statement.coveredIndividuals.map(({ startDate }) => startDate);
  const dates = people.some(Boolean) ? people : [statement.policyStartDate];
  const starts = dates
    .filter((date): date is string => date !== undefined)
    .map((date) => Date.parse(date));
  const first = Date.parse(`${number}/1/${TAX_YEAR}`);
  return starts.length > 0 && starts.every((start) => start > first);
}

function enrollmentOf(
  covering: MarketplaceCoverageFactValue[],
  number: number,
  onEventDate: unknown,
): MonthFacts["enrollment"] {
  if (covering.length === 0) return "NotEnrolled";
  if (!covering.every((statement) => startsAfterTheFirst(statement, number))) return "FromTheFirst";
  return onEventDate === true ? "OnAnEventDate" : "LaterInTheMonth";
}

function monthsOf(facts: readonly FactRow[], statements: MarketplaceCoverageFactValue[]) {
  const stated = factValue(facts, PREMIUM_TAX_CREDIT_KEYS.applicableSlcspMonthly);
  const arrangements = readQsehraMonths(factValue(facts, PREMIUM_TAX_CREDIT_KEYS.qsehra)) ?? [];
  const onEventDate = factValue(facts, PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate);
  return MONTH_NUMBERS.map((number): MonthFacts => {
    const rows = statements.map(({ months }) => months[number - 1] ?? {});
    const covering = statements.filter(({ months }) => rowShowsCoverage(months[number - 1]));
    const lookedUp = Array.isArray(stated) ? (stated[number - 1] as unknown) : undefined;
    const arrangement = arrangements.find((each) => each.month === number);
    return {
      ...NO_COVERAGE,
      enrollment: enrollmentOf(covering, number, onEventDate),
      enrollmentPremiums: rows.map(({ enrollmentPremium }) => enrollmentPremium ?? 0),
      benchmarkPremium:
        typeof lookedUp === "number"
          ? lookedUp
          : (covering[0]?.months[number - 1]?.slcspPremium ?? 0),
      advancePayments: rows.map(({ advancePayment }) => advancePayment ?? 0),
      ...(arrangement === undefined
        ? {}
        : {
            arrangement: {
              permittedBenefit: arrangement.permittedBenefit,
              selfOnlyPermittedBenefit: arrangement.selfOnlyPermittedBenefit,
              selfOnlyBenchmarkPremium: arrangement.selfOnlySlcspPremium,
            },
          }),
    };
  });
}

const STATUS_NAMES: Record<string, Status> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

const CLAIMABLE_KEYS = [
  CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer,
  CHILD_UNEARNED_INCOME_KEYS.claimableAsDependent,
  CLEAN_VEHICLE_KEYS.claimableAsDependent,
  CA_HEALTH_COVERAGE_KEYS.claimableAsDependent,
];

const CLAIMABLE_NOT_JOINT_KEYS = [
  EIC_KEYS.claimableAsDependent,
  STUDENT_LOAN_KEYS.claimedAsDependent,
];

interface Rows {
  facts: readonly FactRow[];
  decisions: readonly DecisionRow[];
}

function factsFrom({ facts, decisions }: Rows, result: Evaluated): CreditFacts {
  const status = decisions.find(
    ({ decisionKey }) => decisionKey === "decisions.scope.filing_status",
  )?.decision;
  const filingStatus = STATUS_NAMES[String(status)];
  if (filingStatus === undefined) throw new Error(`unknown filing status ${String(status)}`);
  const claimable = filingStatus === "MFJ" ? [] : CLAIMABLE_NOT_JOINT_KEYS;
  const statements = getMarketplaceCoverageFacts(facts).map(({ value }) => value);
  return {
    ...NOBODY,
    filingStatus,
    abuseOrAbandonment: factValue(facts, PREMIUM_TAX_CREDIT_KEYS.mfsException) === true,
    taxpayerClaimable: [...CLAIMABLE_KEYS, ...claimable].some(
      (key) => factValue(facts, key) === true,
    ),
    spouseClaimable: factValue(facts, CA_DEPENDENT_OF_ANOTHER_KEYS.spouse) === true,
    claimedDependents: getDependentFacts([...facts]).length,
    residences: residencesOf(facts, statements),
    adjustedGrossIncome: amount(result, "form-1040", "line.11a"),
    taxExemptInterest: amount(result, "form-1040", "line.2a"),
    socialSecurityBenefits: amount(result, "form-1040", "line.6a"),
    taxableSocialSecurity: amount(result, "form-1040", "line.6b"),
    months: monthsOf(facts, statements),
  };
}

/* === Checking one return === */

/* A filed form prints these, and one of lines 26 and 27. */
const KEY_LINES = [
  "1_tax_family_size",
  "2a_modified_agi",
  "3_household_income",
  "4_federal_poverty_line",
  "5_household_income_percent_fpl",
  "24_total_ptc",
  "25_advance_payment_ptc",
];

const isBlank = (result: Evaluated, name: string) =>
  lineValue(result, FORM, `0.line.${name}`) === undefined;

/* Undefined when every key line holds a value. "" when one is blank and the engine gives no reason. */
function whyBlank(result: Evaluated): string | undefined {
  const blank = KEY_LINES.filter((name) => isBlank(result, name));
  const reconciled = ["26_net_ptc", "27_excess_advance_ptc"].some((name) => !isBlank(result, name));
  if (blank.length === 0 && reconciled) return undefined;
  const form = result.forms.get(FORM);
  for (const { fieldId, result: found } of form?.fields ?? []) {
    if (found === undefined || found.ok) continue;
    if ("unsupported" in found && found.unsupported === true)
      return `engine gap at ${fieldId}: ${found.reason}`;
    if (found.behindGap !== undefined)
      return `behind the engine gap at ${found.behindGap.fieldId}: ${found.behindGap.reason}`;
  }
  const waiting = [...result.forms.values()].flatMap((each) =>
    files(result, each.formId) ? each.missingInputs : [],
  );
  return waiting.length > 0 ? `the engine waits for ${waiting.join(", ")}` : "";
}

interface Checked {
  name: string;
  facts: CreditFacts;
  lines: Lines;
}

type Outcome = Checked | { leftOut: string } | { failed: string };

const figure = ({ facts, decisions }: Rows): Evaluated =>
  savedEngineResult("evaluateScenario", { taxYear: TAX_YEAR, facts, decisions }, () => {
    const { ctx, ...result } = evaluateScenario({
      filing: { id: "sweep-036b", taxYear: TAX_YEAR },
      facts: [...facts],
      decisions: [...decisions],
    });
    void ctx;
    return result as Evaluated;
  });

function checkReturn(name: string, rows: Rows, result: Evaluated): Outcome {
  const reason = whyBlank(result);
  if (reason === "") return { failed: "a key line is blank, and the engine gives no reason" };
  if (reason !== undefined) return { leftOut: reason };
  const facts = factsFrom(rows, result);
  const lines = linesOf(result);
  const violations = check(facts, lines);
  if (violations.length > 0) return { failed: violations.map(({ text }) => text).join("; ") };
  return { name, facts, lines };
}

/* No Form 8962: no credit, no repayment, and no advance payment that the return should reconcile. */
function noFormProblem(rows: Rows, result: Evaluated): string | undefined {
  const credit = amount(result, "schedule-3", "0.line.9");
  const repayment = amount(result, "schedule-2", "0.line.1a_excess_aptc_repayment");
  if (credit !== 0 || repayment !== 0) return `credit ${credit}, repayment ${repayment}`;
  if (getMarketplaceCoverageFacts(rows.facts).length > 0) return "a Form 1095-A, and no Form 8962";
  return undefined;
}

/* === Changed copies of tcb-us-007 === */

interface Change {
  status?: string;
  exception?: boolean;
  wages?: number;
  pattern?: MarketplaceCoverageAmounts[];
  secondPolicy?: MarketplaceCoverageAmounts[];
  startDate?: string;
  onEventDate?: boolean;
  lookedUp?: Array<number | undefined>;
  arrangement?: QsehraMonth[];
  state?: string;
  policyState?: string;
  taxExemptInterest?: number;
  socialSecurity?: number;
  businessLoss?: number;
  spouseClaimable?: boolean;
}

const KEPT_KEYS = new Set<string>([
  PREMIUM_TAX_CREDIT_KEYS.allocatesPolicyOrMarriageCalc,
  PREMIUM_TAX_CREDIT_KEYS.mfsException,
]);

/* The person, the job and the policy; no business, no sale and no loss carryover. */
const keeps = (key: string): boolean =>
  key.startsWith("identity.") ||
  key.startsWith("filing_status.") ||
  isW2FactKey(key) ||
  isMarketplaceCoverageFactKey(key) ||
  KEPT_KEYS.has(key);

const annualTotals = (months: MarketplaceCoverageAmounts[]): MarketplaceCoverageAmounts => {
  const total = (name: keyof MarketplaceCoverageAmounts) =>
    Math.round(months.reduce((sum, row) => sum + (row[name] ?? 0), 0) * 100) / 100;
  return {
    enrollmentPremium: total("enrollmentPremium"),
    slcspPremium: total("slcspPremium"),
    advancePayment: total("advancePayment"),
  };
};

const statementWith = (
  value: MarketplaceCoverageFactValue,
  change: Change,
  months: MarketplaceCoverageAmounts[],
): MarketplaceCoverageFactValue => ({
  ...value,
  months,
  annualTotals: annualTotals(months),
  ...(change.policyState && value.address
    ? { address: { ...value.address, state: change.policyState } }
    : {}),
  ...(change.startDate
    ? {
        policyStartDate: change.startDate,
        coveredIndividuals: value.coveredIndividuals.map((person) => ({
          ...person,
          startDate: change.startDate,
        })),
      }
    : {}),
});

function addedFacts(change: Change, statement: MarketplaceCoverageFactValue) {
  const added: Array<[category: string, key: string, value: unknown]> = [];
  const health = (key: string, value: unknown) => added.push(["health_coverage", key, value]);
  if (change.secondPolicy)
    health(
      makeMarketplaceCoverageFactKey("ffm", "second"),
      statementWith({ ...statement, policyNumber: "second" }, change, change.secondPolicy),
    );
  if (change.onEventDate !== undefined)
    health(PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate, change.onEventDate);
  if (change.lookedUp) health(PREMIUM_TAX_CREDIT_KEYS.applicableSlcspMonthly, change.lookedUp);
  if (change.arrangement) health(PREMIUM_TAX_CREDIT_KEYS.qsehra, change.arrangement);
  added.push(["identity", CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, false]);
  if (change.spouseClaimable) added.push(["identity", CA_DEPENDENT_OF_ANOTHER_KEYS.spouse, true]);
  if (change.taxExemptInterest)
    added.push([
      "investment_income",
      makeInterestFactKey("bonds"),
      { payerName: "City bonds", box8: change.taxExemptInterest },
    ]);
  if (change.socialSecurity)
    added.push([
      "retirement",
      makeSocialSecurityFactKey("ssa"),
      { payerName: "SSA", box3: change.socialSecurity, box5: change.socialSecurity },
    ]);
  return added;
}

const DROPPED_DECISIONS = /^decisions\.(form_8949|scope\.must_file_(8949|schedule_d)$)/;

function changedCopy(base: Scenario, change: Change): Rows {
  const wages = change.wages ?? 36_000;
  const statement = getMarketplaceCoverageFacts(base.facts)[0]!.value;
  const rewrite = (row: FactRow): FactRow => {
    if (isW2FactKey(row.key)) {
      const box12 = change.arrangement
        ? [
            {
              code: "FF",
              amount: change.arrangement.reduce((sum, each) => sum + each.permittedBenefit, 0),
            },
          ]
        : [];
      const wageBoxes = { box1: wages, box2: 0, box3: wages, box5: wages, box12 };
      return { ...row, value: { ...(row.value as object), ...wageBoxes } };
    }
    if (isMarketplaceCoverageFactKey(row.key))
      return {
        ...row,
        value: statementWith(statement, change, change.pattern ?? statement.months),
      };
    if (row.key === PREMIUM_TAX_CREDIT_KEYS.mfsException)
      return { ...row, value: change.exception ?? false };
    if (row.key === "identity.address.state" && change.state)
      return { ...row, value: change.state };
    return row;
  };
  const kept = base.facts.filter(
    ({ key }) => keeps(key) || (change.businessLoss !== undefined && key.startsWith("business.")),
  );
  const withLoss = kept.map((row) =>
    row.key.startsWith("business.")
      ? {
          ...row,
          value: {
            ...(row.value as object),
            grossReceipts: 0,
            expenses: { supplies: change.businessLoss },
            allInvestmentAtRisk: true,
            otherExpenses: [],
          },
        }
      : row,
  );
  const template = base.facts[0]!;
  const facts = [
    ...withLoss.map(rewrite),
    ...addedFacts(change, statement).map(([category, key, value]) => ({
      ...template,
      id: `added-${key}`,
      category,
      key,
      value,
    })),
  ];
  const status = change.status ?? "single";
  const decisions = base.decisions
    .filter(({ decisionKey }) => !DROPPED_DECISIONS.test(decisionKey))
    .map((row) => {
      if (row.decisionKey === "decisions.scope.filing_status") return { ...row, decision: status };
      if (row.decisionKey === "decisions.scope.has_reportable_sales")
        return { ...row, decision: false };
      return row;
    });
  return { facts, decisions };
}

const amounts = (
  enrollmentPremium: number,
  slcspPremium: number,
  advancePayment: number,
): MarketplaceCoverageAmounts => ({ enrollmentPremium, slcspPremium, advancePayment });

const months = (count: number, row: MarketplaceCoverageAmounts): MarketplaceCoverageAmounts[] =>
  Array.from({ length: count }, () => row);

const arrangementMonths = (
  numbers: number[],
  permittedBenefit: number,
  selfOnlyPermittedBenefit: number,
  selfOnlySlcspPremium: number,
): QsehraMonth[] =>
  numbers.map((number) => ({
    month: number,
    permittedBenefit,
    selfOnlyPermittedBenefit,
    selfOnlySlcspPremium,
  }));

const HALF_YEAR_CHANGE = [
  ...months(6, amounts(300, 500, 200)),
  ...months(6, amounts(700, 500, 200)),
];

const CHANGES: ReadonlyArray<[name: string, change: Change]> = [
  ["premium $300, then $700 from July", { pattern: HALF_YEAR_CHANGE }],
  [
    "coverage from March, with cents",
    { pattern: [{}, {}, ...months(10, amounts(612.37, 587.49, 455.55))] },
  ],
  [
    "benchmark premium $700, then $400 from August",
    { pattern: [...months(7, amounts(650, 700, 500)), ...months(5, amounts(650, 400, 250))] },
  ],
  [
    "the same amounts with cents all year",
    { pattern: months(12, amounts(612.37, 587.49, 455.55)) },
  ],
  [
    "a month with an advance payment and no premium",
    { pattern: [...months(11, amounts(650, 700, 500)), { advancePayment: 500 }] },
  ],
  [
    "two policies, with the benchmark premium looked up",
    {
      pattern: months(12, amounts(300, 700, 250)),
      secondPolicy: months(12, amounts(280, 700, 250)),
      lookedUp: Array.from({ length: 12 }, () => 700),
    },
  ],
  [
    "no advance payment in the second half, benchmark premium looked up",
    {
      pattern: [...months(6, amounts(650, 700, 500)), ...months(6, amounts(650, 700, 0))],
      lookedUp: Array.from({ length: 12 }, (_unused, index) => (index < 6 ? undefined : 690)),
    },
  ],
  [
    "other coverage from July, stated as a benchmark premium of 0",
    { lookedUp: Array.from({ length: 12 }, (_unused, index) => (index < 6 ? undefined : 0)) },
  ],
  [
    "coverage from May 14, a birth",
    {
      pattern: [{}, {}, {}, {}, ...months(8, amounts(650, 700, 500))],
      startDate: "05/14/2025",
      onEventDate: true,
    },
  ],
  [
    "coverage from May 14, no event",
    {
      pattern: [{}, {}, {}, {}, ...months(8, amounts(650, 700, 500))],
      startDate: "05/14/2025",
      onEventDate: false,
    },
  ],
  [
    "employer arrangement all year, not affordable, family benefit",
    { arrangement: arrangementMonths(MONTH_NUMBERS, 250, 125, 900) },
  ],
  [
    "employer arrangement for five months, not affordable",
    { arrangement: arrangementMonths([1, 2, 3, 4, 5], 250.25, 250.25, 900) },
  ],
  [
    "employer arrangement, affordable from July only",
    {
      arrangement: [
        ...arrangementMonths([4, 5, 6], 150, 150, 700),
        ...arrangementMonths([7, 8, 9], 450, 450, 700),
      ],
    },
  ],
  [
    "employer arrangement for part of a year with changes",
    { pattern: HALF_YEAR_CHANGE, arrangement: arrangementMonths([5, 6, 7, 8], 150, 150, 700) },
  ],
  [
    "employer arrangement, affordable in some months of a year with changes",
    {
      pattern: HALF_YEAR_CHANGE,
      arrangement: [
        ...arrangementMonths([2, 3], 150, 150, 700),
        ...arrangementMonths([9, 10], 450, 450, 700),
      ],
    },
  ],
  ["home in Alaska", { state: "AK" }],
  ["home in Hawaii, policy in California", { state: "HI", policyState: "CA" }],
  ["home in Hawaii, policy in Alaska", { state: "HI", policyState: "AK" }],
  ["tax-exempt interest of $4,000", { taxExemptInterest: 4000 }],
  ["social security of $18,000", { socialSecurity: 18_000 }],
  ["joint return", { status: "married_filing_jointly", wages: 52_000 }],
  [
    "joint return, the spouse can be claimed by another",
    { status: "married_filing_jointly", wages: 52_000, spouseClaimable: true },
  ],
  [
    "separate return, victim of abuse",
    { status: "married_filing_separately", exception: true, wages: 30_000 },
  ],
  [
    "separate return, an income below zero",
    { status: "married_filing_separately", wages: 0, businessLoss: 5000 },
  ],
];

/* === One amount on each side of every comparison, and the tie === */

const POVERTY_LINE = 15_060;

const AROUND_INCOMES = [100, 138, 150, 200, 250, 300, 400].flatMap((percent) => {
  const tie = Math.ceil((percent * POVERTY_LINE) / 100);
  return [tie - 1, tie, tie + 1].map((wages): [string, Change] => [
    `income ${wages}, at ${percent} percent`,
    { wages },
  ]);
});

/* Advance payments of a year that add to `total`, in cents, with the rest in January. */
const advancing = (total: number, premium: number, benchmark: number) => {
  const each = Math.floor((total * 100) / 12) / 100;
  const first = Math.round((total - 11 * each) * 100) / 100;
  return [amounts(premium, benchmark, first), ...months(11, amounts(premium, benchmark, each))];
};

/* Rows with a first month of its own, so that the return uses lines 12 to 23. */
const monthly = (row: MarketplaceCoverageAmounts): MarketplaceCoverageAmounts[] => [
  amounts(299, 500, 200),
  ...months(11, row),
];

/* The first income from $30,120 where the exact amount on a line ends in one half dollar. */
const incomeWithHalfDollar = (line: "8a" | "8b"): number => {
  const ends = (wages: number) => {
    const figure = applicableFigure2025(Math.floor((wages * 100) / POVERTY_LINE));
    const exact = wages * figure;
    return line === "8a"
      ? exact % 10_000 === 5000
      : Math.floor((2 * exact + 10_000) / 20_000) % 12 === 6;
  };
  let wages = 30_120;
  while (!ends(wages)) wages += 1;
  return wages;
};

/*
 * Income of $36,000: line 8a is $1,282 and line 8b is $107. With a benchmark premium of $500 a month
 * column (d) is $393, and with $700 all year it is $7,118. The limit is $975.
 */
const TIES: ReadonlyArray<[name: string, change: Change]> = [
  ...AROUND_INCOMES,
  ...[392, 392.49, 392.5, 393, 394].map((premium): [string, Change] => [
    `monthly premium ${premium} against column (d) of 393`,
    { pattern: monthly(amounts(premium, 500, 200)) },
  ]),
  ...[593.08, 593.16, 593.17, 593.25].map((premium): [string, Change] => [
    `yearly premium 12 x ${premium} against column (d) of 7118`,
    { pattern: months(12, amounts(premium, 700, 300)) },
  ]),
  ...[106, 106.49, 106.5, 107, 107.5, 108].map((benchmark): [string, Change] => [
    `benchmark premium ${benchmark} against a contribution of 107`,
    { pattern: monthly(amounts(300, benchmark, 1)) },
  ]),
  ...[7117, 7118, 7119, 7118 + 974, 7118 + 975, 7118 + 976].map((total): [string, Change] => [
    `advance payments of ${total} against a credit of 7118 and a limit of 975`,
    { pattern: advancing(total, 900, 700) },
  ]),
  ["line 8a ends in half a dollar", { wages: incomeWithHalfDollar("8a") }],
  [
    "line 8b ends in half a dollar",
    { wages: incomeWithHalfDollar("8b"), pattern: HALF_YEAR_CHANGE },
  ],
  // $24,000 x 0.0902 / 12 = $180.40 exactly.
  ...[280.39, 280.4, 280.41].map((premium): [string, Change] => [
    `arrangement: ${premium} less 100 against 180.40`,
    { wages: 24_000, arrangement: arrangementMonths(MONTH_NUMBERS, 100, 100, premium) },
  ]),
  ...[257.84, 257.86].map((premium): [string, Change] => [
    `arrangement: ${premium} less 100 against 157.85`,
    { wages: 21_000, arrangement: arrangementMonths(MONTH_NUMBERS, 100, 100, premium) },
  ]),
  ...[392, 392.5, 393, 394].map((benefit): [string, Change] => [
    `arrangement: a benefit of ${benefit} against a monthly credit of 393`,
    {
      pattern: monthly(amounts(700, 500, 200)),
      arrangement: arrangementMonths(MONTH_NUMBERS, benefit, benefit, 2000),
    },
  ]),
  ...[593.16, 593.17].map((benefit): [string, Change] => [
    `arrangement: a benefit of ${benefit} against a twelfth of 7118`,
    {
      pattern: months(12, amounts(900, 700, 200)),
      arrangement: arrangementMonths(MONTH_NUMBERS, benefit, benefit, 2000),
    },
  ]),
];

/* Wages at both sides of each income tier: 100, 150, 200, 250, 300 and 400 percent of $15,060. */
const GRID_WAGES = [
  15_060, 22_590, 22_741, 30_119, 30_120, 36_000, 45_179, 45_180, 60_239, 60_240, 60_241, 120_000,
];
const GRID_STATUS: ReadonlyArray<Change> = [
  { status: "single" },
  { status: "married_filing_jointly" },
  { status: "married_filing_separately", exception: true },
  { status: "married_filing_separately", exception: false },
];
const GRID_PATTERNS: MarketplaceCoverageAmounts[][] = [
  months(12, amounts(650, 700, 500)),
  months(12, amounts(410.55, 700, 120)),
  HALF_YEAR_CHANGE,
];

const grid = (): Array<[string, Change]> =>
  GRID_WAGES.flatMap((wages) =>
    GRID_STATUS.flatMap((status) =>
      GRID_PATTERNS.map((pattern, index): [string, Change] => [
        `wages ${wages}, ${status.status}${status.exception ? " with the exception" : ""}, pattern ${index + 1}`,
        { ...status, wages, pattern },
      ]),
    ),
  );

/* === Which rules the checked returns reach === */

const RULES: ReadonlyArray<[rule: string, reached: (each: Checked) => boolean]> = [
  [
    "(b)(2)(A) the premium is the lesser amount",
    ({ lines }) => lines.rows.some(({ a, d }) => a > 0 && a < d),
  ],
  [
    "(b)(2)(B) the benchmark excess is the lesser amount",
    ({ lines }) => lines.rows.some(({ a, d }) => d > 0 && d < a),
  ],
  [
    "(b)(2)(B) the contribution takes the whole benchmark premium",
    ({ lines }) => lines.rows.some(({ b, d }) => b > 0 && d === 0),
  ],
  [
    "(b)(3)(A)(iii) up to 150 percent, no contribution",
    ({ lines }) => lines.incomePercent <= 150 && lines.totalCredit > 0,
  ],
  [
    "(b)(3)(A)(iii) 150 to 200 percent",
    ({ lines }) => lines.applicableFigure > 0 && lines.applicableFigure < 200,
  ],
  [
    "(b)(3)(A)(iii) 200 to 300 percent",
    ({ lines }) => lines.applicableFigure >= 200 && lines.applicableFigure < 600,
  ],
  [
    "(b)(3)(A)(iii) 300 to 400 percent",
    ({ lines }) => lines.applicableFigure >= 600 && lines.applicableFigure < 850,
  ],
  [
    "(c)(1)(E) over 400 percent, with a credit",
    ({ lines }) => lines.incomePercent === 401 && lines.totalCredit > 0,
  ],
  [
    "(c)(1)(C) a separate return, no credit",
    ({ facts }) => facts.filingStatus === "MFS" && !facts.abuseOrAbandonment,
  ],
  [
    "36B-C1C-SEPARATE-RETURN the exception",
    ({ facts, lines }) => facts.filingStatus === "MFS" && lines.totalCredit > 0,
  ],
  ["(b)(1) lines 12 to 23", ({ lines }) => lines.boxes.annualNo && lines.totalCredit > 0],
  [
    "(c)(2)(A) a month that does not count",
    ({ facts }) => facts.months.some(({ enrollment }) => enrollment === "LaterInTheMonth"),
  ],
  [
    "36B-C2A-EVENT-DATE",
    ({ facts }) => facts.months.some(({ enrollment }) => enrollment === "OnAnEventDate"),
  ],
  [
    "(c)(4)(A) an affordable arrangement",
    ({ facts, lines }) =>
      facts.months.some(
        ({ arrangement }) =>
          arrangement !== undefined &&
          clauses.Clause__36B__c__4__C__Affordable(
            arrangementOf(arrangement),
            int(lines.householdIncome),
          ),
      ),
  ],
  [
    "(c)(4)(B) an arrangement reduces the credit",
    ({ facts, lines }) =>
      facts.months.some(
        ({ arrangement }) =>
          arrangement !== undefined &&
          !clauses.Clause__36B__c__4__C__Affordable(
            arrangementOf(arrangement),
            int(lines.householdIncome),
          ),
      ),
  ],
  [
    "(d)(3) Alaska or Hawaii",
    ({ facts }) => facts.residences.some((region) => region !== "Contiguous48"),
  ],
  [
    "36B-D2-NEGATIVE-INCOME",
    ({ facts, lines }) => facts.adjustedGrossIncome < 0 && lines.householdIncome === 0,
  ],
  ["(f)(1) a net credit", ({ lines }) => lines.netCredit > 0],
  [
    "(f)(2) a repayment below its limit",
    ({ lines }) => lines.repayment > 0 && lines.repayment < lines.repaymentLimit,
  ],
  [
    "(f)(2)(B) the limit binds",
    ({ lines }) => lines.repaymentLimit > 0 && lines.excessAdvance > lines.repaymentLimit,
  ],
  [
    "(f)(2)(B) no limit from 400 percent",
    ({ lines }) => lines.incomePercent >= 400 && lines.repayment > 0,
  ],
];

/* These need a person that the engine does not ask about, so only the examples below reach them. */
const NOT_REACHED = [
  "(c)(1)(A), 36B-C1A-EXCHANGE-ESTIMATE, 36B-C1B-ALIEN-RULE and 36B-C1B-FAMILY-MEMBER: income below 100 percent (the engine reports a gap)",
  "(c)(2)(B) other coverage stated as such (the engine takes a benchmark premium of 0 for the month)",
  "36B-C2A-PART-PAYMENT and a premium refunded: the engine does not ask, and it reports a gap on a premium of $0",
  "26 CFR 1.36B-4(a)(1)(iii): an advance payment for a month in which the issuer gave no coverage (the engine does not ask, and counts it)",
  "(e)(1) and 36B-F2B-NOT-LAWFULLY-PRESENT: a family member who is not lawfully present (the engine does not ask)",
  "(d)(2)(A)(ii) a dependent's income, and 36B-D2-ELECTED-CHILD: any return with a dependent (the engine reports a gap)",
  "(d)(2)(B)(i) the section 911 exclusion (the engine reports a gap)",
];

/* === Worked examples === */

interface Figures {
  applicable: boolean;
  percentage: number;
  annualContribution: number;
  credit: number;
  advances: number;
  rowCredits: number[];
  net: number;
  /* Undefined when there is no limit. */
  limit: number | undefined;
  repayment: number;
}

/* The module on one year, with the percent that an example prints. */
function figureYear(
  facts: CreditFacts,
  taxYear: number,
  income: number,
  percent: number,
  box: "WholeDollarBoxes" | "CentsKept",
): Figures {
  const found = clauses.FigureCredit(
    factsOf(facts),
    int(taxYear),
    int(income),
    M.IncomePercent.create_IncomePercent(int(percent), int(1)),
    M.BoxReading[`create_${box}`](),
  );
  const [credit, advances] = [found.dtor_credit, found.dtor_advances];
  const excess = clauses.Clause__36B__f__2__Excess(credit, advances);
  return {
    applicable: found.dtor_applicable,
    percentage: found.dtor_percentage.toNumber(),
    annualContribution: found.dtor_annualContribution.toNumber() / 100,
    credit: credit.toNumber(),
    advances: advances.toNumber(),
    rowCredits: Array.from(
      { length: found.dtor_rows.length },
      (_unused, index) => found.dtor_rows[index].dtor_credit.toNumber() / 100,
    ),
    net: clauses.Clause__36B__f__1__NetCredit(credit, advances).toNumber(),
    limit: found.dtor_limit.is_LimitedTo ? found.dtor_limit.dtor_amount.toNumber() : undefined,
    repayment: clauses.Clause__36B__f__2__TaxIncrease(excess, found.dtor_limit).toNumber(),
  };
}

type Expected = Partial<Omit<Figures, "rowCredits">>;

interface Example {
  name: string;
  taxYear?: number;
  facts: Partial<CreditFacts>;
  income: number;
  percent: number;
  expected: Expected;
}

/* Each taxpayer of 1.36B-4 enrolls in a plan that costs more than the benchmark plan. */
const perYear = (count: number, yearlyBenchmark: number, advance: number): MonthFacts[] =>
  times(count, month(yearlyBenchmark / 6, yearlyBenchmark / 12, advance));

/* A yearly advance payment, spread over the year to the cent. */
const spread = (months: MonthFacts[], yearlyAdvance: number): MonthFacts[] =>
  months.map((each, index) => {
    const before = Math.round((yearlyAdvance * 100 * index) / 12);
    const after = Math.round((yearlyAdvance * 100 * (index + 1)) / 12);
    return { ...each, advancePayments: [(after - before) / 100] };
  });

const NONE = NO_COVERAGE;
const HEAD: Partial<CreditFacts> = { filingStatus: "HOH", claimedDependents: 1 };

/* 26 CFR 1.36B-4, with the law and the poverty lines of 2014, and the percent each example prints. */
const REGULATION_EXAMPLES: Example[] = [
  {
    name: "1.36B-4(a)(4) Example 1",
    facts: { months: spread(perYear(12, 5200, 0), 2952) },
    income: 33_622,
    percent: 301,
    expected: { percentage: 950, annualContribution: 3194.09, credit: 2006, repayment: 946 },
  },
  {
    name: "1.36B-4(a)(4) Example 2",
    facts: { months: spread(perYear(12, 5200, 0), 2952) },
    income: 43_560,
    percent: 390,
    expected: { credit: 1062, repayment: 1250 },
  },
  {
    name: "1.36B-4(a)(4) Example 3",
    facts: { months: spread(perYear(12, 5200, 0), 2952) },
    income: 22_340,
    percent: 200,
    expected: { percentage: 630, credit: 3793, net: 841 },
  },
  {
    name: "1.36B-4(a)(4) Example 4",
    facts: {
      filingStatus: "MFJ",
      claimedDependents: 1,
      months: spread(perYear(12, 12_000, 0), 8535),
    },
    income: 63_388,
    percent: 332,
    expected: { credit: 5978, repayment: 2500 },
  },
  {
    name: "1.36B-4(a)(4) Example 5",
    facts: { months: spread(perYear(12, 5200, 0), 1486) },
    income: 44_903,
    percent: 402,
    expected: { applicable: false, credit: 0, repayment: 1486 },
  },
  {
    name: "1.36B-4(a)(4) Example 6",
    facts: {
      months: [
        ...perYear(8, 5200, 246),
        ...times(2, { ...perYear(1, 5200, 246)[0]!, eligibleForOtherCoverage: true }),
        NONE,
        NONE,
      ],
    },
    income: 28_707,
    percent: 257,
    expected: { percentage: 825, credit: 1888, advances: 2460, repayment: 572 },
  },
  {
    name: "1.36B-4(a)(4) Example 7",
    facts: { ...HEAD, months: [...perYear(7, 5200, 275), ...perYear(5, 10_000, 675)] },
    income: 28_747,
    percent: 190,
    expected: { percentage: 584, credit: 5521, advances: 5300, net: 221 },
  },
  {
    name: "1.36B-4(a)(4) Example 8",
    facts: { ...HEAD, months: [NONE, NONE, ...perYear(5, 5200, 275), ...perYear(5, 10_000, 675)] },
    income: 28_747,
    percent: 190,
    expected: { credit: 4935, advances: 4750, net: 185 },
  },
  {
    name: "1.36B-4(a)(4) Example 10 (G, after the 20 percent allocation)",
    facts: { ...HEAD, months: spread(perYear(12, 9600, 0), 5147) },
    income: 58_900,
    percent: 380,
    expected: { credit: 4004, repayment: 1143 },
  },
  {
    name: "1.36B-4(a)(4) Example 11 (G, after the 33 percent allocation)",
    facts: { ...HEAD, months: spread(perYear(12, 8040, 0), 4311) },
    income: 58_900,
    percent: 380,
    expected: { credit: 2444, repayment: 1867 },
  },
  {
    name: "1.36B-4(b)(5) Example 1",
    facts: {
      filingStatus: "MFJ",
      claimedDependents: 2,
      // P's and Q's plans together until July: benchmark premiums of $5,200 and $10,000 a year.
      months: [...perYear(7, 15_200, 117 + 672), ...perYear(5, 14_000, 573)],
    },
    income: 75_000,
    percent: 325,
    expected: { annualContribution: 7125, credit: 7574, advances: 8388, repayment: 814 },
  },
  {
    name: "1.36B-4(b)(5) Example 5",
    facts: {
      filingStatus: "MFJ",
      months: [...perYear(9, 5200, 117), ...spread(perYear(12, 10_000, 0), 1654 * 4).slice(0, 3)],
    },
    income: 37_000,
    percent: 245,
    expected: { percentage: 788, credit: 3484, advances: 2707, net: 777 },
  },
  {
    name: "1.36B-4(b)(5) Example 6 (V, after the equal allocation)",
    facts: {
      filingStatus: "HOH",
      claimedDependents: 2,
      months: [...perYear(6, 7050, 1719 / 6), ...perYear(6, 10_000, 358)],
    },
    income: 60_000,
    percent: 314,
    expected: { credit: 2825, advances: 3867, repayment: 1042 },
  },
  {
    name: "1.36B-4(b)(5) Example 6 (W, after the equal allocation)",
    facts: { months: [...perYear(6, 7050, 1719 / 6), ...perYear(6, 5200, 381)] },
    income: 16_420,
    percent: 147,
    expected: {
      percentage: 382,
      annualContribution: 627.24,
      credit: 5498,
      advances: 4005,
      net: 1493,
    },
  },
  {
    name: "1.36B-4(b)(5) Example 8 (X, a separate return)",
    facts: {
      filingStatus: "MFS",
      claimedDependents: 2,
      months: spread(perYear(12, 14_100, 0), 3440),
    },
    income: 60_000,
    percent: 314,
    expected: { applicable: false, credit: 0, repayment: 2500 },
  },
  {
    name: "1.36B-4(b)(5) Examples 8 and 9 (Y, a separate return)",
    facts: { filingStatus: "MFS", months: spread(perYear(12, 14_100, 0), 3440) },
    income: 16_420,
    percent: 147,
    expected: { applicable: false, credit: 0, repayment: 600 },
  },
  {
    name: "1.36B-4(b)(5) Example 9 (X, head of household)",
    facts: {
      filingStatus: "HOH",
      claimedDependents: 2,
      months: spread(perYear(12, 9800, 0), 3440),
    },
    income: 60_000,
    percent: 314,
    expected: { credit: 4100, net: 660 },
  },
];

/*
 * An amount can differ by $1: these examples round some of their steps to dollars, and the module keeps
 * the cents until the total. Each such amount is printed.
 */
function runRegulationExamples(tracker: SweepTracker): void {
  const rounded: string[] = [];
  for (const { name, facts, income, percent, expected } of REGULATION_EXAMPLES) {
    const found = figureYear({ ...NOBODY, ...facts }, 2014, income, percent, "CentsKept");
    const different = Object.entries(expected)
      .map(([key, value]) => ({ key, value, module: found[key as keyof Expected] }))
      .filter(({ value, module }) => module !== value);
    const text = ({ key, value, module }: (typeof different)[number]) =>
      `${key} ${String(module)}, the example ${String(value)}`;
    const wrong = different.filter(
      ({ value, module }) => Math.abs(Number(module) - Number(value)) > 1,
    );
    if (wrong.length === 0) tracker.recordPass();
    else tracker.recordFail(`${name}: ${wrong.map(text).join("; ")}`);
    if (different.length > 0) rounded.push(`${name}: ${different.map(text).join("; ")}`);
  }
  console.log(
    "Regulation examples with an amount that differs by $1, from the rounding of a step:",
  );
  for (const each of rounded) console.log(`  - ${each}`);
}

/*
 * One month, with the contribution that the example prints. The benefits of (j) and (k) are already
 * out of or in the premium, as on Form 1095-A.
 */
const MONTH_EXAMPLES: ReadonlyArray<
  [name: string, facts: MonthFacts, contribution: number, credit: number]
> = [
  ["1.36B-3(d)(2) Example 1", month(400, 500), 80, 400],
  ["1.36B-3(d)(2) Example 2, January to August", month(450, 500), 80, 420],
  ["1.36B-3(d)(2) Example 2, September", { ...month(450, 500), premiumRefunded: 150 }, 80, 300],
  ["1.36B-3(d)(2) Example 3", month(450, 500), 80, 420],
  ["1.36B-3(j)(3) Example 1", month(370 - 35, 440 - 40), 60, 335],
  ["1.36B-3(j)(3) Example 2", month(370, 440 - 40), 60, 340],
  ["1.36B-3(k)(3) Example", month(600 + 20, 605), 0, 605],
  ["1.36B-3(c)(6) Example 1, June", { ...month(450, 500), eligibleForOtherCoverage: true }, 80, 0],
  [
    "1.36B-3(c)(4)(i), first month of a grace period, $400 of $450 unpaid",
    { ...month(450, 500), premiumUnpaid: 400, paidEnoughToKeepCoverage: true },
    80,
    50,
  ],
  ["1.36B-3(c)(1)(ii), an unpaid month", { ...month(450, 500), premiumUnpaid: 400 }, 80, 0],
];

function runMonthExamples(tracker: SweepTracker): void {
  for (const [name, facts, contribution, credit] of MONTH_EXAMPLES) {
    const row = clauses.Clause__36B__b__2__MonthRow(
      M.BoxReading.create_WholeDollarBoxes(),
      monthOf(facts),
      true,
      cents(contribution),
      int(30_000),
    );
    const found = row.dtor_credit.toNumber() / 100;
    if (found === credit) tracker.recordPass();
    else tracker.recordFail(`${name}: credit ${found}, the example ${credit}`);
  }
  for (const [name, percent, percentage] of [
    ["1.36B-3(g)(3) Example 1", 275, 878],
    ["1.36B-3(g)(3) Example 2", 210, 665],
    ["1.36B-4(b)(5) Example 1 (Q)", 183, 552],
    ["1.36B-4(b)(5) Example 2 (Q, half the income)", 196, 612],
    ["1.36B-4(b)(5) Example 4 (S)", 179, 533],
    ["1.36B-4(b)(5) Example 4 (half the income)", 277, 883],
  ] as const) {
    const found = clauses
      .Clause__36B__b__3__A__ApplicablePercentage(
        int(2014),
        M.IncomePercent.create_IncomePercent(int(percent), int(1)),
      )
      .toNumber();
    if (found === percentage) tracker.recordPass();
    else tracker.recordFail(`${name}: ${found} basis points, the example ${percentage}`);
  }
}

/*
 * Pub. 974 (2025), Andrew and Anne: Worksheet B raises the limit of $1,950 by the $900 of excess
 * payments for Anne, so the publication asks for the whole excess. The module follows the statute's
 * limit (36B-F2B-NOT-LAWFULLY-PRESENT). One of the four members is not lawfully present until April.
 */
const ANNE = {
  ...month(1000, 900, 953),
  premiumNotLawfullyPresent: 200,
  benchmarkPremiumOfAll: 1200,
};
const ANDREW: Partial<CreditFacts> = {
  filingStatus: "HOH",
  claimedDependents: 3,
  adjustedGrossIncome: 85_800,
};

const ofYear = (facts: Partial<CreditFacts>): Figures => {
  const whole = { ...NOBODY, ...facts };
  const percent = clauses.PercentOfPovertyLine(factsOf(whole));
  return figureYear(
    whole,
    TAX_YEAR,
    clauses.Clause__36B__d__2__A__HouseholdIncome(factsOf(whole)).toNumber(),
    percent.dtor_numerator.toNumber(),
    "WholeDollarBoxes",
  );
};

/*
 * Pub. 974 prints a credit of $4,336 on Andrew's line 24, which is 8 x $542. Its own amounts give $42 a
 * month more for September through December: the benchmark premium for Terri and Phil, $400, less the
 * contribution of $358. The module counts those months, so the excess is $2,232 and not $2,400.
 */
const PUB_974_OMITS = 4 * (400 - 358);

/* Returns of 2025 that no scenario reaches: a published answer, or the text applied by hand. */
const EXAMPLES_2025: ReadonlyArray<
  [name: string, facts: Partial<CreditFacts>, expected: Expected]
> = [
  [
    "the premium that changes in July: 6 x $300 + 6 x $393",
    {
      adjustedGrossIncome: 36_000,
      months: [...times(6, month(300, 500)), ...times(6, month(700, 500))],
    },
    { percentage: 356, annualContribution: 1282, credit: 4158 },
  ],
  [
    "Pub. 974, Illustrated Example of Determining the Excess APTC That Must Be Repaid",
    {
      ...ANDREW,
      months: [
        ...times(3, ANNE),
        ...times(5, month(800, 900, 653)),
        ...times(4, month(800, 400, 153)),
      ],
    },
    {
      percentage: 500,
      annualContribution: 4290,
      credit: 4336 + PUB_974_OMITS,
      advances: 6736,
      limit: 1950,
      repayment: 1950,
    },
  ],
  [
    "Pub. 974, the same family with no one enrolled who is lawfully present: no credit",
    {
      ...ANDREW,
      months: times(12, { ...ANNE, premiumNotLawfullyPresent: 1000, benchmarkPremium: 0 }),
    },
    { credit: 0, advances: 11_436, limit: 1950, repayment: 1950 },
  ],
  [
    "one of three members not lawfully present, with $5,000 of advance payments",
    {
      ...HEAD,
      claimedDependents: 2,
      adjustedGrossIncome: 40_000,
      months: spread(
        times(12, {
          ...month(900, 800),
          premiumNotLawfullyPresent: 300,
          benchmarkPremiumOfAll: 1100,
        }),
        5000,
      ),
    },
    // 154 percent, 0.16 percent of $40,000 is $64 and $5 a month; 12 x min($600, $795).
    { percentage: 16, credit: 7200, net: 2200, repayment: 0 },
  ],
  [
    "income of $14,000, no exception: no credit, and the limit of $375",
    { adjustedGrossIncome: 14_000, months: times(12, month(500, 550, 500)) },
    { applicable: false, credit: 0, repayment: 375 },
  ],
  [
    "income of $14,000 that the Exchange estimated higher",
    {
      adjustedGrossIncome: 14_000,
      exchangeEstimatedPovertyLine: true,
      months: times(12, month(500, 550, 500)),
    },
    { applicable: true, percentage: 0, credit: 6000, repayment: 0 },
  ],
  [
    "the same, with reckless disregard for the facts",
    {
      adjustedGrossIncome: 14_000,
      exchangeEstimatedPovertyLine: true,
      disregardedTheFacts: true,
      months: times(12, month(500, 550, 500)),
    },
    { applicable: false, repayment: 375 },
  ],
  [
    "income of $14,000, an alien who cannot get Medicaid, no advance payment",
    {
      adjustedGrossIncome: 14_000,
      taxpayerAlienWithoutMedicaid: true,
      months: times(12, month(500, 550)),
    },
    { applicable: true, credit: 6000, net: 6000 },
  ],
  [
    "a citizen with income of $14,000 and a child who is an alien without Medicaid",
    {
      ...HEAD,
      adjustedGrossIncome: 14_000,
      memberAlienWithoutMedicaid: true,
      months: times(12, month(500, 550)),
    },
    { applicable: true, credit: 6000, net: 6000 },
  ],
  [
    // $42,000 + $2,700 is 218 percent of $20,440; 2.72 percent of $44,700 is $1,216.
    "a parent with income of $42,000 and a child's income of $5,000 on Form 8814",
    {
      ...HEAD,
      adjustedGrossIncome: 42_000,
      electedChildren: [
        { interestAndDividends: 5000, taxExemptInterest: 0, nontaxableSocialSecurity: 0 },
      ],
      months: times(12, month(900, 900)),
    },
    { percentage: 272, annualContribution: 1216, credit: 9584 },
  ],
  [
    "1.36B-4(a)(4) Example 9 with $300 a month: coverage ends on May 31, payments go on until July",
    {
      adjustedGrossIncome: 36_000,
      months: [
        ...times(5, month(700, 500, 300)),
        ...times(2, { ...month(700, 500, 300), coverageNotProvided: true }),
        ...times(5, NO_COVERAGE),
      ],
    },
    { credit: 5 * 393, advances: 1500, net: 465 },
  ],
  [
    /*
     * $30,000 + $6,000 is 239 percent of $15,060, and 3.56 percent of $36,000 is $1,282, so $10,800 - $1,282.
     * With line 3 of Worksheet 1-1, $6,000 - $1,000 + $3,000, the income is $38,000.
     */
    "36B-D2-DENIED-DEDUCTIONS and 36B-D2-HOUSING-DEDUCTION: $6,000 excluded under section 911, $1,000 of its deductions denied, and a housing deduction of $3,000",
    {
      adjustedGrossIncome: 30_000,
      foreignIncomeExcluded: 6000,
      foreignDeductionsDenied: 1000,
      foreignHousingDeduction: 3000,
      months: times(12, month(900, 900)),
    },
    { percentage: 356, annualContribution: 1282, credit: 9518 },
  ],
  [
    // The reading not followed: 252 percent of $15,060, and 4.08 percent of $38,000 is $1,550.
    "the same person by line 3 of Worksheet 1-1, as an income of $38,000",
    { adjustedGrossIncome: 38_000, months: times(12, month(900, 900)) },
    { percentage: 408, annualContribution: 1550, credit: 9250 },
  ],
  [
    "an income of -$5,000 that the Exchange estimated higher",
    {
      adjustedGrossIncome: -5000,
      exchangeEstimatedPovertyLine: true,
      months: times(12, month(500, 550, 400)),
    },
    { annualContribution: 0, credit: 6000, net: 1200 },
  ],
  [
    // $36,000 x 0.0902 / 12 is $270.60, below $700 - $150, so $150 comes off each month.
    "an arrangement that is not affordable: a credit of $400 a month less $150",
    {
      adjustedGrossIncome: 36_000,
      months: times(12, {
        ...month(400, 700),
        arrangement: {
          permittedBenefit: 150,
          selfOnlyPermittedBenefit: 150,
          selfOnlyBenchmarkPremium: 700,
        },
      }),
    },
    { credit: 3000 },
  ],
  [
    /*
     * Its example has a premium of $500 and income of $20,000, which is below the 2025 poverty line for
     * three. Here $530 - $330 = $200 is more than $26,000 x 0.0902 / 12 = $195.43, so the arrangement
     * is not affordable, and the family benefit of $670 comes off.
     */
    "Notice 2017-67, Answers 65 and 66, with amounts for 2025",
    {
      filingStatus: "MFJ",
      claimedDependents: 1,
      adjustedGrossIncome: 26_000,
      months: times(12, {
        ...month(1500, 1500),
        arrangement: {
          permittedBenefit: 670,
          selfOnlyPermittedBenefit: 330,
          selfOnlyBenchmarkPremium: 530,
        },
      }),
    },
    { credit: 12 * (1500 - 670) },
  ],
];

function runExamples2025(tracker: SweepTracker): void {
  for (const [name, facts, expected] of EXAMPLES_2025) {
    const found = ofYear(facts);
    const wrong = Object.entries(expected).filter(
      ([key, value]) => found[key as keyof Expected] !== value,
    );
    if (wrong.length === 0) tracker.recordPass();
    else
      tracker.recordFail(
        `${name}: ${wrong.map(([key, value]) => `${key} ${String(found[key as keyof Expected])}, expected ${String(value)}`).join("; ")}`,
      );
  }
}

/* The engine's percentage and limit against the module's, for every whole percent up to 450. */
function compareTables(tracker: SweepTracker): number {
  const percents = Array.from({ length: 451 }, (_unused, index) => index);
  for (const percent of percents) {
    const ratio = M.IncomePercent.create_IncomePercent(int(percent), int(1));
    const law = clauses.Clause__36B__b__3__A__ApplicablePercentage(int(TAX_YEAR), ratio).toNumber();
    const limits = (["single", "head_of_household"] as const).map((status) => {
      const compiled = TaxCore.FilingStatus[`create_${STATUS_NAMES[status]}`]();
      const table = clauses.Clause__36B__f__2__B__Table(int(TAX_YEAR), compiled, ratio).toNumber();
      return repaymentCap2025(status, percent) === (percent < 400 ? table : -1);
    });
    if (applicableFigure2025(percent) === law && limits.every(Boolean)) tracker.recordPass();
    else tracker.recordFail(`${percent} percent: the engine's Table 2 or Table 5 differs`);
  }
  return percents.length;
}

/* The side that the module does not follow: line 11 of Andrew's Worksheet B is $900. */
function checkWorksheetB(tracker: SweepTracker): void {
  const paid = clauses.Clause__36B__e__1__PaidForNotLawfullyPresent(
    M.BoxReading.create_WholeDollarBoxes(),
    seq(times(3, ANNE).map(monthOf)),
    true,
    cents(358),
    int(85_800),
  );
  if (paid.toNumber() === 900 * 100) tracker.recordPass();
  else tracker.recordFail(`Pub. 974, Worksheet B line 11: ${paid.toNumber() / 100}, not 900`);
}

/* === Known differences, and what the intake does not ask === */

interface KnownDifference {
  what: string;
  why: string;
  change: Change;
}

const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    what: "income $21,000, a self-only benchmark premium of $257.85 and a benefit of $100 a month",
    why:
      "The two sides of the test are both $157.85, and Pub. 974 Worksheet N calls the arrangement affordable when they are equal, as section 36B(c)(4)(C) does. " +
      "The engine subtracts in floating point (8962/qsehra.ts, qsehraAffordable): 257.85 - 100 gives 157.85000000000002",
    change: {
      wages: 21_000,
      pattern: months(12, amounts(400, 700, 250)),
      arrangement: arrangementMonths(MONTH_NUMBERS, 100, 100, 257.85),
    },
  },
];

const outcomeOf = ({ totalCredit, repayment }: { totalCredit: number; repayment: number }) =>
  `credit $${totalCredit}, repayment $${repayment}`;

function reportKnownDifferences(tracker: SweepTracker, base: Scenario): void {
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  for (const { what, why, change } of KNOWN_DIFFERENCES) {
    const rows = changedCopy(base, change);
    const result = figure(rows);
    const engine = linesOf(result);
    const law = ofYear(factsFrom(rows, result));
    console.log(
      `  - ${what}: engine ${outcomeOf(engine)}; module ${outcomeOf({ totalCredit: law.credit, repayment: law.repayment })}. ${why}.`,
    );
    if (!("failed" in checkReturn(what, rows, result)))
      tracker.recordFail(`known difference no longer differs, remove it: ${what}`);
  }
}

/*
 * Section 36B(c)(2)(B): a single person with income of $36,000 who could join an affordable employer
 * plan from July and kept the Marketplace plan. The taxpayer states it as a benchmark premium of 0
 * (health_coverage.ptc.applicable_slcsp_monthly). That question is optional and not asked by default.
 */
function reportIntakeGap(tracker: SweepTracker, base: Scenario): void {
  const lookedUp = MONTH_NUMBERS.map((number) => (number <= 6 ? undefined : 0));
  const unasked = linesOf(figure(changedCopy(base, {})));
  const stated = linesOf(figure(changedCopy(base, { lookedUp })));
  const law = ofYear({
    adjustedGrossIncome: 36_000,
    months: [
      ...times(6, month(650, 700, 500)),
      ...times(6, { ...month(650, 700, 500), eligibleForOtherCoverage: true }),
    ],
  });
  console.log("INTAKE GAP, not an engine difference:");
  console.log(
    `  - Section 36B(c)(2)(B), other coverage from July: module ${outcomeOf({ totalCredit: law.credit, repayment: law.repayment })}; ` +
      `engine ${outcomeOf(stated)} when the taxpayer states a benchmark premium of 0 for those months, and ${outcomeOf(unasked)} when nobody asks.`,
  );
  if (stated.totalCredit === law.credit && stated.repayment === law.repayment) tracker.recordPass();
  else tracker.recordFail("other coverage from July: the engine and the module differ");
}

/* === Negative tests === */

const CLAUSE_OF: ReadonlyArray<[line: keyof Lines, clause: string]> = [
  ["familySize", "/L1"],
  ["modifiedAgi", "/L2a"],
  ["dependentsIncome", "/L2b"],
  ["householdIncome", "/L3"],
  ["povertyLine", "/L4"],
  ["incomePercent", "/L5"],
  ["applicableFigure", "/L7"],
  ["annualContribution", "/L8a"],
  ["monthlyContribution", "/L8b"],
  ["totalCredit", "/L24"],
  ["advancePayments", "/L25"],
  ["netCredit", "/L26"],
  ["excessAdvance", "/L27"],
  ["repaymentLimit", "/L28"],
  ["repayment", "/L29"],
  ["creditOnReturn", "/Schedule 3"],
  ["taxIncrease", "/Schedule 2"],
];

function negativeTests(tracker: SweepTracker, base: Scenario): void {
  const rows = changedCopy(base, {
    pattern: [...months(6, amounts(300, 500, 500)), ...months(6, amounts(700, 500, 500))],
  });
  const sample = checkReturn("negative tests", rows, figure(rows));
  if (!("lines" in sample)) {
    tracker.recordNeg(false, `the sample return did not pass: ${JSON.stringify(sample)}`);
    return;
  }
  const { facts, lines } = sample;
  const expect = (what: string, found: Violation[], clause: string) =>
    tracker.recordNeg(
      found.some((each) => each.clause.endsWith(clause)),
      `${what}: no violation from a clause ending in ${clause}`,
    );
  const elevenMonths = { ...facts, months: facts.months.slice(1) };
  expect("a month is missing", check(elevenMonths, lines), "facts");
  for (const change of [1000, 1]) {
    for (const [line, clause] of CLAUSE_OF)
      expect(
        `${line} + ${change}`,
        check(facts, { ...lines, [line]: Number(lines[line]) + change }),
        clause,
      );
    for (const column of ["a", "b", "c", "d", "e", "f"] as const) {
      const wrong = lines.rows.map((row, index) =>
        index === 7 ? { ...row, [column]: row[column] + change } : row,
      );
      expect(
        `August column ${column} + ${change}`,
        check(facts, { ...lines, rows: wrong }),
        `/col ${column}`,
      );
    }
  }
  for (const [name, , clause] of BOXES) {
    const boxes = { ...lines.boxes, [name]: !lines.boxes[name] };
    expect(`box ${name}`, check(facts, { ...lines, boxes }), clause);
  }
  expect("one line of Part II", check(facts, { ...lines, rows: lines.rows.slice(0, 1) }), "/rows");
  expect(
    "income $1,000 higher",
    check({ ...facts, adjustedGrossIncome: facts.adjustedGrossIncome + 1000 }, lines),
    "/L3",
  );
  const late = facts.months.map((each, index) =>
    index === 7 ? { ...each, eligibleForOtherCoverage: true } : each,
  );
  expect("other coverage in August", check({ ...facts, months: late }, lines), "/col e");
  expect(
    "a family member who is not counted",
    check({ ...facts, claimedDependents: 1 }, lines),
    "/L4",
  );
  expect("a separate return", check({ ...facts, filingStatus: "MFS" }, lines), "/L24");
}

/* === The sweep === */

const label = (outcome: Outcome): string =>
  "leftOut" in outcome ? outcome.leftOut : "failed" in outcome ? outcome.failed : "";

function sweepChanges(
  tracker: SweepTracker,
  base: Scenario,
  title: string,
  changes: ReadonlyArray<[string, Change]>,
): Checked[] {
  const checked: Checked[] = [];
  const leftOut: string[] = [];
  for (const [name, change] of changes) {
    const rows = changedCopy(base, change);
    const outcome = checkReturn(name, rows, figure(rows));
    if ("lines" in outcome) {
      tracker.recordPass();
      checked.push(outcome);
    } else if ("failed" in outcome) tracker.recordFail(`${name}: ${label(outcome)}`);
    else leftOut.push(`${name}: ${label(outcome)}`);
  }
  console.log(
    `${title}: ${changes.length}, checked ${checked.length}, left out ${leftOut.length}.`,
  );
  for (const each of leftOut) console.log(`  - ${each}`);
  return checked;
}

function sweepScenarios(tracker: SweepTracker, scenarios: Scenario[]): Checked[] {
  const checked: Checked[] = [];
  const leftOut: string[] = [];
  let withoutForm = 0;
  for (const scenario of scenarios) {
    if (scenario.skip) {
      leftOut.push(`${scenario.name}: the scenario is marked skip`);
      continue;
    }
    const result = figure(scenario);
    if (!files(result, FORM)) {
      const problem = noFormProblem(scenario, result);
      if (problem === undefined) withoutForm += 1;
      else tracker.recordFail(`${scenario.name} (no Form 8962): ${problem}`);
      continue;
    }
    const outcome = checkReturn(scenario.name, scenario, result);
    if ("lines" in outcome) {
      tracker.recordPass();
      checked.push(outcome);
    } else if ("failed" in outcome) tracker.recordFail(`${scenario.name}: ${label(outcome)}`);
    else leftOut.push(`${scenario.name}: ${label(outcome)}`);
  }
  console.log(`2025 scenarios: ${scenarios.length}.`);
  console.log(
    `  Without Form 8962, with no credit, no repayment and no Form 1095-A: ${withoutForm}.`,
  );
  console.log(
    `  With Form 8962, checked: ${checked.map(({ name }) => name).join(", ") || "none"}.`,
  );
  console.log(`  Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  return checked;
}

function reportRules(scenarios: Checked[], copies: Checked[]): void {
  console.log("Returns that reach each rule (scenarios, changed copies):");
  for (const [rule, reached] of RULES)
    console.log(
      `  ${String(scenarios.filter(reached).length).padStart(3)} ${String(copies.filter(reached).length).padStart(4)}  ${rule}`,
    );
  console.log("No return through the engine reaches these; the examples do:");
  for (const each of NOT_REACHED) console.log(`  - ${each}`);
}

async function main(): Promise<void> {
  const tracker = new SweepTracker();
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  const base = scenarios.find(({ name }) => name === "tcb-us-007");
  if (base === undefined) throw new Error("the scenario tcb-us-007 is missing");
  const checked = sweepScenarios(tracker, scenarios);
  const copies = [
    ...sweepChanges(tracker, base, "Changed copies of tcb-us-007", CHANGES),
    ...sweepChanges(tracker, base, "Copies at a tie, and on each side of it", TIES),
    ...sweepChanges(tracker, base, "Copies with each income, status and pattern", grid()),
  ];
  reportRules(checked, copies);
  runRegulationExamples(tracker);
  runMonthExamples(tracker);
  runExamples2025(tracker);
  console.log(
    `Worked examples run: ${REGULATION_EXAMPLES.length} years of 26 CFR 1.36B-4, ${MONTH_EXAMPLES.length + 6} months and percentages of 1.36B-3 and 1.36B-4, ${EXAMPLES_2025.length} returns of 2025.`,
  );
  console.log(`Whole percents compared with the engine's tables: ${compareTables(tracker)}.`);
  negativeTests(tracker, base);
  checkWorksheetB(tracker);
  reportKnownDifferences(tracker, base);
  reportIntakeGap(tracker, base);
  tracker.finish("IRC 036B");
}

await main();
