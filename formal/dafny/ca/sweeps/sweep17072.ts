/*
 * California R&TC §§ 17072 to 17280 on Schedule CA (540): checks columns B and C of each line of Parts I
 * and II, and the totals to line 30, on each 2025 scenario that files the schedule. Schedule CA (540NR)
 * has the same columns, so the scenarios with that schedule are checked too.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep17072.ts
 *
 * Where the fields of `Facts` come from (scheduleCaFacts.ts builds them):
 *   - The scenario's facts: tribal earnings, military pay, the contractor's amounts, employer payments to
 *     a health savings account, its earnings, moves, U.S. interest, alimony, canceled home loans, cannabis
 *     expenses, the stated differences, loss carryovers, home loans, gifts and their credits, lines 19 to
 *     21 and 27, the standard deduction's answers, a partner's stated amounts, and the California amounts of
 *     Schedules K-1.
 *   - Federal lines (column A): Form 1040, Schedules 1, A, B and E, and Forms 8889 and 4797.
 *   - Lines of other California forms, with a module: FTB 3461 and 3526, which sweepCore.ts checks, and
 *     FTB 3885A and 3801, Schedule D (540) and Schedule CA line 29, which no sweep checks yet.
 *   - Lines with no module, so nothing checks them: Schedule D-1 and Schedule G-1, FTB 3805Z, 3807 and
 *     3809 (line 9b3), the federal credits that reduce a deduction (Forms 5884, 6765, 8820, 8826 and
 *     8941) and the California ones (FTB 3523, 3547, 3548, 3814, 3820 and 3831).
 *   - Schedule CA's own line, so the check of that line says nothing: line 8z less a tribal member's
 *     payments and an earlier excess business loss (a child's income, a trust distribution, a treaty), and
 *     line 12.
 *   - Constants, because no fact of the engine has them. These are 0: military retirement pay, survivor
 *     annuities, Tier 2 railroad benefits, an employer's student loan payments, federal relief payments,
 *     section 529 money that California taxes, and medical bills that a health savings account can pay
 *     and that are not deductible. Each home is worth its loans.
 *
 * Two checks do not need a scenario: the limits on gifts against the engine's California worksheet, and
 * the suspension test against the engine's, built from its 13 lines. The run prints, for each limit, how
 * many returns it binds on, the columns that no return reaches, the lines where the engine is compared
 * with itself, and the known differences between the engine and the law.
 */

import nolMod from "../../../../engine/src/state/ca/3805v/figures.js";
import giftLimitsMod from "../../../../engine/src/state/ca/schedule-ca/californiaGiftLimits.js";
import { hasField, SweepTracker } from "../../scripts/sweepHelpers.js";
import {
  dafnyStatus,
  describeViolation,
  filingInfoOf,
  forEachReturn,
  loadModules,
  scenarioNamed,
  toDafny,
  unnoticedChanges,
  violationsOf,
  wholeReturn,
  type Evaluated,
  type Scenario,
  type Violation,
} from "./californiaReturns.js";
import {
  AMOUNT_FIELDS,
  columnField,
  factsOf,
  federalBusinessIncome,
  fieldOnSchedule,
  LINE_NAMES,
  linesOnSchedule,
  NO_GIFTS,
  scheduleFields,
  scheduleOf,
  type Alimony,
  type AmountName,
  type BusinessParts,
  type Column,
  type Columns,
  type ColumnsByLine,
  type Gifts,
  type LineName,
  type ReadLine,
  type ScheduleFacts,
  type ScheduleLines,
} from "./scheduleCaFacts.js";

const { californiaAllowedGifts } =
  giftLimitsMod as typeof import("../../../../engine/src/state/ca/schedule-ca/californiaGiftLimits.js");
const { suspendedOf } = nolMod as typeof import("../../../../engine/src/state/ca/3805v/figures.js");

/* === The compiled module === */

const dafny = loadModules([
  "CA__RTC__17072__ScheduleCA__Conformity",
  "CA__RTC__17041__TaxBrackets",
]);
const module17072 = dafny.CA__RTC__17072__ScheduleCA__Conformity;
const law = module17072.__default;
const int = (value: number) => toDafny(dafny, value);

/* Dollars and cents, as the module's cents. */
function cents(dollars: number): unknown {
  const amount = Math.round(dollars * 100);
  if (Math.abs(amount - dollars * 100) > 1e-6)
    throw new Error(`${dollars} is not a whole number of cents`);
  return int(amount);
}

/* A Dafny record from its fields, in their order. */
const record = (name: string, values: unknown[], constructor = name): unknown =>
  module17072[name][`create_${constructor}`](...values.map((value) => toDafny(dafny, value)));

const seq = (items: unknown[]): unknown => dafny._dafny.Seq.of(...items);
const columnsOf = ({ subtractions, additions }: Columns): unknown =>
  record("Columns", [subtractions, additions]);
const lineOf = (name: LineName): unknown => module17072.Line[`create_${name}`]();

const mapOf = (lines: ColumnsByLine): unknown =>
  Object.entries(lines).reduce(
    (map, [name, columns]) => map.update(lineOf(name as LineName), columnsOf(columns)),
    dafny._dafny.Map.Empty,
  );

function alimonyOf(alimony: Alimony | undefined): unknown {
  if (alimony === undefined) return record("Alimony", [], "NoAlimony");
  const change =
    alimony.changed === undefined
      ? record("Change", [], "NotChanged")
      : record("Change", [alimony.changed], "ChangedToTheNewLaw");
  return record("Alimony", [cents(alimony.amount), alimony.agreement, change]);
}

const businessOf = (parts: BusinessParts): unknown =>
  record("BusinessDifferences", [
    columnsOf(parts.contractor),
    parts.federalCredits,
    parts.cannabisExpenses,
    parts.californiaCredits,
    columnsOf(parts.otherForms),
  ]);

const giftsOf = (gifts: Gifts): unknown => record("Gifts", Object.values(gifts).map(cents));

const contractorOf = (contractor: ScheduleFacts["contractor"]): unknown =>
  contractor === undefined
    ? record("Contractor", [], "SameUnderBothLaws")
    : record("Contractor", Object.values(contractor).map(cents), "EmployeeInCalifornia");

