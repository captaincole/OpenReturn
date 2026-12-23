/*
 * California R&TC §§ 17041 and 17048, the tax of a resident: checks Form 540 lines 7 to 11 and 13 to 35,
 * with the two method boxes of line 31, on each 2025 scenario that files Form 540.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep17041.ts
 *
 * Where each field of `Facts` comes from:
 *   - The scenario's facts and decisions: filingStatus, dependentOfAnother, spouseItemizes and
 *     personalExemptions (from the dates of birth and the answers on blindness and line 6).
 *   - The engine says that Schedule G-1 files: hasLumpSumTax.
 *   - Engine lines. No California sweep checks these amounts, so a wrong one passes here:
 *       federalAgi: Form 1040 line 11b, or Schedule RDP line 27, column D.
 *       scheduleCaColumnB, scheduleCaColumnC: Schedule CA (540) line 27.
 *       itemizedDeductions: Schedule CA (540) line 29.
 *       dependentExemptions: the count on Form 540 line 10.
 *       earnedIncome: the federal lines of the Standard Deduction Worksheet for Dependents.
 *       childTax: form FTB 3800 line 18.       parentsElectionTax: form FTB 3803 line 9, each child.
 *       otherTax: Form 540 line 34.
 *
 * Three checks do not need a scenario:
 *   - every amount of the printed 2025 tax table and of Schedules X, Y and Z, against the module;
 *   - the engine's tax function against the module, on both ends of each row of the table and on
 *     incomes above $100,000 in every bracket;
 *   - the known differences between the engine and the law, which are printed.
 */

import { DatabaseSync } from "node:sqlite";

import taxMod from "../../../../engine/src/state/ca/540/tax.js";
import type { FilingStatus } from "../../../../engine/src/values.js";
import { resolveMainRepoRoot, resolveRepoFile } from "../../scripts/generateSourceIds.mjs";
import { bool, hasField, num, SweepTracker } from "../../scripts/sweepHelpers.js";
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
  filingInfoOf,
  forEachReturn,
  line,
  linesOf,
  loadModules,
  personalExemptions,
  scenarioNamed,
  toDafny,
  unnoticedChanges,
  violationsOf,
  wholeReturn,
  type Evaluated,
  type Scenario,
  type Violation,
} from "./californiaReturns.js";

const { caTaxOnTaxableIncome } =
  taxMod as typeof import("../../../../engine/src/state/ca/540/tax.js");

const TABLE_END = 100_000;
const FORM = "form-540";
const FORM_2EZ = "form-540-2ez";

/* === The compiled module === */

const dafny = loadModules(["CA__RTC__17041__TaxBrackets"]);
const module17041 = dafny.CA__RTC__17041__TaxBrackets;
const int = (value: number) => toDafny(dafny, value);

const FACT_ORDER = [
  ...["filingStatus", "federalAgi", "scheduleCaColumnB", "scheduleCaColumnC", "itemizedDeductions"],
  ...["dependentOfAnother", "earnedIncome", "spouseItemizes", "personalExemptions"],
  ...["dependentExemptions", "childTax", "parentsElectionTax", "hasLumpSumTax", "otherTax"],
];

interface TaxFacts {
  status: string;
  federalAgi: number;
  scheduleCaColumnB: number;
  scheduleCaColumnC: number;
  itemizedDeductions: number;
  dependentOfAnother: boolean;
  earnedIncome: number;
  spouseItemizes: boolean;
  personalExemptions: number;
  dependentExemptions: number;
  /* Undefined: form FTB 3800 does not file. */
  childTax: number | undefined;
  parentsElectionTax: number;
  hasLumpSumTax: boolean;
  otherTax: number;
}

/*
 * The checked lines, in the order of the Dafny snapshot. `lines7to9` adds three amounts, and
 * `scheduleCaLine30` is line 18 again on a return with no Schedule CA (540).
 */
