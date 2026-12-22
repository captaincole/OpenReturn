/*
 * California R&TC §§ 17041 and 17048, the tax of a resident: checks Form 540 lines 19, 31, 33 and 35,
 * with the two method boxes of line 31, on each 2025 scenario that files Form 540.
 *
 *   npx tsx formal/dafny/ca/sweeps/sweep17041.ts
 *
 * Where each field of `Facts` comes from:
 *   - The scenario: filingStatus (the decision, or the fact `filing_status.california`).
 *   - The engine says that Schedule G-1 files: hasLumpSumTax.
 *   - Engine lines, because another section figures them. CA_RTC_17041_TaxBrackets.dfy names the
 *     module that checks each one.
 *       californiaAgi: Form 540 line 17.       deductions: line 18.
 *       childTax: form FTB 3800 line 18.       parentsElectionTax: form FTB 3803 line 9, each child.
 *       exemptionCredits: line 32.             otherTax: line 34. No module checks line 34.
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
  describeViolation,
  files,
  forEachReturn,
  line,
  linesOf,
  loadModules,
  scenarioNamed,
  toDafny,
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

interface TaxFacts {
  status: string;
  californiaAgi: number;
  deductions: number;
  /* Undefined: form FTB 3800 does not file. */
  childTax: number | undefined;
  parentsElectionTax: number;
  exemptionCredits: number;
  hasLumpSumTax: boolean;
  otherTax: number;
}

interface Lines {
  line19: number;
  taxTableBox: boolean;
  rateScheduleBox: boolean;
  line31: number;
  line33: number;
  line35: number;
}

function check(facts: TaxFacts, lines: Lines): Violation[] {
  const childTax =
    facts.childTax === undefined
      ? module17041.ChildTax.create_NoForm3800()
      : module17041.ChildTax.create_OnForm3800(int(facts.childTax));
  return violationsOf(
    module17041.__default.Check__CA__RTC__17041(
      module17041.Facts.create_Facts(
        dafnyStatus(dafny, facts.status),
        int(facts.californiaAgi),
        int(facts.deductions),
        childTax,
        int(facts.parentsElectionTax),
        int(facts.exemptionCredits),
        facts.hasLumpSumTax,
        int(facts.otherTax),
      ),
      module17041.ReturnSnapshot.create_ReturnSnapshot(
        int(lines.line19),
        lines.taxTableBox,
        lines.rateScheduleBox,
        int(lines.line31),
        int(lines.line33),
        int(lines.line35),
      ),
    ),
  );
}

const lawTax = (status: string, income: number, hasLumpSumTax = false): number =>
  module17041.__default
    .Clause__17048__Tax(dafnyStatus(dafny, status), int(income), hasLumpSumTax)
    .toNumber();

/* === One return === */

const LINE_IDS = {
  line19: "form-540.line.19_taxable_income",
  line31: "form-540.line.31_tax_amount",
  line33: "form-540.line.33_tax_after_exemption_credits",
  line35: "form-540.line.35_total_tax_after_credits",
};
const KEY_LINES = [
  "form-540.line.17_ca_agi",
  "form-540.line.18_deductions",
  "form-540.line.32_exemption_credits",
  ...Object.values(LINE_IDS),
];

/*
 * Form FTB 3803 line 9, added for each child's form. The return holds the lines of the first child's
 * form only, so the total is the one that the engine keeps in its filing information.
 */
function parentsElectionTax(result: Evaluated): number {
  if (!files(result, "form-3803")) return 0;
  const { form3803Totals } = result.filingInfo as { form3803Totals?: { line9?: number } };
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
    californiaAgi: line(result, FORM, "line.17_ca_agi"),
    deductions: line(result, FORM, "line.18_deductions"),
    childTax: files(result, "form-3800-ca") ? num(child, childLine) : undefined,
    parentsElectionTax: parentsElectionTax(result),
    exemptionCredits: line(result, FORM, "line.32_exemption_credits"),
    hasLumpSumTax: files(result, "schedule-g-1"),
    otherTax: line(result, FORM, "line.34_tax_amount"),
  };
}