/* The fields of `Facts` before the business lines, in order. */
const incomeFacts = (facts: ScheduleFacts): unknown[] => [
  dafnyStatus(dafny, facts.status),
  record("FederalReturn", Object.values(facts.federal)),
  facts.scheduleA === undefined
    ? record("PartII", [], "NotCompleted")
    : record("PartII", [record("ScheduleA", Object.values(facts.scheduleA))], "Completed"),
  facts.sumOfPartnersAgi,
  facts.militaryPayOutsideCalifornia,
  facts.tribalMilitaryPay,
  facts.tribalEarnings,
  contractorOf(facts.contractor),
  ...[facts.employerHsaPayments, facts.hsaInterest, facts.hsaDividends].map(cents),
  seq(
    facts.moves.map((move) =>
      record("Move", [
        move.milesToNewWorkplace,
        move.milesToOldWorkplace,
        move.meetsTimeTest,
        cents(move.householdGoods),
        cents(move.travel),
        move.miles,
        cents(move.paidByEmployer),
      ]),
    ),
  ),
  cents(facts.usInterest),
  facts.savingsBondExclusion,
  cents(facts.tier2RailroadBenefits),
  record("TwoPeople", facts.militaryRetirement),
  record("TwoPeople", facts.survivorAnnuity),
  alimonyOf(facts.alimonyReceived),
  alimonyOf(facts.alimonyPaid),
  record("CanceledHomeLoan", Object.values(facts.canceledHomeLoan)),
  cents(facts.employerStudentLoanPayments),
  cents(facts.msaRolledIntoHsa),
  cents(facts.federalReliefPayments),
  record("EducationAccount", [
    cents(facts.educationAccount.distributed),
    cents(facts.educationAccount.earnings),
  ]),
  cents(facts.studentLoanInterestPaid),
  record("Section1231", [facts.section1231.gain, facts.section1231.lossesOfEarlierYears]),
];

const otherFacts = (facts: ScheduleFacts): unknown[] => [
  businessOf(facts.business),
  businessOf(facts.rentalsAndEntities),
  columnsOf(facts.trustsAndRemics),
  businessOf(facts.farm),
  mapOf(facts.stated),
  mapOf(facts.fromOtherForms),
  mapOf(facts.partnerAmounts),
  seq(
    facts.lossCarryovers.map((loss) =>
      record("LossCarryover", [loss.year, loss.amount, loss.disaster, loss.freeOfSuspension]),
    ),
  ),
  facts.hsaPaidMedicalExpenses,
  facts.hsaPaidButNotDeductible,
  record("HomeLoans", Object.values(facts.homeLoans)),
  facts.investmentInterest,
  giftsOf(facts.gifts),
  giftsOf(facts.giftsWithHeritageCredit),
  record("CollegeAccess", Object.values(facts.collegeAccess).map(cents)),
  facts.conservationIsCapitalGain,
  ...[
    facts.employeeExpenses,
    facts.taxPreparationFees,
    facts.investmentFees,
    facts.otherExpenses,
    facts.otherItemizedAdjustment,
  ].map(cents),
  facts.itemizedAfterTheLimit,
  facts.dependentOfAnother,
  facts.earnedIncome,
  facts.spouseItemizes,
];

const dafnyFacts = (facts: ScheduleFacts): any =>
  record("Facts", [...incomeFacts(facts), ...otherFacts(facts)]);

const AMOUNT_NAMES = Object.keys(AMOUNT_FIELDS) as AmountName[];

function check(facts: ScheduleFacts, lines: ScheduleLines): Violation[] {
  const snapshot = record("ReturnSnapshot", [
    mapOf(lines.columns),
    ...AMOUNT_NAMES.map((name) => lines.amounts[name]),
  ]);
  return violationsOf(law.Check__CA__RTC__17072(dafnyFacts(facts), snapshot));
}

/* === One return === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const passing = new Map<string, [ScheduleFacts, ScheduleLines, Evaluated]>();
const reached = new Map<string, string[]>();

/*
 * Federal income, the itemized total when federal Schedule A is complete, and the last line. Column B or
 * C of line 27 is blank with no difference.
 */
const keyLines = (facts: ScheduleFacts): string[] => [
  AMOUNT_FIELDS.line27A,
  AMOUNT_FIELDS.line30,
  ...(facts.scheduleA === undefined ? [] : [AMOUNT_FIELDS.line28]),
];

/* A gap that the engine reports on a line of the schedule, other than "nothing says that this applies". */
function gapOn(result: Evaluated): string | undefined {
  const formId = scheduleOf(result);
  for (const field of result.forms.get(formId ?? "")?.fields ?? []) {
    const found = field.result as
      { ok: boolean; unsupported?: boolean; assumedNone?: boolean; reason?: string } | undefined;
    if (found?.ok === false && found.unsupported === true && found.assumedNone !== true)
      return `engine gap at ${field.fieldId}: ${found.reason}`;
  }
  return undefined;
}

const sameAmount = (first: unknown, second: number): boolean =>
  (first as { toNumber(): number }).toNumber() === second;