const LINE_IDS = {
  lines7to9: "form-540.line.7_personal_exemption_amount",
  line10: "form-540.line.10_dependent_exemption_amount",
  line11: "form-540.line.11_total_exemption_amount",
  line13: "form-540.line.13_federal_agi",
  line14: "form-540.line.14_ca_adjustments_subtractions",
  line15: "form-540.line.15_ca_agi_before_additions",
  line16: "form-540.line.16_ca_adjustments_additions",
  line17: "form-540.line.17_ca_agi",
  scheduleCaLine30: "schedule-ca.5.page2.total_itemized_30_standard_or_itemized",
  line18: "form-540.line.18_deductions",
  line19: "form-540.line.19_taxable_income",
  taxTableBox: "form-540.line.31_tax_from_tax_table",
  rateScheduleBox: "form-540.line.31_tax_from_rate_schedule",
  line31: "form-540.line.31_tax_amount",
  line32: "form-540.line.32_exemption_credits",
  line33: "form-540.line.33_tax_after_exemption_credits",
  line35: "form-540.line.35_total_tax_after_credits",
} as const;
type LineName = keyof typeof LINE_IDS;
const LINE_NAMES = Object.keys(LINE_IDS) as LineName[];
const AMOUNT_NAMES = LINE_NAMES.filter((name) => !name.endsWith("Box"));
const MAY_BE_BLANK = ["line10", "scheduleCaLine30"];
const KEY_LINES = AMOUNT_NAMES.filter((name) => !MAY_BE_BLANK.includes(name)).map(
  (name) => LINE_IDS[name],
);

type Lines = Record<LineName, number | boolean>;

function check(facts: TaxFacts, lines: Lines): Violation[] {
  const { status, childTax, ...rest } = facts;
  const child =
    childTax === undefined
      ? module17041.ChildTax.create_NoForm3800()
      : module17041.ChildTax.create_OnForm3800(int(childTax));
  const values: Record<string, unknown> = {
    ...rest,
    filingStatus: dafnyStatus(dafny, status),
    childTax: child,
  };
  return violationsOf(
    module17041.__default.Check__CA__RTC__17041(
      module17041.Facts.create_Facts(...FACT_ORDER.map((name) => toDafny(dafny, values[name]))),
      module17041.ReturnSnapshot.create_ReturnSnapshot(
        ...LINE_NAMES.map((name) => toDafny(dafny, lines[name])),
      ),
    ),
  );
}

const lawTax = (status: string, income: number, hasLumpSumTax = false): number =>
  module17041.__default
    .Clause__17048__Tax(dafnyStatus(dafny, status), int(income), hasLumpSumTax)
    .toNumber();

/* === One return === */

/*
 * Form FTB 3803 line 9, added for each child's form. The return holds the lines of the first child's
 * form only, so the total is the one that the engine keeps in its filing information.
 */
function parentsElectionTax(result: Evaluated): number {
  if (!files(result, "form-3803")) return 0;
  const { form3803Totals } = filingInfoOf(result) as { form3803Totals?: { line9?: number } };
  if (form3803Totals?.line9 === undefined)
    throw new Error("form FTB 3803 files with no total of line 9");
  return form3803Totals.line9;
}

function factsOf(scenario: Scenario, result: Evaluated): TaxFacts {
  const child = linesOf(result, "form-3800-ca");
  const childLine = "form-3800-ca.0.line.18_child_tax";
  if (files(result, "form-3800-ca") && !hasField(child, childLine))
    throw new Error("form FTB 3800 files with line 18 blank");
  return {
    status: californiaStatus(scenario),
    federalAgi: federalAgi(result),
    scheduleCaColumnB: line(result, "schedule-ca", "3.line.c27_subtractions"),
    scheduleCaColumnC: line(result, "schedule-ca", "3.line.c27_additions"),
    itemizedDeductions: line(result, "schedule-ca", "5.page2.total_itemized_29"),
    dependentOfAnother: dependentOfAnother(scenario),
    earnedIncome: earnedIncome(result),
    spouseItemizes: factValue(scenario, "filing_status.spouse_itemizes") === true,
    personalExemptions: personalExemptions(scenario),
    dependentExemptions: line(result, FORM, "line.10_dependent_exemption_count"),
    childTax: files(result, "form-3800-ca") ? num(child, childLine) : undefined,
    parentsElectionTax: parentsElectionTax(result),
    hasLumpSumTax: files(result, "schedule-g-1"),
    otherTax: line(result, FORM, "line.34_tax_amount"),
  };
}

const BLIND_AND_SENIOR = [
  "form-540.line.8_blind_exemption_amount",
  "form-540.line.9_senior_exemption_amount",
];