function linesOnForm(result: Evaluated): Lines {
  const fields = linesOf(result, FORM);
  return {
    line19: num(fields, LINE_IDS.line19),
    taxTableBox: bool(fields, "form-540.line.31_tax_from_tax_table"),
    rateScheduleBox: bool(fields, "form-540.line.31_tax_from_rate_schedule"),
    line31: num(fields, LINE_IDS.line31),
    line33: num(fields, LINE_IDS.line33),
    line35: num(fields, LINE_IDS.line35),
  };
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const passing = new Map<string, [TaxFacts, Lines]>();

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
  const method = lines.line19 <= TABLE_END ? "tax table" : "rate schedule";
  count(`${method}, ${statusGroup(facts.status)}`);
  if (lines.line19 > TABLE_END) count(`above $100,000, ${bracketOf(facts.status, lines.line19)}`);
  if (facts.childTax !== undefined) count("a child's tax from form FTB 3800");
  if (facts.parentsElectionTax > 0) count("tax from form FTB 3803");
  if (facts.hasLumpSumTax) count("§ 17048(b)(1), a return with Schedule G-1");
  if (facts.hasLumpSumTax && lines.line19 <= TABLE_END)
    count("§ 17048(b)(1), with $100,000 or less of taxable income");
  if (facts.exemptionCredits > lines.line31)
    count("exemption credits above the tax (line 33 is 0)");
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
  const violations = check(facts, lines);
  if (violations.length > 0) {
    tracker.recordFail(`${scenario.name}: ${violations.map(describeViolation).join("; ")}`);
    return;
  }
  tracker.recordPass();
  passing.set(scenario.name, [facts, lines]);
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
 * Above $100,000 the engine rounds the tax to the cent and then to the dollar (roundDollars in
 * engine/src/money.ts), as step 4 of the booklet does. § 18623(c) rounds the final amount only
 * (CA17041-ROUND-ONCE). So the engine's tax can be $1 more, and never differs in another way.
 * Pull request #1176 makes roundDollars round once. Remove this list then.
 */
const ENGINE_ROUNDS_CENTS_FIRST = {
  status: "single" as FilingStatus,
  income: 100_020,
  engine: 5741,
};

function compareEngineTax(): void {
  let same = 0;
  let oneDollarMore = 0;
  const compare = (status: FilingStatus, income: number) => {
    const engine = caTaxOnTaxableIncome(income, status);
    const law = lawTax(status, income);
    if (engine === law) same += 1;
    else if (income > TABLE_END && engine === law + 1) oneDollarMore += 1;
    else tracker.recordFail(`engine tax, ${status}, ${income}: engine ${engine}, law ${law}`);
  };
  for (const status of STATUSES) {
    for (const [low, high] of printedTable()) {
      compare(status, low);
      compare(status, high);
    }
    for (let income = TABLE_END + 1; income < 2_000_000; income += 997) compare(status, income);
  }
  tracker.recordPass();
  console.log(`Engine tax function: ${same} incomes equal, ${oneDollarMore} with $1 more (below)`);
}

/*
 * A return with a lump-sum tax and $50,040 of taxable income: scenario tuon with more interest.
 * § 17048(b)(1) takes it out of the table. The engine uses the table (540/tax.ts).
 */
const LUMP_SUM_INTEREST = 55_746;
const LUMP_SUM_DIFFERENCE = { income: 50_040, engine: 1535, law: 1537 };

async function lumpSumReturn(): Promise<{ income: number; engine: number; law: number }> {
  const scenario = await scenarioNamed("tuon");
  const facts = scenario.facts.map((fact) => {
    const value = fact.value as { box1?: number } | null;
    return value?.box1 === 8400 ? { ...fact, value: { ...value, box1: LUMP_SUM_INTEREST } } : fact;
  });
  const result = await wholeReturn({ ...scenario, facts } as Scenario);
  const income = line(result, FORM, "line.19_taxable_income");
  return {
    income,
    engine: line(result, FORM, "line.31_tax_amount"),
    law: lawTax("single", income, files(result, "schedule-g-1")),
  };
}

async function reportKnownDifferences(): Promise<void> {
  console.log("KNOWN DIFFERENCES between the engine and the law. No scenario reaches them:");
  const { status, income, engine } = ENGINE_ROUNDS_CENTS_FIRST;
  const cents = { engine: caTaxOnTaxableIncome(income, status), law: lawTax(status, income) };
  console.log(
    `  - Form 540 line 31, ${status}, $${income}: engine $${cents.engine}, law $${cents.law}. The tax is $5,740.498, and the engine rounds it to $5,740.50 first (CA17041-ROUND-ONCE; pull request #1176).`,
  );
  if (cents.engine !== engine || cents.law !== engine - 1)
    tracker.recordFail("the known difference CA17041-ROUND-ONCE changed or went away: update it");
  const lump = await lumpSumReturn();
  console.log(
    `  - Form 540 line 31, single with Schedule G-1, $${lump.income}: engine $${lump.engine} (tax table), law $${lump.law} (brackets). § 17048(b)(1) takes the return out of the table (CA17048-LUMP-SUM).`,
  );
  if (JSON.stringify(lump) !== JSON.stringify(LUMP_SUM_DIFFERENCE))
    tracker.recordFail("the known difference CA17048-LUMP-SUM changed or went away: update it");
}

/* === Negative tests === */

function expectClause(what: string, found: Violation[], suffix: string): void {
  tracker.recordNeg(
    found.some(({ clause }) => clause.endsWith(suffix)),
    `${what}: no violation from a clause ending in ${suffix}`,
  );
}

/* Each checked line of a passing return, changed by $1,000 and by $1, then two wrong facts. */
function negativeTests(name: string): void {
  const found = passing.get(name);
  if (found === undefined) {
    tracker.recordNeg(false, `${name}, the sample for the negative tests, did not pass`);
    return;
  }
  const [facts, lines] = found;
  for (const key of ["line19", "line31", "line33", "line35"] as const) {
    for (const change of [1000, 1, -1]) {
      const wrong = { ...lines, [key]: lines[key] + change };
      expectClause(`${name} ${key} ${change}`, check(facts, wrong), `/L${key.slice(4)}`);
    }
  }
  const boxes = { ...lines, taxTableBox: !lines.taxTableBox, rateScheduleBox: lines.taxTableBox };
  expectClause(`${name} method box`, check(facts, boxes), "/L31 Tax Table");
  expectClause(`${name} schedule box`, check(facts, boxes), "/L31 Tax Rate Schedule");
  const status = facts.status === "head_of_household" ? "single" : "head_of_household";
  expectClause(`${name} filing status`, check({ ...facts, status }, lines), "/L31");
  const income = { ...facts, californiaAgi: facts.californiaAgi + 1000 };
  expectClause(`${name} California AGI`, check(income, lines), "/L19");
}

async function main(): Promise<void> {
  const total = await forEachReturn([FORM, FORM_2EZ], tracker, leftOut, sweepReturn);
  console.log(`2025 scenarios: ${total}`);
  console.log(`Returns with Form 540 checked, 6 answers each: ${passing.size}`);
  console.log("Checked returns that reach each rule:");
  for (const [rule, found] of [...reached].sort())
    console.log(`  ${String(found).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  checkPrintedTable();
  checkPrintedSchedules();
  compareEngineTax();
  await reportKnownDifferences();
  const samples = [...passing];
  const onTable = samples.find(
    ([, [facts, lines]]) =>
      lines.taxTableBox && lines.line33 > 1000 && facts.childTax === undefined,
  );
  const onSchedule = samples.find(([, [, lines]]) => lines.rateScheduleBox && lines.line33 > 1000);
  for (const sample of [onTable, onSchedule]) negativeTests(sample?.[0] ?? "no return");
  tracker.finish("CA-17041");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