/* Which limits and conflicts the return reaches: with each one, the amounts differ from the rule below it. */
function rulesReached(facts: ScheduleFacts, lines: ScheduleLines): Array<[string, boolean]> {
  const values = dafnyFacts(facts);
  const partII = facts.scheduleA !== undefined;
  const allowed = law.CaliforniaGifts(values);
  const afterCredits = law.Clause__17053__30__e__GiftsWithoutCredits(values);
  const gifts = (names: string[], from: any) =>
    names.reduce((sum, name) => sum + from[`dtor_${name}`].toNumber(), 0);
  const giftNames = ["cash", "property", "capitalGain", "conservation"];
  const toOthers = ["cashToOthers", "propertyToOthers", "capitalGainToOthers"];
  const loans = facts.homeLoans;
  const debt = loans.toBuyOrImprove + loans.otherDebt;
  const separate = facts.status === "married_filing_separately" ? 2 : 1;
  const hasLosses = facts.lossCarryovers.length > 0;
  const magi = law.Clause__17276__24__d__2__ModifiedAgi(values).toNumber();
  const medical = lines.columns.P4?.additions ?? 0;
  return [
    ["Part II completed", partII],
    [
      "§ 17220(c): the federal limit on state and local taxes binds",
      (lines.columns.P5e?.additions ?? 0) > 0,
    ],
    [
      "§ 170(b)(1): gifts to public charities above 50 or 30 percent",
      gifts(giftNames, afterCredits) > gifts(["cash", "property", "capitalGain"], allowed),
    ],
    [
      "§ 170(b)(1): gifts to other organizations above their limit",
      gifts(toOthers, afterCredits) > gifts(["others", "capitalGainToOthers"], allowed),
    ],
    [
      "§ 170(b)(1): cash above the 50 percent limit",
      afterCredits.dtor_cash.toNumber() > allowed.dtor_cash.toNumber(),
    ],
    [
      "§ 17053.30(e) or § 17053.87(c)(2): a gift with a credit",
      gifts(giftNames, afterCredits) !==
        giftNames.reduce(
          (sum, name) => sum + Math.round(facts.gifts[name as keyof Gifts] * 100),
          0,
        ),
    ],
    ["§ 17225(b): home loans above $750,000", debt > 750_000 / separate],
    ["§ 17225(b): home loans above $1,000,000", debt > 1_000_000 / separate],
    ["§ 17215.4: more medical expenses than the federal return", medical > 0],
    ["§ 17076(a): expenses above 2 percent", lines.amounts.line25 > 0],
    [
      "§ 17076(a): expenses all within 2 percent",
      lines.amounts.line22 > 0 && lines.amounts.line25 === 0,
    ],
    ["§ 17276: a loss carried over", hasLosses],
    ["§ 17276.24: modified AGI of $1,000,000 or more, with a loss", hasLosses && magi >= 1_000_000],
    [
      "§ 17276.24: the suspension applies to a loss",
      hasLosses && law.Clause__17276__24__a__Suspended(values, int(2025)),
    ],
    ["§ 17132.9: military retirement pay", facts.militaryRetirement.some((pay) => pay > 0)],
    ["§ 17144.5: a canceled home loan", facts.canceledHomeLoan.excludedByFederalLaw > 0],
    ["§ 17201.1(b): a move", facts.moves.length > 0],
    ["§ 17091: alimony of a new agreement", (lines.columns.B2a?.additions ?? 0) > 0],
    ["§ 17131.7: income of a tribal member", facts.tribalEarnings > 0],
    [
      "§ 17024.5(h)(2): AGI for the limits differs from Form 1040",
      !sameAmount(law.Clause__17024__5__h__2__LimitationAgi(values), facts.federal.agi),
    ],
    ["Partners whose two returns add to another AGI", facts.sumOfPartnersAgi !== facts.federal.agi],
    ["Line 30: a separate return whose spouse itemizes", separate === 2 && facts.spouseItemizes],
    ["Line 30: itemized deductions", lines.amounts.line30 === facts.itemizedAfterTheLimit],
  ];
}

const unnoticed = new Map<string, number>();

/* Each amount of the schedule's columns B and C and of lines 18 to 30. */
const changedFields = (result: Evaluated): string[] => {
  const all = [
    ...LINE_NAMES.flatMap((name) => [
      columnField(name, "subtractions"),
      columnField(name, "additions"),
    ]),
    ...Object.values(AMOUNT_FIELDS),
    "schedule-ca.5.page2.total_itemized_29",
  ].filter((fieldId) => fieldId !== undefined);
  const printed = scheduleFields(result);
  return all
    .filter((fieldId) => hasField(printed, fieldId))
    .map((id) => fieldOnSchedule(result, id));
};

function countUnnoticed(scenario: Scenario, result: Evaluated): void {
  const isNoticed = (changed: Evaluated) =>
    check(factsOf(scenario, changed), linesOnSchedule(changed)).length > 0;
  for (const fieldId of unnoticedChanges(result, changedFields(result), isNoticed))
    unnoticed.set(fieldId, (unnoticed.get(fieldId) ?? 0) + 1);
}

/*
 * Lines that the facts take from the schedule itself. $1,000 more on the line and on each total that
 * repeats it, at once, passes on every return in the count: the check compares the engine with itself.
 */
const LINE_8Z_TOTALS = ["1.line.b8z", "2.line.b9a", "2.line.b10", "3.line.c27"];
const SELF_CHECKS: Array<[what: string, plus: string[], minus: string[]]> = [
  [
    "line 8z, column B, with lines 9a, 10 and 27",
    LINE_8Z_TOTALS.map((stem) => `${stem}_subtractions`),
    [],
  ],
  [
    "line 8z, column C, with lines 9a, 10 and 27",
    LINE_8Z_TOTALS.map((stem) => `${stem}_additions`),
    [],
  ],
  [
    "line 12, column B, with lines 26 and 27",
    ["2.line.c12_subtractions", "3.line.c26_subtractions"],
    ["3.line.c27_subtractions"],
  ],
  [
    "line 12, column C, with lines 26 and 27",
    ["2.line.c12_additions", "3.line.c26_additions"],
    ["3.line.c27_additions"],
  ],
  [
    "Part II line 29 with line 30, where line 30 is line 29",
    ["5.page2.total_itemized_29", "5.page2.total_itemized_30_standard_or_itemized"],
    [],
  ],
];
const selfChecked = new Map<string, string[]>();

/* The return with $1,000 more on each box, also on a blank one. */
function withMore(result: Evaluated, changes: Map<string, number>): Evaluated {
  const formId = scheduleOf(result) ?? "";
  const form = result.forms.get(formId);
  if (form === undefined) return result;
  const fields = form.fields.map((field) => {
    const change = changes.get(field.fieldId);
    if (change === undefined) return field;
    const amount = field.result?.ok ? Number(field.result.value) : 0;
    return { ...field, result: { ok: true, value: amount + change } };
  });
  const forms = new Map(result.forms).set(formId, { ...form, fields } as typeof form);
  return { ...result, forms };
}

function countSelfChecks(scenario: Scenario, result: Evaluated): void {
  const { line30 } = linesOnSchedule(result).amounts;
  const itemized = line30 === factsOf(scenario, result).itemizedAfterTheLimit;
  for (const [what, plus, minus] of SELF_CHECKS) {
    if (what.startsWith("Part II") && !itemized) continue;
    const change = (stems: string[], amount: number): Array<[string, number]> =>
      stems.map((stem) => [fieldOnSchedule(result, `schedule-ca.${stem}`), amount]);
    const changed = withMore(result, new Map([...change(plus, 1000), ...change(minus, -1000)]));
    const passes = check(factsOf(scenario, changed), linesOnSchedule(changed)).length === 0;
    if (passes) selfChecked.set(what, [...(selfChecked.get(what) ?? []), scenario.name]);
  }
}