function linesOnForm(result: Evaluated): Lines {
  const fields = { ...linesOf(result, FORM), ...linesOf(result, "schedule-ca") };
  const read = (name: LineName) =>
    name.endsWith("Box") ? bool(fields, LINE_IDS[name]) : num(fields, LINE_IDS[name]);
  const lines = Object.fromEntries(LINE_NAMES.map((name) => [name, read(name)])) as Lines;
  const others = BLIND_AND_SENIOR.reduce((total, fieldId) => total + num(fields, fieldId), 0);
  return {
    ...lines,
    lines7to9: Number(lines.lines7to9) + others,
    scheduleCaLine30: files(result, "schedule-ca") ? lines.scheduleCaLine30 : lines.line18,
  };
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const passing = new Map<string, [TaxFacts, Lines]>();
let checkedReturns = 0;

/* Which rules the checked returns reach. */
const SEPARATE_OR_SINGLE = ["single", "married_filing_separately"];
const statusGroup = (status: string): string => {
  if (SEPARATE_OR_SINGLE.includes(status)) return "single or separate";
  return status === "head_of_household" ? "head of household" : "joint or surviving spouse";
};
const reached = new Map<string, number>();
const count = (rule: string) => reached.set(rule, (reached.get(rule) ?? 0) + 1);

function bracketOf(status: string, income: number): string {
  const brackets = module17041.__default.Clause__17041__Brackets(
    dafnyStatus(dafny, status),
    int(2025),
  );
  const rows = Array.from({ length: brackets.length }, (_unused, index) => brackets[index]);
  const row = rows.filter(({ dtor_over }) => income > dtor_over.toNumber()).at(-1) ?? rows[0];
  return `${(row.dtor_rate.toNumber() / 100).toFixed(1)} percent bracket`;
}

function countRules(facts: TaxFacts, lines: Lines): void {
  const [income, tax, credits] = [lines.line19, lines.line31, lines.line32].map(Number);
  const reaches: Array<[rule: string, isReached: boolean]> = [
    [`${income <= TABLE_END ? "tax table" : "rate schedule"}, ${statusGroup(facts.status)}`, true],
    [`above $100,000, ${bracketOf(facts.status, income)}`, income > TABLE_END],
    ["a child's tax from form FTB 3800", facts.childTax !== undefined],
    ["tax from form FTB 3803", facts.parentsElectionTax > 0],
    ["§ 17048(b)(1), a return with Schedule G-1", facts.hasLumpSumTax],
    ["itemized deductions on line 18", facts.itemizedDeductions === lines.line18],
    ["§ 17054.1, exemption credits limited", credits < Number(lines.line11)],
    ["exemption credits above the tax (line 33 is 0)", credits > tax],
  ];
  for (const [rule, isReached] of reaches) if (isReached) count(rule);
}

/* Each amount from line 7 to line 35, and the lines of Schedule CA (540) that the facts read. */
const CHANGED_LINES = [
  ...Object.values(LINE_IDS),
  ...BLIND_AND_SENIOR,
  "form-540.line.10_dependent_exemption_count",
  "form-540.line.34_tax_amount",
  "schedule-ca.3.line.c27_subtractions",
  "schedule-ca.3.line.c27_additions",
  "schedule-ca.5.page2.total_itemized_29",
];
const unnoticed = new Map<string, number>();

/*
 * The differences between the engine and the law on a scenario. tuon files Schedule G-1 with $2,694 of
 * taxable income. § 17048(b)(1) takes it out of the table, so the brackets give its tax and the box of
 * the Tax Rate Schedules is the one to check. The engine checks the box of the table. The tax is $27
 * from both. The sweep fails when a difference here changes or goes away.
 */
const KNOWN_ON_SCENARIOS: Record<string, string[]> = {
  tuon: ["540/L31 Tax Table: law 0, return 1", "540/L31 Tax Rate Schedule: law 1, return 0"],
};
const knownSeen: string[] = [];

/* The violations that no known difference explains. A listed difference that is gone is a failure. */
function unexplained(name: string, found: string[]): string[] {
  const known = KNOWN_ON_SCENARIOS[name] ?? [];
  for (const each of known) {
    if (!found.includes(each))
      tracker.recordFail(`${name}: the known difference changed or went away: ${each}`);
    knownSeen.push(`${name}, ${each}`);
  }
  return found.filter((each) => !known.includes(each));
}

function countUnnoticed(scenario: Scenario, result: Evaluated, found: string[]): void {
  const isNoticed = (changed: Evaluated) => {
    const now = check(factsOf(scenario, changed), linesOnForm(changed)).map(describeViolation);
    return now.join() !== found.join();
  };
  for (const fieldId of unnoticedChanges(result, CHANGED_LINES, isNoticed))
    unnoticed.set(fieldId, (unnoticed.get(fieldId) ?? 0) + 1);
}

function sweepReturn(scenario: Scenario, result: Evaluated): void {
  if (files(result, FORM_2EZ))
    leftOut.push(`${scenario.name}: Form 540 2EZ files. Its own tax table is not in the module`);
  if (!files(result, FORM)) return;
  const { blank, reason } = blankLines(result, FORM, KEY_LINES);
  if (blank.length > 0) {
    if (reason === undefined)
      tracker.recordFail(`${scenario.name}: blank with no reason: ${blank.join(", ")}`);
    else leftOut.push(`${scenario.name}: ${reason}`);
    return;
  }
  const facts = factsOf(scenario, result);
  const lines = linesOnForm(result);
  countRules(facts, lines);
  const found = check(facts, lines).map(describeViolation);
  const violations = unexplained(scenario.name, found);
  checkedReturns += 1;
  if (violations.length > 0) {
    tracker.recordFail(`${scenario.name}: ${violations.join("; ")}`);
    return;
  }
  tracker.recordPass();
  if (found.length === 0) passing.set(scenario.name, [facts, lines]);
  countUnnoticed(scenario, result, found);
}

/* === The printed table and schedules === */

const STATUS_OF_COLUMN = ["single", "married_filing_jointly", "head_of_household"];
const STATUSES: FilingStatus[] = [
  "single",
  "married_filing_jointly",
  "married_filing_separately",
  "head_of_household",
  "qualifying_surviving_spouse",
];

/* The amounts of a printed row: "$1 $50 $0 $0 $0" is 1, 50, 0, 0 and 0. */
const amountsIn = (text: string): number[] =>
  (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((digits) => Number(digits.replaceAll(",", "")));

function textOf(blockIds: string): string[] {
  const path = resolveRepoFile("canon/.data/corpus.db", resolveMainRepoRoot());
  return new DatabaseSync(path, { readOnly: true })
    .prepare("SELECT text FROM ref_blocks WHERE block_id LIKE ?")
    .all(blockIds)
    .flatMap(({ text }) => String(text).split("\n"));
}

/* Rows of the 2025 table: at least, but not over, and the tax in the three columns. */
function printedTable(): number[][] {
  const rows = textOf("ca-540nr-booklet-2025::sec::if-your-taxable%")
    .filter((text) => /^\$?[\d,]+(?: \$?[\d,]+){4}$/.test(text.trim()))
    .map(amountsIn);
  return rows.sort(([first], [second]) => first - second);
}

function checkPrintedTable(): void {
  const rows = printedTable();
  const starts = rows.every(([low], index) => low === (index === 0 ? 1 : rows[index - 1][1] + 1));
  if (rows.length !== 1001 || !starts || rows.at(-1)?.[1] !== TABLE_END)
    tracker.recordFail(`the printed table does not cover $1 to $100,000 (${rows.length} rows)`);
  let compared = 0;
  for (const [low, high, ...taxes] of rows) {
    for (const [column, printed] of taxes.entries()) {
      const status = STATUS_OF_COLUMN[column];
      const found = [low, high].map((income) => lawTax(status, income));
      compared += 1;
      if (found.some((tax) => tax !== printed))
        tracker.recordFail(
          `table, ${status}, ${low} to ${high}: prints ${printed}, module ${found}`,
        );
    }
  }
  tracker.recordPass();
  console.log(`Printed tax table: ${rows.length} rows, ${compared} amounts compared`);
}

/* A row of Schedule X, Y or Z: "11,079 26,264 110.79 + 2.00% 11,079" is over, start and percent. */
function printedSchedules(): number[][] {
  const rows = ["schedule-x::b01", "head-of-household-2::b01"].flatMap((block) =>
    textOf(`ca-540nr-booklet-2025::sec::${block}`).filter((text) => text.includes("% ")),
  );
  return rows.map((text) => {
    const amounts = amountsIn(text);
    return [amounts.at(-1) ?? NaN, amounts.at(-3) ?? NaN, amounts.at(-2) ?? NaN];
  });
}

function checkPrintedSchedules(): void {
  const printed = printedSchedules().map((row) => row.join(" "));
  const figured = STATUS_OF_COLUMN.flatMap((status) => {
    const brackets = module17041.__default.Clause__17041__Brackets(
      dafnyStatus(dafny, status),
      int(2025),
    );
    return Array.from({ length: brackets.length }, (_unused, index) => {
      const start = module17041.__default.TaxAtStart(
        brackets,
        int(index),
        module17041.__default.ACTIVE__START__AMOUNT__RULE.dtor_chosen,
      );
      const { dtor_over: over, dtor_rate: rate } = brackets[index];
      return [over.toNumber(), start.toNumber() / 10_000, rate.toNumber() / 100].join(" ");
    });
  });
  const wrong = printed.filter((row, index) => row !== figured[index]);
  if (printed.length !== 27 || figured.length !== 27 || wrong.length > 0)
    tracker.recordFail(`Schedules X, Y and Z: ${printed.length} rows, differences: ${wrong}`);
  else tracker.recordPass();
  console.log(`Schedules X, Y and Z: ${printed.length} rows, over, start amount and rate compared`);
}

/* === The engine's tax function === */

/*
 * The incomes above $100,000 hold ones where step 4 of the schedules, which rounds to the cent before
 * the dollar, changes the tax: $100,020 single is $5,740.498, so $5,741 (CA17041-SCHEDULE-CENTS). The
 * engine does it in roundDollars (engine/src/money.ts). Pull request #1176 makes roundDollars round
 * once, which would make the engine's tax $5,740 and fail this check. The tax from the schedules must
 * keep the step then.
 */
const STEP_4_EXAMPLE = { income: 100_020, tax: 5741 };

function compareEngineTax(): void {
  let compared = 0;
  const compare = (status: FilingStatus, income: number) => {
    const [engine, law] = [caTaxOnTaxableIncome(income, status), lawTax(status, income)];
    compared += 1;
    if (engine !== law)
      tracker.recordFail(`engine tax, ${status}, ${income}: engine ${engine}, law ${law}`);
  };
  for (const status of STATUSES) {
    for (const [low, high] of printedTable()) {
      compare(status, low);
      compare(status, high);
    }
    for (let income = TABLE_END + 1; income < 2_000_000; income += 997) compare(status, income);
  }
  compare("single", STEP_4_EXAMPLE.income);
  if (lawTax("single", STEP_4_EXAMPLE.income) !== STEP_4_EXAMPLE.tax)
    tracker.recordFail(`the tax on $100,020 is not $${STEP_4_EXAMPLE.tax}`);
  tracker.recordPass();
  console.log(`Engine tax function: ${compared} incomes compared with the module`);
}

/*
 * A return with a lump-sum tax and $50,040 of taxable income: scenario tuon with more interest.
 * § 17048(b)(1) takes it out of the table, so the law has the box of the Tax Rate Schedules and the tax
 * from them. The engine uses the table and checks its box (540/tax.ts). Lines 33 and 35 follow.
 */
const LUMP_SUM_INTEREST = 55_746;
const LUMP_SUM_TAX = { engine: 1535, law: 1537 };
const LUMP_SUM_DIFFERENCE = {
  income: 50_040,
  clauses: [
    "540/L31 Tax Table: law 0, return 1",
    "540/L31 Tax Rate Schedule: law 1, return 0",
    "17041, 17048/L31: law 1537, return 1535",
    "540/L33: law 1231, return 1229",
    "540/L35: law 2201, return 2199",
  ],
};

async function lumpSumReturn(): Promise<[TaxFacts, Lines]> {
  const scenario = await scenarioNamed("tuon");
  const facts = scenario.facts.map((fact) => {
    const value = fact.value as { box1?: number } | null;
    return value?.box1 === 8400 ? { ...fact, value: { ...value, box1: LUMP_SUM_INTEREST } } : fact;
  });
  const changed = { ...scenario, facts } as Scenario;
  const result = await wholeReturn(changed);
  return [factsOf(changed, result), linesOnForm(result)];
}

/* The same return as the law has it passes. With the box of the table and the law's tax, it does not. */
function lumpSumMethods(facts: TaxFacts, lines: Lines): void {
  const more = LUMP_SUM_TAX.law - LUMP_SUM_TAX.engine;
  const lawful = {
    ...lines,
    taxTableBox: false,
    rateScheduleBox: true,
    line31: LUMP_SUM_TAX.law,
    line33: Number(lines.line33) + more,
    line35: Number(lines.line35) + more,
  };
  const found = check(facts, lawful);
  if (found.length === 0) tracker.recordPass();
  else tracker.recordFail(`Schedule G-1, lawful: ${found.map(describeViolation).join("; ")}`);
  const twoMethods = { ...lawful, taxTableBox: true, rateScheduleBox: false };
  expectClause("Schedule G-1, table box", check(facts, twoMethods), "/L31 Tax Table");
  expectClause("Schedule G-1, no schedule box", check(facts, twoMethods), "/L31 Tax Rate Schedule");
}

async function reportKnownDifference(): Promise<void> {
  console.log("KNOWN DIFFERENCES between the engine and the law on scenarios (no dollars):");
  for (const each of knownSeen) console.log(`  - ${each}`);
  console.log("KNOWN DIFFERENCE between the engine and the law. No scenario reaches it:");
  const [facts, lines] = await lumpSumReturn();
  const found = { income: lines.line19, clauses: check(facts, lines).map(describeViolation) };
  console.log(
    `  - Form 540, single with Schedule G-1, taxable income $${found.income}. § 17048(b)(1) takes the return out of the table (CA17048-LUMP-SUM):`,
  );
  for (const each of found.clauses) console.log(`      ${each}`);
  if (JSON.stringify(found) !== JSON.stringify(LUMP_SUM_DIFFERENCE))
    tracker.recordFail("the known difference CA17048-LUMP-SUM changed or went away: update it");
  lumpSumMethods(facts, lines);
}

/* === Negative tests === */

function expectClause(what: string, found: Violation[], suffix: string): void {
  tracker.recordNeg(
    found.some(({ clause }) => clause.endsWith(suffix)),
    `${what}: no violation from a clause ending in ${suffix}`,
  );
}

const suffixOf = (name: LineName): string => {
  if (name === "scheduleCaLine30") return "/Schedule CA L30";
  return name === "lines7to9" ? "/L7 to 9" : `/L${name.slice("line".length)}`;
};

/* Each checked line of a passing return, changed by $1,000 and by $1, then two wrong facts. */
function negativeTests(name: string): void {
  const found = passing.get(name);
  if (found === undefined) {
    tracker.recordNeg(false, `${name}, the sample for the negative tests, did not pass`);
    return;
  }
  const [facts, lines] = found;
  for (const key of AMOUNT_NAMES) {
    for (const change of [1000, 1, -1]) {
      const wrong = { ...lines, [key]: Number(lines[key]) + change };
      expectClause(`${name} ${key} ${change}`, check(facts, wrong), suffixOf(key));
    }
  }
  const boxes = { ...lines, taxTableBox: !lines.taxTableBox, rateScheduleBox: lines.taxTableBox };
  expectClause(`${name} method box`, check(facts, boxes), "/L31 Tax Table");
  expectClause(`${name} schedule box`, check(facts, boxes), "/L31 Tax Rate Schedule");
  const status = facts.status === "head_of_household" ? "single" : "head_of_household";
  const wrongFacts: Array<[Partial<TaxFacts>, string]> = [
    [{ status }, "/L31"],
    [{ federalAgi: facts.federalAgi + 1000 }, "/L13"],
    [{ scheduleCaColumnB: facts.scheduleCaColumnB + 1000 }, "/L14"],
    [{ itemizedDeductions: 1_000_000 }, "/L18"],
    [{ personalExemptions: facts.personalExemptions + 1 }, "/L11"],
    [{ otherTax: facts.otherTax + 1000 }, "/L35"],
    [{ personalExemptions: -1 }, "/facts"],
    [{ otherTax: -1 }, "/facts"],
  ];
  for (const [change, suffix] of wrongFacts)
    expectClause(`${name} ${Object.keys(change)}`, check({ ...facts, ...change }, lines), suffix);
}

async function main(): Promise<void> {
  const total = await forEachReturn([FORM, FORM_2EZ], tracker, leftOut, sweepReturn);
  console.log(`2025 scenarios: ${total}`);
  console.log(
    `Returns with Form 540 checked, ${LINE_NAMES.length} answers each: ${checkedReturns}`,
  );
  console.log("Checked returns that reach each rule:");
  for (const [rule, found] of [...reached].sort())
    console.log(`  ${String(found).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log(
    "Lines where $1,000 more passes, and on how many returns (inputs that nothing repeats):",
  );
  for (const [fieldId, found] of unnoticed)
    console.log(`  ${String(found).padStart(4)}  ${fieldId}`);
  checkPrintedTable();
  checkPrintedSchedules();
  compareEngineTax();
  await reportKnownDifference();
  const samples = [...passing];
  const onTable = samples.find(
    ([, [facts, lines]]) =>
      lines.taxTableBox && Number(lines.line33) > 1000 && facts.childTax === undefined,
  );
  const onSchedule = samples.find(
    ([, [, lines]]) => lines.rateScheduleBox && Number(lines.line33) > 1000,
  );
  for (const sample of [onTable, onSchedule]) negativeTests(sample?.[0] ?? "no return");
  tracker.finish("CA-17041");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
