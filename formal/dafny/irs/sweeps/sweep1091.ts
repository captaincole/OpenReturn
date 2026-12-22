/*
 * Runs the § 1091 module (wash sales) on every 2025 scenario, and on the published examples.
 *
 * The engine does not look for wash sales. It takes the disallowed loss from the broker or the person
 * (Form 1099-B box 1g, `adjustmentCode` and `adjustmentAmount` of the trade fact). So this script has
 * two parts that prove different things:
 *
 *   1. The engine: what Form 8949 and Schedule D do with the stated amount. For each sale stated with
 *      code W: columns (d) to (h) of its row. For each page and each Schedule D line with such a sale:
 *      its four totals. For every other sale: its row prints no code W.
 *   2. The rule: which shares replace which, the loss disallowed, the basis and the holding period. No
 *      engine code does this. It runs on the examples of 26 CFR §§ 1.1091-1 and 1.1091-2, Pub. 550, the
 *      Form 1099-B instructions and the published rulings, with their real dates.
 *
 * Where each fact of part 1 comes from: the trade facts (proceeds, basis, code, adjustment) and the
 * stated basis next to them. Nothing comes from an engine line. The engine's copy plan is used only to
 * find the row and the page on which a sale prints.
 *
 * For information, part 2 also runs on the sales that each scenario lists, with their purchase dates. It
 * prints a sale that is a wash sale on those dates alone and has no code W. This is a question about the
 * facts, not about the engine, so it is not a failure. A replacement that was not sold in the year is not
 * in the facts, so an empty list does not say that the returns have no wash sales.
 *
 * Known differences between the engine and the law are in KNOWN_DIFFERENCES, with their amounts. They do
 * not count as passed. A changed amount, a difference that goes away, and any other difference fail.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import factsMod from "../../../../engine/src/facts/index.js";
import registryMod from "../../../../engine/src/registry.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { hasField, num, str, SweepTracker } from "../../scripts/sweepHelpers.js";

const { isTradeFact, parseTradeFact } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
/* The declared type of evaluateScenarioForms leaves out the context that it returns. */
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  ctx: Parameters<typeof evaluateForm>[1];
};
type EvaluatedForm = ReturnType<typeof evaluateForm>;
type Fields = Record<string, unknown>;