function sweepReturn(scenario: Scenario, result: Evaluated): void {
  const formId = scheduleOf(result);
  if (formId === undefined) {
    leftOut.push(
      `${scenario.name}: Schedule CA does not file, so there is no California difference`,
    );
    return;
  }
  const facts = factsOf(scenario, result);
  const fields = scheduleFields(result);
  const blank = keyLines(facts).filter((fieldId) => !hasField(fields, fieldId));
  if (blank.length > 0) {
    const missing = result.forms.get(formId)?.missingInputs ?? [];
    const reason = gapOn(result) ?? (missing.length > 0 ? `waits for ${missing}` : undefined);
    if (reason !== undefined) leftOut.push(`${scenario.name}: ${reason}`);
    else tracker.recordFail(`${scenario.name}: blank with no reason: ${blank.join(", ")}`);
    return;
  }
  const lines = linesOnSchedule(result);
  const violations = check(facts, lines);
  for (const [rule, isReached] of rulesReached(facts, lines))
    reached.set(rule, [...(reached.get(rule) ?? []), ...(isReached ? [scenario.name] : [])]);
  if (violations.length > 0) {
    tracker.recordFail(`${scenario.name}: ${violations.map(describeViolation).join("; ")}`);
    return;
  }
  tracker.recordPass();
  passing.set(scenario.name, [facts, lines, result]);
  countUnnoticed(scenario, result);
  countSelfChecks(scenario, result);
}

/* === The engine's functions, without a scenario === */

const NO_COLUMNS: Columns = { subtractions: 0, additions: 0 };

/* Gifts from 0 to 70 percent of an income, in each kind, against the engine's California worksheet. */
const GIFT_BASE = 100_000;
const GIFT_STEPS = [0, 15_000, 35_000, 70_000];

/* Each choice of an amount for each kind of gift. */
const giftMixes = (): Gifts[] =>
  (Object.keys(NO_GIFTS) as Array<keyof Gifts>).reduce<Gifts[]>(
    (mixes, kind) =>
      mixes.flatMap((mix) => GIFT_STEPS.map((amount) => ({ ...mix, [kind]: amount }))),
    [NO_GIFTS],
  );

function lawGifts(sample: ScheduleFacts, gifts: Gifts): { cash: number; property: number } {
  const values = dafnyFacts({
    ...sample,
    gifts,
    giftsWithHeritageCredit: NO_GIFTS,
    collegeAccess: { contribution: 0, inFederalDeduction: 0 },
    federal: { ...sample.federal, agi: GIFT_BASE },
    sumOfPartnersAgi: GIFT_BASE,
    militaryPayOutsideCalifornia: 0,
    tribalMilitaryPay: 0,
  });
  const allowed = law.CaliforniaGifts(values);
  const amount = (name: string) => allowed[`dtor_${name}`].toNumber() / 100;
  const cashToOthers = Math.min(amount("others"), gifts.cashToOthers);
  return {
    cash: amount("cash") + cashToOthers,
    property:
      amount("property") +
      amount("capitalGain") +
      amount("others") -
      cashToOthers +
      amount("capitalGainToOthers"),
  };
}

function compareGiftLimits(sample: ScheduleFacts): void {
  const mixes = giftMixes();
  const wrong = mixes.filter((gifts) => {
    const engine = californiaAllowedGifts(
      {
        conservation: gifts.conservation,
        capitalGainOther: gifts.capitalGainToOthers,
        cashOther: gifts.cashToOthers,
        noncashOther: gifts.propertyToOthers,
        capitalGainFifty: gifts.capitalGain,
        noncashFifty: gifts.property,
        cashFifty: gifts.cash,
      },
      [],
      GIFT_BASE,
    );
    const found = lawGifts(sample, gifts);
    return (
      Math.abs(engine.cash - found.cash) > 0.001 ||
      Math.abs(engine.noncash - found.property) > 0.001
    );
  });
  if (wrong.length > 0)
    tracker.recordFail(
      `gift limits: ${wrong.length} of ${mixes.length} mixes differ, first ${JSON.stringify(wrong[0])} law ${JSON.stringify(lawGifts(sample, wrong[0]))}`,
    );
  else tracker.recordPass();
  console.log(`Gift limits: ${mixes.length} mixes compared with californiaGiftLimits.ts`);
}

/*
 * The suspension test from its parts: the engine reads each line from the return, and the module gets
 * the same lines through the functions that build its facts. `read` holds the engine's field ids.
 */
const BUSINESS_PARTS: Array<[what: string, field: string]> = [
  ["Schedule 1 line 3", "schedule-ca.0.line.b3_federal"],
  ["line 3, column B", "schedule-ca.0.line.b3_subtractions"],
  ["line 3, column C", "schedule-ca.0.line.b3_additions"],
  ["Schedule 1 line 4", "schedule-ca.0.line.b4_federal"],
  ["line 4, column B", "schedule-ca.0.line.b4_subtractions"],
  ["line 4, column C", "schedule-ca.0.line.b4_additions"],
  ["Schedule 1 line 6", "schedule-ca.0.line.b6_federal"],
  ["line 6, column B", "schedule-ca.0.line.b6_subtractions"],
  ["line 6, column C", "schedule-ca.0.line.b6_additions"],
  ["Schedule E line 26", "schedule-e.0.line.26_total_income_or_loss"],
  ["Schedule E line 32", "schedule-e.1.line.32_total_partnership_s_corp_income"],
  ["Schedule E line 40", "schedule-e.1.line.40_net_farm_rental_income"],
  ["the gain of Form 4797", "gain"],
];

const NO_PARTS: BusinessParts = {
  contractor: NO_COLUMNS,
  federalCredits: 0,
  cannabisExpenses: 0,
  californiaCredits: 0,
  otherForms: NO_COLUMNS,
};

function lawSuspends(sample: ScheduleFacts, amounts: Record<string, number>, agi: number): boolean {
  const read: ReadLine = (_formId, suffix, columnA) =>
    amounts[columnA === undefined ? `schedule-e.${suffix}` : `schedule-ca.${columnA}`] ?? 0;
  const columns = (name: string): Columns => ({
    subtractions: amounts[`schedule-ca.0.line.${name}_subtractions`] ?? 0,
    additions: amounts[`schedule-ca.0.line.${name}_additions`] ?? 0,
  });
  return law.Clause__17276__24__a__Suspended(
    dafnyFacts({
      ...sample,
      federal: {
        ...sample.federal,
        agi,
        netOperatingLoss: 0,
        businessIncome: federalBusinessIncome(read),
      },
      sumOfPartnersAgi: agi,
      business: { ...NO_PARTS, otherForms: columns("b3") },
      rentalsAndEntities: NO_PARTS,
      trustsAndRemics: NO_COLUMNS,
      farm: { ...NO_PARTS, otherForms: columns("b6") },
      fromOtherForms: { B4: columns("b4") },
      partnerAmounts: {},
      stated: {},
      militaryPayOutsideCalifornia: 0,
      tribalMilitaryPay: 0,
      section1231: { gain: amounts.gain ?? 0, lossesOfEarlierYears: 0 },
    }),
    int(2025),
  );
}

function compareSuspension(sample: ScheduleFacts, result: Evaluated): void {
  let compared = 0;
  const compare = (what: string, amounts: Record<string, number>, agi: number) => {
    const engine = suspendedOf({ ...amounts, "form-1040.line.11b": agi }, {
      ...filingInfoOf(result),
      californiaSection1231Gain: { gain: amounts.gain ?? 0, waits: false, differs: false },
    } as unknown as Parameters<typeof suspendedOf>[1]);
    const suspended = lawSuspends(sample, amounts, agi);
    compared += 1;
    if (engine !== suspended)
      tracker.recordFail(`suspension, ${what}, AGI ${agi}: engine ${engine}, law ${suspended}`);
  };
  const base = "schedule-ca.0.line.b3_federal";
  for (const [what, field] of BUSINESS_PARTS) {
    for (const amount of [399_999, 400_000, 500_000]) {
      const amounts = {
        [base]: 600_000,
        ...(field === base ? { [base]: 600_000 + amount } : { [field]: amount }),
      };
      for (const agi of [999_999, 1_000_000, 1_500_000]) compare(`${what} ${amount}`, amounts, agi);
    }
  }
  tracker.recordPass();
  console.log(
    `Suspension test: ${compared} mixes of ${BUSINESS_PARTS.length} lines compared with 3805v/figures.ts`,
  );
}

/* === Worked examples, for rules that no scenario reaches === */

function workedExamples(facts: ScheduleFacts): void {
  const columns = (changed: ScheduleFacts, name: LineName): Columns => {
    const found = law.ExpectedColumns(dafnyFacts(changed), lineOf(name));
    return {
      subtractions: found.dtor_subtraction.toNumber(),
      additions: found.dtor_addition.toNumber(),
    };
  };
  const agi = (amount: number) => ({
    federal: { ...facts.federal, agi: amount },
    sumOfPartnersAgi: amount,
  });
  const loss = { year: 2020, amount: 80_000, disaster: false, freeOfSuspension: false };
  const disaster = { year: 2021, amount: 50_000, disaster: true, freeOfSuspension: true };
  const business = { ...facts, ...agi(1_500_000), lossCarryovers: [loss, disaster] };
  const suspended = { ...business, federal: { ...business.federal, businessIncome: 1_000_000 } };
  const gifts = {
    ...facts,
    ...agi(200_000),
    gifts: { ...NO_GIFTS, cash: 90_000, property: 60_000 },
  };
  const cashGifts = { ...(facts.scheduleA as object), cashGifts: 90_000, otherGifts: 60_000 };
  const loans = {
    interest: 60_000,
    toBuyOrImprove: 1_200_000,
    otherDebt: 0,
    valueOfHome: 1_500_000,
  };
  /* Business income near $1,000,000, and an estate's or trust's difference of $50,000 on line 5. */
  const withTrust = (businessIncome: number, trustsAndRemics: Columns): ScheduleFacts => ({
    ...business,
    lossCarryovers: [loss],
    federal: { ...business.federal, businessIncome },
    trustsAndRemics,
  });
  const borrower = (agiShown: number, change: Partial<ScheduleFacts["federal"]>) => ({
    ...facts,
    status: "single",
    federal: { ...facts.federal, agi: agiShown, ...change },
    sumOfPartnersAgi: agiShown,
    studentLoanInterestPaid: 2500,
  });
  const examples: Array<[what: string, changed: ScheduleFacts, name: LineName, expected: Columns]> =
    [
      [
        "wages of $1,500,000, no business: a loss of $80,000 counts",
        business,
        "B9b2",
        { ...NO_COLUMNS, subtractions: 80_000 },
      ],
      ["and business income of $1,000,000: it does not", suspended, "B9b2", NO_COLUMNS],
      [
        "and business income of $1,000,000: the disaster loss still does",
        suspended,
        "B9b1",
        { ...NO_COLUMNS, subtractions: 50_000 },
      ],
      [
        "AGI $200,000, cash $90,000 and property $60,000: $10,000 of the property",
        { ...gifts, scheduleA: cashGifts as ScheduleFacts["scheduleA"] },
        "P12",
        { ...NO_COLUMNS, subtractions: 50_000 },
      ],
      [
        "a home loan of $1,200,000: the interest on $1,100,000",
        {
          ...facts,
          homeLoans: loans,
          scheduleA: { ...facts.scheduleA!, mortgageInterest: 37_500 },
        },
        "P8a",
        { ...NO_COLUMNS, additions: 17_500 },
      ],
      [
        "business income of $980,000, and $50,000 more from a trust for California: the loss counts",
        withTrust(980_000, { subtractions: 0, additions: 50_000 }),
        "B9b2",
        { ...NO_COLUMNS, subtractions: 80_000 },
      ],
      [
        "business income of $1,000,000, and $50,000 less from a trust for California: it does not",
        withTrust(1_000_000, { subtractions: 50_000, additions: 0 }),
        "B9b2",
        NO_COLUMNS,
      ],
      [
        "a tribal servicemember with $95,000, $40,000 of it military pay: the whole $2,500, not $833",
        { ...borrower(94_167, { studentLoanInterest: 833 }), tribalMilitaryPay: 40_000 },
        "C21",
        { ...NO_COLUMNS, additions: 1667 },
      ],
      [
        "a servicemember of another state with $10,000 of military pay and $40,000 excluded under § 911: $90,000 counts",
        {
          ...borrower(60_000, { studentLoanInterest: 0, foreignExclusion: 40_000 }),
          militaryPayOutsideCalifornia: 10_000,
        },
        "C21",
        { ...NO_COLUMNS, additions: 1667 },
      ],
      [
        "the same with $40,000 of a foreign housing deduction and of possession income",
        {
          ...borrower(60_000, {
            studentLoanInterest: 0,
            foreignHousing: 15_000,
            possessionsExclusion: 25_000,
          }),
          militaryPayOutsideCalifornia: 10_000,
        },
        "C21",
        { ...NO_COLUMNS, additions: 1667 },
      ],
      [
        "retirement pay of both spouses, one limit",
        {
          ...facts,
          ...agi(200_000),
          status: "married_filing_jointly",
          militaryRetirement: [18_000, 9000],
        },
        "A5b",
        { ...NO_COLUMNS, subtractions: 20_000 },
      ],
      [
        "retirement pay with AGI of $125,001",
        { ...facts, ...agi(125_001), militaryRetirement: [18_000, 0] },
        "A5b",
        NO_COLUMNS,
      ],
    ];
  for (const [what, changed, name, expected] of examples) {
    const found = columns(changed, name);
    if (JSON.stringify(found) === JSON.stringify(expected)) tracker.recordPass();
    else tracker.recordFail(`example, ${what}: ${JSON.stringify(found)}`);
  }
  console.log(`Worked examples: ${examples.length}`);
}