const TAX_YEAR = 2025;
const FORM_8949 = "form-8949";
const SCHEDULE_D = "schedule-d";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, TaxCore, IRC__1091__WashSales })`,
  { require: createRequire(resolve(here, "../../../package.json")), console, process, Buffer },
);
const wash = dafny.IRC__1091__WashSales;
const checks = wash.__default;

const big = (value: number): unknown => new dafny.BigNumber(Math.trunc(value));
const text = (value: string): unknown => dafny._dafny.Seq.UnicodeFromString(value);
const list = (values: unknown[]): unknown => dafny._dafny.Seq.of(...values);
const cents = (amount: number): number => Math.round(amount * 100);

interface Violation {
  clause: string;
  law: number;
  found: number;
}

const violationsOf = (seq: { length: number; [index: number]: any }): Violation[] =>
  Array.from({ length: seq.length }, (_unused, index) => ({
    clause: seq[index].dtor_clause.toVerbatimString(false),
    law: seq[index].dtor_expected.toNumber(),
    found: seq[index].dtor_actual.toNumber(),
  }));

const textOf = (violations: Violation[]): string =>
  violations.map(({ clause, law, found }) => `${clause}: law ${law}, return ${found}`).join("; ");

const tracker = new SweepTracker();
const leftOut: string[] = [];
const information: string[] = [];

/* === Part 1: Form 8949 and Schedule D === */

interface Row {
  proceeds: number;
  basis: number;
  codes: string;
  adjustment: number;
}

interface Totals {
  d: number;
  e: number;
  g: number;
  h: number;
}

interface PrintedRow extends Totals {
  codeW: boolean;
}

const isWash = ({ codes }: Row): boolean => codes.includes("W");

const rowFacts = (row: Row): unknown =>
  wash.RowFacts.create_RowFacts(
    big(cents(row.proceeds)),
    big(cents(row.basis)),
    isWash(row),
    row.codes.replaceAll("W", "") !== "",
    big(cents(row.adjustment)),
  );

const checkRow = (row: Row, { codeW, d, e, g, h }: PrintedRow): Violation[] =>
  violationsOf(
    checks.Check__IRC__1091__Form8949Row(
      rowFacts(row),
      wash.RowLines.create_RowLines(codeW, big(d), big(e), big(g), big(h)),
    ),
  );

const checkTotals = (rows: Row[], { d, e, g, h }: Totals): Violation[] =>
  violationsOf(
    checks.Check__IRC__1091__ScheduleDLine(
      list(rows.map(rowFacts)),
      wash.TotalLines.create_TotalLines(big(d), big(e), big(g), big(h)),
    ),
  );

/* The engine accepts a stated amount that no loss supports. Both amounts are in cents. */
const KNOWN_DIFFERENCES: Record<string, string> = {
  "case more than the loss, sale made-1": "1091(a) limit: law 200000, return 250000",
  "case a gain, sale made-1": "1091(a) limit: law -200000, return 50000",
  "case negative, sale made-1": "8949 code W: law 0, return -120000",
};
const met = new Set<string>();

function record(label: string, violations: Violation[]): boolean {
  const known = KNOWN_DIFFERENCES[label];
  if (known !== undefined) {
    met.add(label);
    if (textOf(violations) === known) console.log(`KNOWN DIFFERENCE ${label}: ${known}`);
    else tracker.recordFail(`${label}: expected "${known}", got "${textOf(violations)}"`);
    return false;
  }
  if (violations.length === 0) tracker.recordPass();
  else tracker.recordFail(`${label}: ${textOf(violations)}`);
  return violations.length === 0;
}

const factNumber = (scenario: Scenario, key: string): number | undefined => {
  const value = scenario.facts.find((fact) => fact.key === key)?.value;
  return typeof value === "number" ? value : undefined;
};

interface Sale {
  tradeId: string;
  account: string;
  description: string;
  quantity?: number;
  dateAcquired?: string;
  dateSold: string;
  row: Row;
  /* Why the row cannot be read from the facts alone. */
  problem?: string;
}

function salesOf(scenario: Scenario): Sale[] {
  return scenario.facts.filter(isTradeFact).flatMap((fact) => {
    const parsed = parseTradeFact(fact);
    if (parsed === null) return [];
    const { trade } = parsed;
    const basis = trade.costBasis ?? factNumber(scenario, `${fact.key}.reported_basis`);
    const problem =
      trade.foreignCurrency !== undefined
        ? "in a foreign currency"
        : basis === undefined && trade.basisColumnBlank !== true
          ? "no basis stated"
          : undefined;
    return [
      {
        tradeId: trade.tradeId,
        account: parsed.accountSlug,
        description: trade.description,
        quantity: trade.quantity ?? factNumber(scenario, `${fact.key}.quantity`),
        dateAcquired: trade.dateAcquired,
        dateSold: trade.dateSold,
        row: {
          proceeds: trade.proceeds,
          basis: basis ?? 0,
          codes: (trade.adjustmentCode ?? "").toUpperCase(),
          adjustment: trade.adjustmentAmount ?? 0,
        },
        ...(problem !== undefined && { problem }),
      },
    ];
  });
}

const fieldsOf = (form: EvaluatedForm | undefined): Fields =>
  Object.fromEntries(
    (form?.fields ?? []).flatMap((each) =>
      each.result?.ok ? [[each.fieldId, each.result.value]] : [],
    ),
  );

const files = (form: EvaluatedForm | undefined): boolean =>
  form?.mustFile?.ok === true && form.mustFile.value === true;

/* The engine's reason for a blank field; undefined when it gives none. */
function gapOf(form: EvaluatedForm | undefined, fieldId: string): string | undefined {
  const result = form?.fields.find((each) => each.fieldId === fieldId)?.result;
  if (result === undefined || result.ok) return undefined;
  const gap = result as { unsupported?: boolean; behindGap?: unknown; reason?: string };
  return gap.unsupported === true || gap.behindGap !== undefined
    ? (gap.reason ?? "no reason")
    : undefined;
}

interface PlannedPage {
  box: string;
  rows: Array<{ trade: { tradeId: string } }>;
}
interface PlannedCopy {
  partI?: PlannedPage;
  partII?: PlannedPage;
}

interface Page extends PlannedPage {
  form: EvaluatedForm;
  prefix: string;
  label: string;
}

/* Every page of every copy of Form 8949. The first copy is on the return; the printer makes the others. */
function pagesOf(result: Evaluated): Page[] {
  const first = result.forms.get(FORM_8949);
  if (first === undefined || !files(first)) return [];
  const info = result.ctx.filingInfo as { form8949Copies?: PlannedCopy[] };
  const spec = getFormSpec(FORM_8949);
  const shared = {
    fieldResults: new Map(
      [...result.forms].flatMap(([formId, form]) =>
        formId === FORM_8949 ? [] : form.fields.map((each) => [each.fieldId, each.result] as const),
      ),
    ),
    formMustFiles: new Map([...result.forms].map(([formId, form]) => [formId, form.mustFile])),
    settling: true,
  };
  return (info.form8949Copies ?? []).flatMap((copy, index) => {
    const filingInfo = spec.copies?.select(result.ctx.filingInfo, index);
    const form =
      index === 0
        ? first
        : evaluateForm(FORM_8949, { ...result.ctx, filingInfo }, result.catalog, shared);
    const page = (planned: PlannedPage | undefined, prefix: string): Page[] =>
      planned === undefined
        ? []
        : [{ ...planned, form, prefix, label: `copy ${index + 1}, ${planned.box}` }];
    return [
      ...page(copy.partI, `${FORM_8949}.0.part1`),
      ...page(copy.partII, `${FORM_8949}.1.part2`),
    ];
  });
}

const counts = {
  scenarios: 0,
  noSale: 0,
  noWash: 0,
  washReturns: 0,
  washRows: 0,
  otherRows: 0,
  pages: 0,
  lines: 0,
};
const reached = new Map<string, number>();
const reach = (rule: string, isReached: boolean): void => {
  reached.set(rule, (reached.get(rule) ?? 0) + (isReached ? 1 : 0));
};

/* A checked row of the scenarios, for the negative tests. */
const passing = new Map<string, { row: Row; printed: PrintedRow }>();

/* A number that must be there: a blank with a reason is left out, and a blank with none fails. */
function readAll(
  label: string,
  form: EvaluatedForm | undefined,
  ids: Record<keyof Totals, string>,
): Totals | undefined {
  const fields = fieldsOf(form);
  const blank = Object.values(ids).filter((id) => !hasField(fields, id));
  if (blank.length > 0) {
    const gap = blank.map((id) => gapOf(form, id)).find((reason) => reason !== undefined);
    if (gap === undefined) tracker.recordFail(`${label}: blank: ${blank.join(", ")}`);
    else leftOut.push(`${label}: engine gap: ${gap.slice(0, 160)}`);
    return undefined;
  }
  return {
    d: num(fields, ids.d),
    e: num(fields, ids.e),
    g: num(fields, ids.g),
    h: num(fields, ids.h),
  };
}

function sweepRow(label: string, page: Page, position: number, sale: Sale): void {
  const at = `${page.prefix}.row${position + 1}`;
  const codeW = str(fieldsOf(page.form), `${at}_adjustment_code`).includes("W");
  if (!isWash(sale.row)) {
    counts.otherRows += 1;
    if (codeW) tracker.recordFail(`${label}: prints code W, and the sale states none`);
    return;
  }
  const amounts = readAll(label, page.form, {
    d: `${at}_proceeds`,
    e: `${at}_cost_basis`,
    g: `${at}_adjustment_amount`,
    h: `${at}_gain_loss`,
  });
  if (amounts === undefined) return;
  counts.washRows += 1;
  const { proceeds, basis, adjustment, codes } = sale.row;
  const loss = cents(basis) - cents(proceeds);
  reach("a part of the loss is disallowed", adjustment > 0 && cents(adjustment) < loss);
  reach("the whole loss is disallowed (the limit binds)", cents(adjustment) === loss);
  reach("code W with another code", codes !== "W");
  reach(
    "an amount with cents",
    [proceeds, basis, adjustment].some((each) => cents(each) % 100),
  );
  const printed = { ...amounts, codeW };
  if (record(label, checkRow(sale.row, printed))) passing.set(label, { row: sale.row, printed });
}

/* Schedule D line, and the two boxes of Form 8949 that it adds. */
const LINES: ReadonlyArray<[line: string, boxes: string[]]> = [
  ["1b", ["partI.boxA", "partI.boxG"]],
  ["2", ["partI.boxB", "partI.boxH"]],
  ["3", ["partI.boxC", "partI.boxI"]],
  ["8b", ["partII.boxD", "partII.boxJ"]],
  ["9", ["partII.boxE", "partII.boxK"]],
  ["10", ["partII.boxF", "partII.boxL"]],
];

function sweepLine(scenario: string, result: Evaluated, line: string, sales: Sale[]): void {
  const label = `${scenario}, Schedule D line ${line}`;
  const at = `${SCHEDULE_D}.0.line.${line}`;
  const totals = readAll(label, result.forms.get(SCHEDULE_D), {
    d: `${at}_proceeds`,
    e: `${at}_cost`,
    g: `${at}_adjustments`,
    h: `${at}_gain_loss`,
  });
  if (totals === undefined) return;
  counts.lines += 1;
  const rows = sales.map(({ row }) => row);
  record(label, checkTotals(rows, totals));
}

async function sweepScenario(scenario: Scenario): Promise<void> {
  const sales = salesOf(scenario);
  if (sales.length === 0) {
    counts.noSale += 1;
    return;
  }
  informAboutDates(scenario.name, sales);
  const formIds = [
    ...new Set([...scenario.forms.map(({ formId }) => formId), FORM_8949, SCHEDULE_D]),
  ];
  const result = (await evaluateScenarioForms(scenario, formIds)) as Evaluated;
  const byId = new Map(sales.map((sale) => [sale.tradeId, sale]));
  const pages = pagesOf(result);
  const printed = new Set(pages.flatMap(({ rows }) => rows.map(({ trade }) => trade.tradeId)));
  const washSales = sales.filter(({ row }) => isWash(row));
  counts[washSales.length > 0 ? "washReturns" : "noWash"] += 1;
  for (const { tradeId } of washSales)
    if (!printed.has(tradeId))
      tracker.recordFail(`${scenario.name}, sale ${tradeId}: not on Form 8949`);

  const salesOfPage = new Map<Page, Sale[] | undefined>();
  for (const page of pages) {
    const here = page.rows.map(({ trade }) => byId.get(trade.tradeId));
    const known = here.filter((sale) => sale !== undefined);
    salesOfPage.set(page, known.length === here.length ? known : undefined);
    here.forEach((sale, position) => {
      if (sale === undefined) return;
      const label = `${scenario.name}, sale ${sale.tradeId}`;
      if (sale.problem !== undefined && isWash(sale.row)) leftOut.push(`${label}: ${sale.problem}`);
      else sweepRow(label, page, position, sale);
    });
  }

  const hasWash = (page: Page): boolean =>
    page.rows.some(({ trade }) => washSales.some(({ tradeId }) => tradeId === trade.tradeId));
  const unreadable = (found: Array<Sale[] | undefined>): string | undefined => {
    if (found.includes(undefined)) return "a row comes from another fact than a trade";
    return found.flatMap((each) => each ?? []).find(({ problem }) => problem !== undefined)
      ?.problem;
  };
  for (const page of pages.filter(hasWash)) {
    const label = `${scenario.name}, Form 8949 ${page.label}, line 2`;
    const reason = unreadable([salesOfPage.get(page)]);
    if (reason !== undefined) {
      leftOut.push(`${label}: ${reason}`);
      continue;
    }
    const totals = readAll(label, page.form, {
      d: `${page.prefix}.totals_proceeds`,
      e: `${page.prefix}.totals_cost_basis`,
      g: `${page.prefix}.totals_adjustment_amount`,
      h: `${page.prefix}.totals_gain_loss`,
    });
    if (totals === undefined) continue;
    counts.pages += 1;
    const rows = (salesOfPage.get(page) ?? []).map(({ row }) => row);
    record(label, checkTotals(rows, totals));
  }
  for (const [line, boxes] of LINES) {
    const ofLine = pages.filter(({ box }) => boxes.includes(box));
    if (!ofLine.some(hasWash)) continue;
    const found = ofLine.map((page) => salesOfPage.get(page));
    const reason = unreadable(found);
    if (reason !== undefined) leftOut.push(`${scenario.name}, Schedule D line ${line}: ${reason}`);
    else
      sweepLine(
        scenario.name,
        result,
        line,
        found.flatMap((each) => each ?? []),
      );
  }
}

/* === Part 2: the matching === */

type Seller =
  | "Investor"
  | "DealerInOrdinaryCourse"
  | "TraderNotDealer"
  | "MarkedToMarket"
  | "MoneyMarketRedemption";

interface BlockInput {
  security?: string;
  optionOn?: string;
  /* Blocks of one purchase have one number; a block has a number of its own when it is left out. */
  purchase?: number;
  person?: number;
  ira?: boolean;
  manner?: "Purchase" | "TaxedExchange" | "Otherwise";
  bought?: string;
  optionEntered?: string;
  shares: number;
  cost: number;
  sold?: string;
  price?: number;
  seller?: Seller;
}

const DAY = 86_400_000;
const dayNumber = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / DAY;
const dayOf = (iso: string | undefined): unknown =>
  iso === undefined ? wash.Day.create_NoDay() : wash.Day.create_On(big(dayNumber(iso)));

function blockOf(input: BlockInput, index: number): unknown {
  const person = big(input.person ?? 1);
  return wash.Block.create_Block(
    text(input.security ?? "stock"),
    text(input.optionOn ?? ""),
    big(input.purchase ?? 1000 + index),
    input.ira === true ? wash.Owner.create_IraOf(person) : wash.Owner.create_Person(person),
    wash.Manner[`create_${input.manner ?? "Purchase"}`](),
    dayOf(input.bought),
    dayOf(input.optionEntered),
    big(input.shares),
    big(input.cost),
    input.sold === undefined
      ? wash.Sale.create_Held()
      : wash.Sale.create_Sold(
          big(dayNumber(input.sold)),
          big(input.price ?? 0),
          wash.Seller[`create_${input.seller ?? "Investor"}`](),
        ),
  );
}

const factsOf = (blocks: BlockInput[], sameDayOrderKnown = false): unknown =>
  wash.Facts.create_Facts(list(blocks.map(blockOf)), sameDayOrderKnown);

type Period = [sold: number, replacement: number, shares: number, days: number];

interface Answer {
  disallowed: number[];
  basis: number[];
  periods: Period[];
}

const answerOf = ({ disallowed, basis, periods }: Answer): unknown =>
  wash.ReturnSnapshot.create_ReturnSnapshot(
    list(disallowed.map(big)),
    list(basis.map(big)),
    list(periods.map((period) => wash.AddedPeriod.create_AddedPeriod(...period.map(big)))),
  );

const checkMatching = (blocks: BlockInput[], answer: Answer, orderKnown = false): Violation[] =>
  violationsOf(checks.Check__IRC__1091(factsOf(blocks, orderKnown), answerOf(answer)));

/* The module's own answer, for the information about dates. */
const disallowedBy = (blocks: BlockInput[]): number[] => {
  const facts = factsOf(blocks);
  if (!checks.ValidFacts(facts)) return blocks.map(() => 0);
  const { dtor_disallowed: found } = checks.RequiredReturn(facts);
  return blocks.map((_block, index) => found[index].toNumber());
};

interface Example extends Answer {
  name: string;
  blocks: BlockInput[];
  orderKnown?: boolean;
  /* Another answer that must be refused, and the clause that refuses it. */
  wrong?: { answer: Partial<Answer>; clause: string };
}

const days = (from: string, to: string): number => dayNumber(to) - dayNumber(from);

const OLD = { bought: "2020-01-02", shares: 100, cost: 10_000 };

const EXAMPLES: Example[] = [
  {
    name: "26 CFR 1.1091-1(h) example 1",
    blocks: [
      { bought: "1954-12-01", shares: 100, cost: 10_000, sold: "1955-01-03", price: 9_000 },
      { bought: "1954-12-15", shares: 100, cost: 9_000 },
    ],
    disallowed: [1_000, 0],
    basis: [10_000, 10_000],
    periods: [[0, 1, 100, days("1954-12-01", "1955-01-03")]],
  },
  {
    name: "26 CFR 1.1091-1(h) example 2 (Pub. 550, more or less stock, example 1)",
    blocks: [
      { bought: "1954-09-21", shares: 100, cost: 5_000, sold: "1955-01-03", price: 4_000 },
      { bought: "1954-12-21", shares: 50, cost: 2_750 },
      { bought: "1954-12-27", shares: 25, cost: 1_125 },
    ],
    disallowed: [750, 0, 0],
    basis: [5_000, 3_250, 1_375],
    periods: [
      [0, 1, 50, days("1954-09-21", "1955-01-03")],
      [0, 2, 25, days("1954-09-21", "1955-01-03")],
    ],
    wrong: { answer: { disallowed: [1_000, 0, 0] }, clause: "1091(a)" },
  },
  {
    name: "26 CFR 1.1091-1(h) example 3 (Pub. 550, more or less stock, example 2)",
    blocks: [
      { bought: "1954-09-15", shares: 100, cost: 5_000, sold: "1956-02-01", price: 4_000 },
      { bought: "1956-02-15", shares: 50, cost: 2_000 },
      { bought: "1956-02-16", shares: 50, cost: 2_000 },
      { bought: "1956-02-17", shares: 50, cost: 2_000 },
      { bought: "1956-02-18", shares: 50, cost: 2_000 },
    ],
    disallowed: [1_000, 0, 0, 0, 0],
    basis: [5_000, 2_500, 2_500, 2_000, 2_000],
    periods: [
      [0, 1, 50, days("1954-09-15", "1956-02-01")],
      [0, 2, 50, days("1954-09-15", "1956-02-01")],
    ],
    wrong: { answer: { basis: [5_000, 2_250, 2_250, 2_250, 2_250] }, clause: "1091(d)" },
  },
  {
    name: "26 CFR 1.1091-2(a) example 1",
    blocks: [
      { bought: "1935-01-02", shares: 1, cost: 100, sold: "1955-01-15", price: 80 },
      { bought: "1955-02-01", shares: 1, cost: 90 },
    ],
    disallowed: [20, 0],
    basis: [100, 110],
    periods: [[0, 1, 1, days("1935-01-02", "1955-01-15")]],
  },
  {
    name: "26 CFR 1.1091-2(a) example 2",
    blocks: [
      { bought: "1935-01-02", shares: 1, cost: 100, sold: "1955-01-15", price: 80 },
      { bought: "1955-02-01", shares: 1, cost: 70 },
    ],
    disallowed: [20, 0],
    basis: [100, 90],
    periods: [[0, 1, 1, days("1935-01-02", "1955-01-15")]],
  },
  {
    name: "Form 1099-B instructions, box 1g (Alex)",
    blocks: [
      { bought: "2024-09-16", shares: 100, cost: 1_000, sold: "2024-10-10", price: 600 },
      { bought: "2024-10-21", shares: 75, cost: 450 },
    ],
    disallowed: [300, 0],
    basis: [1_000, 750],
    periods: [[0, 1, 75, days("2024-09-16", "2024-10-10")]],
    wrong: { answer: { disallowed: [400, 0] }, clause: "1091(a)" },
  },
  {
    name: "Pub. 550, loss and gain on the same day",
    blocks: [
      { bought: "2024-01-02", shares: 100, cost: 15_800, sold: "2024-12-27", price: 12_500 },
      { bought: "2024-02-01", shares: 100, cost: 10_000, sold: "2024-12-27", price: 12_500 },
      { bought: "2024-03-01", shares: 100, cost: 9_500, sold: "2024-12-27", price: 12_500 },
      { bought: "2025-01-10", shares: 250, cost: 25_000 },
    ],
    disallowed: [3_300, 0, 0, 0],
    basis: [15_800, 10_000, 9_500, 28_300],
    periods: [[0, 3, 100, days("2024-01-02", "2024-12-27")]],
    wrong: { answer: { disallowed: [0, 0, 0, 0] }, clause: "1091(a)" },
  },
  {
    name: "Rev. Rul. 56-602: 100 of 200 shares sold, no other purchase",
    blocks: [
      {
        purchase: 1,
        bought: "2025-03-03",
        shares: 100,
        cost: 10_000,
        sold: "2025-03-20",
        price: 7_000,
      },
      { purchase: 1, bought: "2025-03-03", shares: 100, cost: 10_000 },
    ],
    disallowed: [0, 0],
    basis: [10_000, 10_000],
    periods: [],
    wrong: {
      answer: { disallowed: [3_000, 0], basis: [10_000, 13_000] },
      clause: "1091(a)",
    },
  },
  {
    name: "Rev. Rul. 56-602: the same, and 100 more bought in another transaction",
    blocks: [
      {
        purchase: 1,
        bought: "2025-03-03",
        shares: 100,
        cost: 10_000,
        sold: "2025-03-20",
        price: 7_000,
      },
      { purchase: 1, bought: "2025-03-03", shares: 100, cost: 10_000 },
      { purchase: 2, bought: "2025-04-01", shares: 100, cost: 7_100 },
    ],
    disallowed: [3_000, 0, 0],
    basis: [10_000, 10_000, 10_100],
    periods: [[0, 2, 100, 17]],
    wrong: { answer: { periods: [[0, 1, 100, 17]] }, clause: "1.1091-1(d)" },
  },
  {
    name: "all 100 shares sold 14 days after their purchase",
    blocks: [{ bought: "2025-03-03", shares: 100, cost: 10_000, sold: "2025-03-17", price: 7_000 }],
    disallowed: [0],
    basis: [10_000],
    periods: [],
    wrong: { answer: { disallowed: [3_000] }, clause: "1091(a)" },
  },
  {
    name: "Rev. Rul. 56-452 example 1: a stock option, then its shares",
    blocks: [
      { bought: "1953-01-01", shares: 200, cost: 24_000, sold: "1955-01-15", price: 21_000 },
      { bought: "1953-01-01", shares: 100, cost: 12_000, sold: "1960-01-15", price: 11_500 },
      { bought: "1953-01-01", shares: 100, cost: 12_000 },
      {
        optionOn: "stock",
        optionEntered: "1955-01-01",
        bought: "1960-01-01",
        shares: 300,
        cost: 25_500,
      },
    ],
    disallowed: [3_000, 500, 0, 0],
    basis: [24_000, 12_000, 12_000, 29_000],
    periods: [
      [0, 3, 200, days("1953-01-01", "1955-01-15")],
      [1, 3, 100, days("1953-01-01", "1960-01-15")],
    ],
    wrong: { answer: { disallowed: [0, 500, 0, 0] }, clause: "1091(a)" },
  },
  {
    name: "Rev. Rul. 56-452 example 2: the option has replaced 300 shares already",
    blocks: [
      { bought: "1953-01-01", shares: 300, cost: 36_000, sold: "1954-12-15", price: 31_500 },
      { bought: "1953-01-01", shares: 100, cost: 12_000, sold: "1960-01-15", price: 11_500 },
      {
        optionOn: "stock",
        optionEntered: "1955-01-01",
        bought: "1960-01-01",
        shares: 300,
        cost: 25_500,
      },
    ],
    disallowed: [4_500, 0, 0],
    basis: [36_000, 12_000, 30_000],
    periods: [[0, 2, 300, days("1953-01-01", "1954-12-15")]],
    wrong: { answer: { disallowed: [4_500, 500, 0] }, clause: "1091(a)" },
  },
  {
    name: "Rev. Rul. 56-406: stock sold, warrants for it bought",
    blocks: [
      { ...OLD, sold: "2025-05-01", price: 8_000 },
      {
        security: "warrant",
        optionOn: "stock",
        bought: "2025-05-01",
        optionEntered: "2025-05-01",
        shares: 100,
        cost: 900,
      },
    ],
    disallowed: [2_000, 0],
    basis: [10_000, 2_900],
    periods: [[0, 1, 100, days("2020-01-02", "2025-05-01")]],
  },
  {
    name: "Rev. Rul. 56-406: warrants sold, the stock bought",
    blocks: [
      { ...OLD, security: "warrant", optionOn: "stock", sold: "2025-05-01", price: 8_000 },
      { bought: "2025-05-01", shares: 100, cost: 900 },
    ],
    disallowed: [0, 0],
    basis: [10_000, 900],
    periods: [],
  },
  {
    name: "Rev. Rul. 2008-5: an IRA buys the stock",
    blocks: [
      { bought: "2006-01-03", shares: 100, cost: 1_000, sold: "2007-12-20", price: 600 },
      { ira: true, bought: "2007-12-21", shares: 100, cost: 600 },
    ],
    disallowed: [400, 0],
    basis: [1_000, 600],
    periods: [[0, 1, 100, days("2006-01-03", "2007-12-20")]],
    wrong: { answer: { basis: [1_000, 1_000] }, clause: "1091(d)" },
  },
  {
    name: "the spouse buys the stock (the statute, not Pub. 550)",
    blocks: [
      { ...OLD, sold: "2025-05-01", price: 8_000 },
      { person: 2, bought: "2025-05-02", shares: 100, cost: 8_100 },
    ],
    disallowed: [0, 0],
    basis: [10_000, 8_100],
    periods: [],
  },
  {
    name: "earliest sale first (26 CFR 1.1091-1(b)): days 0 and 40, one purchase on day 20",
    blocks: [
      { ...OLD, sold: "2025-06-10", price: 9_000 },
      { ...OLD, sold: "2025-05-01", price: 5_000 },
      { bought: "2025-05-21", shares: 100, cost: 6_000 },
    ],
    disallowed: [0, 5_000, 0],
    basis: [10_000, 10_000, 11_000],
    periods: [[1, 2, 100, days("2020-01-02", "2025-05-01")]],
    wrong: {
      answer: { disallowed: [1_000, 0, 0], basis: [10_000, 10_000, 7_000] },
      clause: "1091(a)",
    },
  },
  {
    name: "two sales on one day, order not known: the first acquired comes first",
    blocks: [
      { ...OLD, bought: "2022-01-03", sold: "2025-05-01", price: 9_000 },
      { ...OLD, sold: "2025-05-01", price: 5_000 },
      { bought: "2025-05-21", shares: 100, cost: 6_000 },
    ],
    disallowed: [0, 5_000, 0],
    basis: [10_000, 10_000, 11_000],
    periods: [[1, 2, 100, days("2020-01-02", "2025-05-01")]],
  },
  {
    name: "two sales on one day, in the order of the list",
    orderKnown: true,
    blocks: [
      { ...OLD, bought: "2022-01-03", sold: "2025-05-01", price: 9_000 },
      { ...OLD, sold: "2025-05-01", price: 5_000 },
      { bought: "2025-05-21", shares: 100, cost: 6_000 },
    ],
    disallowed: [1_000, 0, 0],
    basis: [10_000, 10_000, 7_000],
    periods: [[0, 2, 100, days("2022-01-03", "2025-05-01")]],
  },
  {
    name: "a replacement is sold at a loss and replaced: the loss moves on",
    blocks: [
      { ...OLD, sold: "2025-05-01", price: 8_000 },
      { bought: "2025-05-05", shares: 100, cost: 8_100, sold: "2025-06-20", price: 7_000 },
      { bought: "2025-07-01", shares: 100, cost: 6_900, sold: "2025-12-01", price: 6_000 },
    ],
    disallowed: [2_000, 3_100, 0],
    basis: [10_000, 10_100, 10_000],
    periods: [
      [0, 1, 100, days("2020-01-02", "2025-05-01")],
      [1, 2, 100, days("2025-05-05", "2025-06-20")],
    ],
  },
  {
    name: "an earlier purchase in the period replaces too: bought June 1 and June 10, the second sold June 20",
    blocks: [
      { bought: "2025-06-01", shares: 100, cost: 5_500 },
      { bought: "2025-06-10", shares: 100, cost: 5_000, sold: "2025-06-20", price: 4_000 },
    ],
    disallowed: [0, 1_000],
    basis: [6_500, 5_000],
    periods: [[1, 0, 100, 10]],
  },
  {
    name: "two recent purchases sold on one day: the results add up to the whole loss of $300",
    blocks: [
      { bought: "2025-05-01", shares: 100, cost: 1_000, sold: "2025-05-20", price: 800 },
      { bought: "2025-05-10", shares: 100, cost: 900, sold: "2025-05-20", price: 800 },
    ],
    disallowed: [200, 300],
    basis: [1_300, 1_100],
    periods: [
      [0, 1, 100, 19],
      [1, 0, 100, 10],
    ],
  },
  {
    name: "to the cent: a loss of $1.00 on 3 shares, replaced by 1 and by 2",
    blocks: [
      { ...OLD, shares: 3, cost: 1_000, sold: "2025-05-01", price: 900 },
      { bought: "2025-05-02", shares: 1, cost: 300 },
      { bought: "2025-05-03", shares: 2, cost: 600 },
    ],
    disallowed: [100, 0, 0],
    basis: [1_000, 333, 667],
    periods: [
      [0, 1, 1, days("2020-01-02", "2025-05-01")],
      [0, 2, 2, days("2020-01-02", "2025-05-01")],
    ],
  },
];

function runExamples(): void {
  for (const { name, blocks, orderKnown, wrong, ...answer } of EXAMPLES) {
    record(name, checkMatching(blocks, answer, orderKnown));
    if (wrong === undefined) continue;
    const refused = checkMatching(blocks, { ...answer, ...wrong.answer }, orderKnown);
    expectClause(`${name}: the wrong answer`, refused, wrong.clause);
  }
}

/* A sale at a loss of $2,000 and one other block. True when the loss is disallowed. */
function isWashSale(other: Partial<BlockInput>, sold: Partial<BlockInput> = {}): boolean {
  const blocks = [
    { ...OLD, sold: "2025-05-31", price: 8_000, ...sold },
    { bought: "2025-05-31", shares: 100, cost: 8_000, ...other },
  ];
  return disallowedBy(blocks)[0] === 2_000;
}

function expectWash(name: string, expected: boolean, found: boolean): void {
  tracker.recordNeg(expected === found, `${name}: expected ${expected}, got ${found}`);
}

/* Each limit of § 1091(a), on both sides. */
function limitTests(): void {
  expectWash("bought 30 days before", true, isWashSale({ bought: "2025-05-01" }));
  expectWash("bought 31 days before", false, isWashSale({ bought: "2025-04-30" }));
  expectWash("bought 30 days after", true, isWashSale({ bought: "2025-06-30" }));
  expectWash("bought 31 days after", false, isWashSale({ bought: "2025-07-01" }));
  expectWash("another security", false, isWashSale({ security: "other" }));
  expectWash("taxed exchange", true, isWashSale({ manner: "TaxedExchange" }));
  expectWash("gift, inheritance or tax-free exchange", false, isWashSale({ manner: "Otherwise" }));
  const option = { security: "call", optionOn: "stock", optionEntered: "2025-06-30" };
  expectWash("option in the period, shares later", true, isWashSale({ ...option, bought: "2026-01-02" })); // prettier-ignore
  expectWash("option on another stock", false, isWashSale({ ...option, optionOn: "other" }));
  const sellers: Array<[Seller, boolean]> = [
    ["Investor", true],
    ["DealerInOrdinaryCourse", false],
    ["TraderNotDealer", true],
    ["MarkedToMarket", false],
    ["MoneyMarketRedemption", false],
  ];
  for (const [seller, expected] of sellers)
    expectWash(seller, expected, isWashSale({}, { seller }));
  expectWash("sale by an IRA", false, isWashSale({}, { ira: true }));
  const short = [{ bought: "2025-06-01", shares: 100, cost: 900, sold: "2025-05-01", price: 750 }];
  const refused = checkMatching(short, { disallowed: [0], basis: [900], periods: [] });
  expectClause("a short sale is refused, not passed", refused, "facts");
}

/* Every amount of the regulation's example 2, changed by $1,000 and by $1, and one broken input. */
function changeEachAmount(): void {
  const example = EXAMPLES[1];
  const { blocks, disallowed, basis, periods } = example;
  const changed = (values: number[], at: number, by: number): number[] =>
    values.map((value, index) => (index === at ? value + by : value));
  for (const by of [1_000, 1]) {
    blocks.forEach((_block, at) => {
      const loss = { disallowed: changed(disallowed, at, by), basis, periods };
      expectClause(`loss of block ${at} + ${by}`, checkMatching(blocks, loss), "1091(a)");
      const other = { disallowed, basis: changed(basis, at, by), periods };
      expectClause(`basis of block ${at} + ${by}`, checkMatching(blocks, other), "1091(d)");
    });
    ["1.1091-1(b)", "1.1091-1(d)", "1.1091-1(c)", "1223(3)"].forEach((clause, at) => {
      const wrong = {
        disallowed,
        basis,
        periods: [changed(periods[0], at, by) as Period, periods[1]],
      };
      expectClause(`${clause} + ${by}`, checkMatching(blocks, wrong), clause);
    });
  }
  const missing = { disallowed, basis, periods: [periods[0]] };
  expectClause("a match is missing", checkMatching(blocks, missing), "1091(a)");
  const late = [blocks[0], { ...blocks[1], bought: "1954-12-03" }, blocks[2]];
  expectClause("purchase date input", checkMatching(late, example), "1091(a)");
}

/* === The dates of the scenarios' own sales, for information === */

/* "MM/DD/YY" or "MM/DD/YYYY" as a broker prints it; undefined for "VARIOUS" and the like. */
function isoOf(printed: string | undefined, latestYear: number): string | undefined {
  const [month, day, year, ...rest] = (printed ?? "").trim().split("/").map(Number);
  if (rest.length > 0 || ![month, day, year].every(Number.isInteger)) return undefined;
  const short = 2000 + year;
  const full = year > 99 ? year : short <= latestYear ? short : short - 100;
  return `${full}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const dates = { read: 0, unread: 0 };