/* The columns that are 0 on each checked return, so that no scenario tests their rule. */
function columnsNotReached(): string[] {
  const all = [...passing.values()].map(([, lines]) => lines.columns);
  return LINE_NAMES.flatMap((name) =>
    (["subtractions", "additions"] as Column[])
      .filter((column) => columnField(name, column) !== undefined)
      .filter((column) => all.every((columns) => (columns[name]?.[column] ?? 0) === 0))
      .map((column) => `${name} ${column === "subtractions" ? "B" : "C"}`),
  );
}

/* === Known differences between the engine and the law === */

type Change = (facts: Scenario["facts"]) => Scenario["facts"];

/* A new fact takes the category that the engine reads it in, when the engine checks one. */
const setFact = (
  facts: Scenario["facts"],
  key: string,
  value: unknown,
  category?: string,
): Scenario["facts"] => {
  const like = facts.find((fact) => fact.key === key) ?? {
    ...facts[0],
    ...(category === undefined ? {} : { category }),
  };
  return [
    ...facts.filter((fact) => fact.key !== key),
    { ...like, key, value } as (typeof facts)[0],
  ];
};
const changeFact = (facts: Scenario["facts"], key: string, change: object): Scenario["facts"] =>
  setFact(facts, key, { ...(facts.find((fact) => fact.key === key)?.value as object), ...change });
const withoutFacts = (facts: Scenario["facts"], prefix: string): Scenario["facts"] =>
  facts.filter(({ key }) => !key.startsWith(prefix));

interface KnownDifference {
  title: string;
  scenario: string;
  /* A change of the scenario's facts, for the engine and the module. */
  change?: Change;
  /* A fact that the engine has no question for, so only the module gets it. */
  moduleOnly?: Partial<ScheduleFacts>;
  clause: string;
  law: number;
  engine: number;
  /*
   * An error; a rule that the engine does not have, does not ask about and does not report; or a place
   * where the engine follows the form and the module follows the statute (a recorded conflict).
   */
  kind: "engine error" | "rule that the engine does not have" | "engine follows the worksheet";
}

const HERITAGE_GIFT = "charitable.noncash_gift.deer-creek-parcel";

/* Malind as a servicemember of Oregon with $40,000 of military pay and $2,500 of student loan interest. */
function servicemember(facts: Scenario["facts"], wages: number): Scenario["facts"] {
  const residency = changeFact(facts, "ca_residency.taxpayer", { militaryStationState: "CA" });
  const paid = changeFact(residency, "employer.valley-orchard", { box1: wages });
  const statement = { lenderName: "Example Servicing", box1: 2500, box2: false };
  const loan = setFact(paid, "lender.example.student_loan_interest", statement, "education");
  const answer = setFact(loan, "student_loan.claimed_as_dependent", false, "education");
  return setFact(answer, "ca_540nr.military_pay", 40_000, "wages");
}

/* Zarine, a tribal member on a reservation, with income of $95,000: $40,000 of it is military pay. */
function tribalServicemember(facts: Scenario["facts"]): Scenario["facts"] {
  const paid = changeFact(facts, "employer.cedar-hollow-casino", { box1: 65_050 });
  const statement = { lenderName: "Example Servicing", box1: 2500, box2: false };
  const loan = setFact(paid, "lender.example.student_loan_interest", statement, "education");
  const answer = setFact(loan, "student_loan.claimed_as_dependent", false, "education");
  return changeFact(answer, "ca_tribal_member.taxpayer", {
    exemptIncome: [{ source: "U.S. Navy", type: "military", amount: 40_000 }],
  });
}

/* A beneficiary of a trust with a business, whose California Schedule K-1 (541) shows $1,000 more income. */
function beneficiary(facts: Scenario["facts"]): Scenario["facts"] {
  const k1 = {
    form: "1041",
    entityName: "Example Family Trust",
    entityEin: "00-0004104",
    finalK1: false,
    amendedK1: false,
    isEstate: false,
    boxes: [{ box: "6", amount: 12_000 }],
  };
  const holding = {
    owner: "taxpayer",
    materiallyParticipated: true,
    allInvestmentAtRisk: true,
    californiaScheduleEAdjustment: 1000,
  };
  return setFact(
    setFact(facts, "k1.trust.example-family", k1, "k1"),
    "k1.holding.example-family",
    holding,
    "k1",
  );
}

/* Returns that no scenario has, where the engine and the module agree on each line. */
const AGREED_RETURNS: Array<
  [what: string, scenario: string, change: Change, name: LineName, amount: number]
> = [
  [
    "a servicemember's student loan interest",
    "malind",
    (facts) => servicemember(facts, 75_000),
    "C21",
    917,
  ],
  [
    "an employer's excess payments to a health savings account",
    "jordan",
    (facts) =>
      setFact(
        changeFact(facts, "employer.example-corp", { box12: [{ code: "W", amount: 6000 }] }),
        "hsa.excess_employer_in_wages",
        false,
      ),
    "A1h",
    4300,
  ],
  ["$1,000 more from a trust for California", "jordan", beneficiary, "B5", 1000],
];

async function checkAgreedReturns(): Promise<void> {
  for (const [what, name, change, lineName, expected] of AGREED_RETURNS) {
    const scenario = await scenarioNamed(name);
    const changed = { ...scenario, facts: change(scenario.facts) } as Scenario;
    const result = await wholeReturn(changed);
    const lines = linesOnSchedule(result);
    const found = check(factsOf(changed, result), lines);
    const amount = lines.columns[lineName]?.additions ?? 0;
    if (found.length > 0 || amount !== expected)
      tracker.recordFail(`${what}: ${found.map(describeViolation).join("; ")} (amount ${amount})`);
    else tracker.recordPass();
    console.log(`Agreed: ${what}, ${lineName} column C $${amount} (${name} with other facts)`);
  }
}

const KNOWN_DIFFERENCES: KnownDifference[] = [
  {
    title:
      "Line 11: cash gifts of $170,500 with AGI of $310,000 (55 percent). § 17250.1(b): 50 percent",
    scenario: "morgase",
    change: (facts) => setFact(facts, "charitable.cash", 170_500),
    clause: "17250.1(b)/II-L11",
    law: 15_500,
    engine: 0,
    kind: "engine error",
  },
  {
    title: "Line 12: an easement of $120,000 with AGI of $320,000. § 17250.1(c): 30 percent",
    scenario: "kari",
    change: (facts) =>
      changeFact(withoutFacts(facts, "ca_natural_heritage_contribution."), HERITAGE_GIFT, {
        propertyType: "conservation",
        fairMarketValue: 120_000,
        stateTaxCredit: 0,
      }),
    clause: "17250.1(c)/II-L12",
    law: 24_000,
    engine: 0,
    kind: "engine error",
  },
  {
    title: "Line 5b: military retirement pay of $10,300 with AGI of $17,800. § 17132.9(a)",
    scenario: "carter",
    moduleOnly: { militaryRetirement: [10_300, 0] },
    clause: "17087(b)/L5b",
    law: 10_300,
    engine: 0,
    kind: "rule that the engine does not have",
  },
  {
    title:
      "Line 8c: a home loan canceled while insolvent by $2,900. § 17144.5(a), IRC § 108(a)(1)(B)",
    scenario: "berowyn",
    change: (facts) =>
      changeFact(
        changeFact(facts, "canceled_debt.sierra-gold-home", { insolventBefore: true }),
        "canceled_debt.delta-auto",
        { insolventBefore: false },
      ),
    clause: "17144.5(a)/B-L8c",
    law: 22_100,
    engine: 25_000,
    kind: "engine error",
  },
  {
    title: "Line 8f: income of Form 8889, Part III. § 17215.4",
    scenario: "tcb-ca-009",
    change: (facts) =>
      setFact(facts, "hsa.last_month_rule_failure", {
        contributed: 4150,
        selfOnlyMonths: 6,
        familyMonths: 0,
      }),
    clause: "17215.4/B-L8f",
    law: 2430,
    engine: 855,
    kind: "engine error",
  },
  {
    title:
      "Part II line 4: $800 of the $2,400 that the account paid is for medicine without a prescription. IRC § 213(b)",
    scenario: "jisao",
    moduleOnly: { hsaPaidButNotDeductible: 800 },
    clause: "17215.4/II-L4",
    law: 1600,
    engine: 2400,
    kind: "rule that the engine does not have",
  },
  {
    title: "Line 8z: a federal wildfire relief payment of $5,000. § 17158.5",
    scenario: "morgase",
    moduleOnly: { federalReliefPayments: 5000 },
    clause: "17158.5, 17140.3/B-L8z",
    law: 5000,
    engine: 0,
    kind: "rule that the engine does not have",
  },
  {
    title:
      "Line 8z: $10,000 from a 529 account for a grade school, $3,000 of it earnings. § 17140.3(d)",
    scenario: "morgase",
    moduleOnly: { educationAccount: { distributed: 10_000, earnings: 3000 } },
    clause: "17158.5, 17140.3/B-L8z",
    law: 3000,
    engine: 0,
    kind: "rule that the engine does not have",
  },
  {
    title:
      "Line 21: a servicemember of another state, $2,500 of student loan interest, and a federal deduction of 0 because of $40,000 of military pay. § 17140.5(d)(2)",
    scenario: "malind",
    change: (facts) => servicemember(facts, 105_000),
    clause: "17140.5(d)(2)/C-L21",
    law: 2500,
    engine: 0,
    kind: "engine follows the worksheet",
  },
  {
    title:
      "Line 21: a tribal servicemember with income of $95,000, $40,000 of it military pay, and $2,500 of student loan interest. FTB Pub. 1001: the pay comes off first",
    scenario: "zarine",
    change: tribalServicemember,
    clause: "17140.5(d)(2)/C-L21",
    law: 1667,
    engine: 0,
    kind: "engine error",
  },
];

async function reportKnownDifferences(): Promise<void> {
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  for (const known of KNOWN_DIFFERENCES) {
    const scenario = await scenarioNamed(known.scenario);
    const facts = known.change === undefined ? scenario.facts : known.change(scenario.facts);
    const changed = { ...scenario, facts } as Scenario;
    const result = await wholeReturn(changed);
    const found = check(
      { ...factsOf(changed, result), ...known.moduleOnly },
      linesOnSchedule(result),
    );
    const line = found.find(({ clause }) => clause === known.clause);
    console.log(
      `  - ${known.title}: law $${line?.expected}, engine $${line?.actual} (${known.scenario}). ${known.kind}.`,
    );
    if (line?.expected !== known.law || line.actual !== known.engine)
      tracker.recordFail(
        `the known difference "${known.title}" changed: ${found.map(describeViolation).join("; ")}`,
      );
  }
}

/* === Negative tests === */

function expectClause(what: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((violation) => violation.clause === clause),
    `${what}: no violation from ${clause}, only [${found.map((one) => one.clause).join(", ")}]`,
  );
}

const ruleOf = (name: LineName): string => law.Rule(lineOf(name)).toVerbatimString(false);

const AMOUNT_RULES: Record<AmountName, string> = {
  line10A: "SchCA/B-L10",
  line26A: "SchCA/C-L26",
  line27A: "17072(a)/C-L27",
  partIILine5eA: "17220(c)/II-L5e",
  partIILine17A: "SchCA/II-L17",
  line18: "SchCA/II-L18",
  line22: "17076(c)/II-L22",
  line24: "17076(a)/II-L24",
  line25: "17076(a)/II-L25",
  line26: "SchCA/II-L26",
  line28: "SchCA/II-L28",
  line30: "17073.5/II-L30",
};