/* Shares can be fractions, so a block counts ten-thousandths of a share. One purchase is one day in one account. */
function informAboutDates(scenario: string, sales: Sale[]): void {
  const purchases = new Map<string, number>();
  const blocks = sales.flatMap((sale) => {
    const sold = isoOf(sale.dateSold, 2099);
    const bought = isoOf(sale.dateAcquired, TAX_YEAR);
    if (sold === undefined || bought === undefined || !sale.quantity) {
      dates.unread += 1;
      return [];
    }
    dates.read += 1;
    const key = [sale.account, sale.description, bought].join("|");
    if (!purchases.has(key)) purchases.set(key, purchases.size);
    const block: BlockInput = {
      security: sale.description,
      purchase: purchases.get(key),
      bought,
      sold,
      shares: Math.round(sale.quantity * 10_000),
      cost: cents(sale.row.basis),
      price: cents(sale.row.proceeds),
    };
    return [{ sale, block }];
  });
  disallowedBy(blocks.map(({ block }) => block)).forEach((loss, index) => {
    const { sale } = blocks[index];
    if (loss > 0 && !isWash(sale.row))
      information.push(`${scenario}, sale ${sale.tradeId}: $${loss / 100} by the dates, no code W`);
  });
}

/* === Made cases, through the engine === */

interface MadeCase {
  name: string;
  proceeds: number;
  basis: number;
  code?: string;
  adjustment: number;
}

const MADE_CASES: MadeCase[] = [
  { name: "case Form 1099-B instructions", proceeds: 600, basis: 1_000, adjustment: 300 },
  { name: "case cents", proceeds: 1_000.49, basis: 1_500.5, adjustment: 250.5 },
  { name: "case box 1g is 0", proceeds: 600, basis: 1_000, adjustment: 0 },
  { name: "case with a fee", proceeds: 600, basis: 1_000, code: "EW", adjustment: -40 },
  { name: "case more than the loss", proceeds: 8_000, basis: 10_000, adjustment: 2_500 },
  { name: "case a gain", proceeds: 10_000, basis: 8_000, adjustment: 500 },
  { name: "case negative", proceeds: 8_000, basis: 10_000, adjustment: -1_200 },
];

/* The sales of `arinvar`, with one sale in the place of the others. */
function madeScenario(
  { name, proceeds, basis, code, adjustment }: MadeCase,
  from: Scenario,
): Scenario {
  const first = from.facts.find(isTradeFact);
  if (first === undefined) throw new Error("arinvar has no sale");
  const value = {
    ...(first.value as object),
    tradeId: "made-1",
    proceeds,
    costBasis: basis,
    adjustmentCode: code ?? "W",
    adjustmentAmount: adjustment,
  };
  const made = { ...first, key: "account.made.trades.made-1", value };
  return { ...from, name, facts: [...from.facts.filter((fact) => !isTradeFact(fact)), made] };
}