/* Each line of a passing return, changed by $1,000 and by $1, in each column. */
function negativeLines(name: string, facts: ScheduleFacts, lines: ScheduleLines): void {
  for (const lineName of LINE_NAMES) {
    for (const column of ["subtractions", "additions"] as Column[]) {
      if (columnField(lineName, column) === undefined) continue;
      for (const change of [1000, 1]) {
        const columns = lines.columns[lineName] ?? { subtractions: 0, additions: 0 };
        const wrong = {
          ...lines,
          columns: {
            ...lines.columns,
            [lineName]: { ...columns, [column]: columns[column] + change },
          },
        };
        expectClause(`${name} ${lineName} ${column}`, check(facts, wrong), ruleOf(lineName));
      }
    }
  }
  for (const amountName of AMOUNT_NAMES) {
    const wrong = {
      ...lines,
      amounts: { ...lines.amounts, [amountName]: lines.amounts[amountName] + 1000 },
    };
    expectClause(`${name} ${amountName}`, check(facts, wrong), AMOUNT_RULES[amountName]);
  }
}

/* The same lines with one wrong fact. */
function negativeFacts(name: string, facts: ScheduleFacts, lines: ScheduleLines): void {
  const federal = (change: Partial<ScheduleFacts["federal"]>) => ({
    federal: { ...facts.federal, ...change },
  });
  const { agi } = facts.federal;
  const changes: Array<[Partial<ScheduleFacts>, string]> = [
    [federal({ agi: agi + 1000 }), "17072(a)/C-L27"],
    [federal({ socialSecurity: 5000 }), "17087(a)/L6b"],
    [federal({ unemployment: 5000 }), "17083/B-L7"],
    [federal({ hsaDeduction: 500 }), "17215.4/C-L13"],
    [{ usInterest: facts.usInterest + 100 }, "17133/L2b"],
    [{ employerHsaPayments: 1000 }, "17131.4(a)/L1h"],
    [{ tier2RailroadBenefits: 500 }, "17087(b)/L5b"],
    [{ alimonyReceived: { amount: 900, agreement: 2021 } }, "17091/B-L2a"],
    [{ alimonyPaid: { amount: 900, agreement: 2021 } }, "17201.3/C-L19a"],
    [{ hsaPaidMedicalExpenses: agi }, "17215.4/II-L4"],
    [{ gifts: { ...facts.gifts, cash: 0 } }, "17250.1(b)/II-L11"],
    [{ gifts: { ...facts.gifts, conservation: agi } }, "17250.1(c)/II-L12"],
    [
      { homeLoans: { ...facts.homeLoans, toBuyOrImprove: 2_000_000, valueOfHome: 2_000_000 } },
      "17225(b)/II-L8a",
    ],
    [{ investmentFees: facts.investmentFees + 1000 }, "17076(c)/II-L22"],
    [{ itemizedAfterTheLimit: 1_000_000 }, "17073.5/II-L30"],
    [
      { lossCarryovers: [{ year: 2020, amount: 1000, disaster: false, freeOfSuspension: false }] },
      "17276.24/B-L9b2",
    ],
    [
      { lossCarryovers: [{ year: 2020, amount: 1000, disaster: true, freeOfSuspension: true }] },
      "17207.14(c)/B-L9b1",
    ],
  ];
  // Facts that the module does not accept: it must say so.
  const loss = { amount: 1000, disaster: false, freeOfSuspension: false };
  changes.push(
    [{ stated: { A6b: { subtractions: 100, additions: 0 } } }, "facts"],
    [{ fromOtherForms: { A1a: { subtractions: 100, additions: 0 } } }, "facts"],
    [
      {
        lossCarryovers: [
          { year: 2022, ...loss },
          { year: 2020, ...loss },
        ],
      },
      "facts",
    ],
    [{ tribalMilitaryPay: -1 }, "facts"],
  );
  for (const [change, clause] of changes)
    expectClause(`${name} ${Object.keys(change)}`, check({ ...facts, ...change }, lines), clause);
}

/* A separate return whose spouse itemizes takes line 29; with another answer it takes the larger. */
function negativeSpouse(): void {
  const [facts, lines] = passing.get("tcb-ca-007") ?? [];
  if (facts === undefined || lines === undefined) {
    tracker.recordNeg(false, "tcb-ca-007, the separate return, did not pass");
    return;
  }
  const small = { ...facts, itemizedAfterTheLimit: 3000 };
  const line30 = (amount: number) => ({ ...lines, amounts: { ...lines.amounts, line30: amount } });
  expectClause("spouse itemizes, $5,706", check(small, line30(5706)), "17073.5/II-L30");
  if (check(small, line30(3000)).some(({ clause }) => clause === "17073.5/II-L30"))
    tracker.recordFail("a separate return whose spouse itemizes does not take line 29");
  else tracker.recordPass();
}

/* A return with Part II and few other entries. */
const NEGATIVE_SAMPLE = "morgase";

function negativeTests(): void {
  const found = passing.get(NEGATIVE_SAMPLE);
  if (found === undefined) {
    tracker.recordNeg(false, `${NEGATIVE_SAMPLE}, the sample for the negative tests, did not pass`);
    return;
  }
  negativeLines(NEGATIVE_SAMPLE, found[0], found[1]);
  negativeFacts(NEGATIVE_SAMPLE, found[0], found[1]);
  negativeSpouse();
  workedExamples(found[0]);
  compareGiftLimits(found[0]);
  compareSuspension(found[0], found[2]);
}

async function main(): Promise<void> {
  const total = await forEachReturn(
    ["form-540", "form-540-2ez", "form-540nr", "schedule-ca", "schedule-ca-540nr"],
    tracker,
    leftOut,
    sweepReturn,
  );
  console.log(`2025 scenarios: ${total}`);
  console.log(`Returns checked: ${passing.size}`);
  console.log("Returns that reach each limit or rule:");
  for (const [rule, names] of reached)
    console.log(
      `  ${String(names.length).padStart(4)}  ${rule}${names.length > 0 && names.length < 9 ? ` (${names.join(", ")})` : ""}`,
    );
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log(`Single lines where $1,000 more passes: ${unnoticed.size}`);
  for (const [fieldId, found] of unnoticed)
    console.log(`  ${String(found).padStart(4)}  ${fieldId}`);
  console.log("The engine compared with itself: $1,000 more on these lines together passes:");
  for (const [what, names] of selfChecked)
    console.log(
      `  ${String(names.length).padStart(4)}  ${what}${names.length < 12 ? ` (${names.join(", ")})` : ""}`,
    );
  console.log("  A line that comes from another form passes when that form has the same error.");
  const notReached = columnsNotReached();
  console.log(`Columns that are 0 on each return (${notReached.length}): ${notReached.join(", ")}`);
  await reportKnownDifferences();
  await checkAgreedReturns();
  negativeTests();
  tracker.finish("CA-17072");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