async function runMadeCases(scenarios: Scenario[]): Promise<void> {
  const from = scenarios.find(({ name }) => name === "arinvar");
  if (from === undefined) throw new Error("No scenario arinvar");
  for (const each of MADE_CASES) await sweepScenario(madeScenario(each, from));
  for (const label of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(label)) tracker.recordFail(`${label}: a known difference that no check reached`);
}

/* === Negative tests === */

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause} (${textOf(found) || "none"})`,
  );
}

function changeOnPassingReturn(): void {
  const sample = passing.get("arinvar, sale ieb-a-01");
  if (sample === undefined) {
    tracker.recordNeg(false, "the sample return for the negative tests did not pass");
    return;
  }
  const { row, printed } = sample;
  for (const column of ["d", "e", "g", "h"] as const) {
    for (const by of [1_000, 1]) {
      const wrong = { ...printed, [column]: printed[column] + by };
      expectClause(`column (${column}) + ${by}`, checkRow(row, wrong), `8949 (${column})`);
      const { d, e, g, h } = wrong;
      const totals = checkTotals([row], { d, e, g, h });
      expectClause(`total (${column}) + ${by}`, totals, `Schedule D (${column})`);
    }
  }
  expectClause("no code W", checkRow(row, { ...printed, codeW: false }), "8949 (f)");
  const dropped = { ...printed, g: 0, h: printed.d - printed.e };
  expectClause("the loss is deducted", checkRow(row, dropped), "8949 (g)");
  const other = { ...row, adjustment: row.adjustment + 100 };
  expectClause("box 1g input", checkRow(other, printed), "8949 (g)");
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  console.log(`2025 scenarios: ${counts.scenarios}`);
  console.log(`With no stated sale: ${counts.noSale}`);
  console.log(`With sales and no code W: ${counts.noWash}`);
  console.log(`With a wash sale: ${counts.washReturns}`);
  console.log(`Form 8949 rows with code W, every amount checked: ${counts.washRows}`);
  console.log(`Form 8949 rows without it, checked to print no code W: ${counts.otherRows}`);
  console.log(`Form 8949 pages with a wash sale, line 2 checked: ${counts.pages}`);
  console.log(`Schedule D lines with a wash sale, checked: ${counts.lines}`);
  console.log("Checked rows that reach each case:");
  for (const [rule, count] of reached) console.log(`  ${String(count).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log(
    `For information: sales with dates and a share count: ${dates.read}; without: ${dates.unread}. ` +
      `Wash sales by those dates with no code W: ${information.length}`,
  );
  for (const each of information) console.log(`  - ${each}`);
  changeOnPassingReturn();
  await runMadeCases(scenarios);
  runExamples();
  limitTests();
  changeEachAmount();
  console.log(`Published examples and made matchings checked: ${EXAMPLES.length}`);
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-1091");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
