/*
 * Runs the § 1091 module (wash sales) on every 2025 scenario, and on the published examples.
 *
 * The engine does not look for wash sales. It takes the disallowed loss from the broker or the person
 * (Form 1099-B box 1g, `adjustmentCode` and `adjustmentAmount` of the trade fact). So this script has
 * two parts that prove different things:
 *
 *   1. The engine: what Form 8949 and Schedule D do with the stated amount. For each sale stated with
 *      code W: columns (d) to (h) of its row. For each page and each Schedule D line with such a sale:
 *      its four totals. For every other sale only the code is read: a wrong amount on such a row does
 *      not fail here.
 *   2. The rule: which shares replace which, the loss disallowed, the basis and the holding period. No
 *      engine code does this. It runs on the examples of 26 CFR §§ 1.1091-1 and 1.1091-2, Pub. 550, the
 *      Form 1099-B instructions and the published rulings, with their real dates.
 *
 * Where each fact of part 1 comes from: the trade facts (proceeds, basis, code, adjustment) and the
 * stated basis next to them. Nothing comes from an engine line. The engine's copy plan is used only to
 * find the row and the page on which a sale prints.
 *
 * Two questions for the intake are printed for information. They are about the facts, not about the
 * engine, so they are not failures:
 *   - A code W amount that is more than the loss on its row. It can be right: a row can hold several lots.
 *   - A sale with no code W that is a wash sale by the dates of the listed sales alone. No such sale
 *     proves little: a replacement that was not sold in the year is not in the facts, and two sales match
 *     only when their descriptions are the same text.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import engineMod from "../../../../engine/src/engine.js";
import factsMod from "../../../../engine/src/facts/index.js";
import registryMod from "../../../../engine/src/registry.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { type EvaluatedReturn, evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { hasField, num, str, SweepTracker } from "../../scripts/sweepHelpers.js";

const { isTradeFact, parseTradeFact } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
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
const washByDates: string[] = [];
const moreThanTheLoss: string[] = [];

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

function record(label: string, violations: Violation[]): boolean {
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
function pagesOf(result: EvaluatedReturn): Page[] {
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
  reach("the whole loss is disallowed", cents(adjustment) === loss);
  if (cents(adjustment) > Math.max(0, loss))
    moreThanTheLoss.push(
      `${label}: $${adjustment} disallowed, $${Math.max(0, loss) / 100} of loss`,
    );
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

function sweepLine(scenario: string, result: EvaluatedReturn, line: string, sales: Sale[]): void {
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
  const result = await evaluateScenarioForms(scenario, formIds);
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
  property?: "StockOrSecurity" | "OtherProperty";
  security?: string;
  optionOn?: string;
  /* Shares of one purchase have one number; a block has a number of its own when it is left out. */
  purchase?: number;
  person?: number;
  ira?: boolean;
  manner?: "Purchase" | "TaxedExchange" | "Otherwise";
  bought?: string;
  optionEntered?: string;
  /* The cost and the price of the whole block, in cents (or in the dollars of a printed example). */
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

const gcd = (one: number, two: number): number => (two === 0 ? one : gcd(two, one % two));
const lcm = (values: number[]): number =>
  values.reduce((all, each) => (all / gcd(all, each)) * each, 1);

/* `units` parts of a cent state the cost of one share exactly. */
function blockOf(input: BlockInput, index: number, units: number): unknown {
  const person = big(input.person ?? 1);
  const perShare = (amount: number): unknown => big((amount * units) / input.shares);
  return wash.Block.create_Block(
    big(input.shares),
    wash.Share.create_Share(
      wash.Property[`create_${input.property ?? "StockOrSecurity"}`](),
      text(input.security ?? "stock"),
      text(input.optionOn ?? ""),
      big(input.purchase ?? 1000 + index),
      input.ira === true ? wash.Owner.create_IraOf(person) : wash.Owner.create_Person(person),
      wash.Manner[`create_${input.manner ?? "Purchase"}`](),
      dayOf(input.bought),
      dayOf(input.optionEntered),
      perShare(input.cost),
      input.sold === undefined
        ? wash.Sale.create_Held()
        : wash.Sale.create_Sold(
            big(dayNumber(input.sold)),
            perShare(input.price ?? 0),
            wash.Seller[`create_${input.seller ?? "Investor"}`](),
          ),
    ),
  );
}

function factsOf(blocks: BlockInput[], sameDayOrderKnown = false): unknown {
  const units = lcm(blocks.map(({ shares }) => shares));
  return wash.Facts.create_Facts(
    list(blocks.map((block, index) => blockOf(block, index, units))),
    sameDayOrderKnown,
    big(units),
  );
}

type Part = [shares: number, basis: number, daysAdded: number];

/* One entry for each block: the loss that is not deductible, and its parts. */
type Answer = Array<{ loss: number; parts: Part[] }>;

/* Dafny compiles a datatype with one field, such as ReturnSnapshot, to that field. */
const answerOf = (answer: Answer): unknown =>
  list(
    answer.map(({ loss, parts }) =>
      wash.BlockResult.create_BlockResult(
        big(loss),
        list(parts.map((part) => wash.Part.create_Part(...part.map(big)))),
      ),
    ),
  );

const checkMatching = (blocks: BlockInput[], answer: Answer, orderKnown = false): Violation[] =>
  violationsOf(checks.Check__IRC__1091(factsOf(blocks, orderKnown), answerOf(answer)));

/* The module's own answer by the reading that it chose, for the limits. */
const disallowedBy = (blocks: BlockInput[]): number[] => {
  const facts = factsOf(blocks);
  if (!checks.ValidFacts(facts)) throw new Error("disallowedBy: the facts are not valid");
  const reading = checks.ACTIVE__SOLD__REPLACEMENT__RULE.dtor_chosen;
  const results = checks.RequiredReturn(facts, reading);
  return blocks.map((_block, index) => results[index].dtor_disallowed.toNumber());
};

interface Example {
  name: string;
  blocks: BlockInput[];
  orderKnown?: boolean;
  answer: Answer;
  /* Other answers that pass while the question of `1091A-REPLACEMENT-ALREADY-SOLD` is open. */
  otherReadings?: Answer[];
  /* An answer that must be refused, and the clause that refuses it. */
  wrong?: { answer: Answer; clause: string };
}

const days = (from: string, to: string): number => dayNumber(to) - dayNumber(from);
/* A block whose shares are all alike. */
const whole = (loss: number, ...part: Part): Answer[number] => ({ loss, parts: [part] });

const OLD = { bought: "2020-01-02", shares: 100, cost: 10_000 };
const OLD_DAYS = days("2020-01-02", "2025-05-01");
const SEPTEMBER_54 = days("1954-09-21", "1955-01-03");
const SEPTEMBER_54_TO_56 = days("1954-09-15", "1956-02-01");

/* 50 old shares lose $1,000. A lot of 100 replaces them, is sold at $45, and 50 more are bought. */
const PARTLY_REPLACED = {
  old: { bought: "2020-01-02", shares: 50, cost: 3_000, sold: "2025-05-01", price: 2_000 },
  lot: { purchase: 1, bought: "2025-05-10", sold: "2025-06-20" },
  after: { bought: "2025-07-01", shares: 50, cost: 2_300 },
};

const TWO_LOTS: BlockInput[] = [
  { bought: "2025-05-01", shares: 100, cost: 1_000, sold: "2025-05-20", price: 800 },
  { bought: "2025-05-10", shares: 100, cost: 900, sold: "2025-05-20", price: 800 },
];
const TWO_LOTS_ACROSS_YEARS: BlockInput[] = [
  { bought: "2024-12-10", shares: 100, cost: 1_000, sold: "2025-01-05", price: 800 },
  { bought: "2024-12-20", shares: 100, cost: 900, sold: "2024-12-30", price: 850 },
];

const EXAMPLES: Example[] = [
  {
    name: "26 CFR 1.1091-1(h) example 1",
    blocks: [
      { bought: "1954-12-01", shares: 100, cost: 10_000, sold: "1955-01-03", price: 9_000 },
      { bought: "1954-12-15", shares: 100, cost: 9_000 },
    ],
    answer: [whole(1_000, 100, 10_000, 0), whole(0, 100, 10_000, 33)],
  },
  {
    name: "26 CFR 1.1091-1(h) example 2",
    blocks: [
      { bought: "1954-09-21", shares: 100, cost: 5_000, sold: "1955-01-03", price: 4_000 },
      { bought: "1954-12-21", shares: 50, cost: 2_750 },
      { bought: "1954-12-27", shares: 25, cost: 1_125 },
    ],
    answer: [
      whole(750, 100, 5_000, 0),
      whole(0, 50, 3_250, SEPTEMBER_54),
      whole(0, 25, 1_375, SEPTEMBER_54),
    ],
    wrong: {
      answer: [
        whole(1_000, 100, 5_000, 0),
        whole(0, 50, 3_250, SEPTEMBER_54),
        whole(0, 25, 1_375, SEPTEMBER_54),
      ],
      clause: "1091(a)",
    },
  },
  {
    name: "26 CFR 1.1091-1(h) example 3",
    blocks: [
      { bought: "1954-09-15", shares: 100, cost: 5_000, sold: "1956-02-01", price: 4_000 },
      { bought: "1956-02-15", shares: 50, cost: 2_000 },
      { bought: "1956-02-16", shares: 50, cost: 2_000 },
      { bought: "1956-02-17", shares: 50, cost: 2_000 },
      { bought: "1956-02-18", shares: 50, cost: 2_000 },
    ],
    answer: [
      whole(1_000, 100, 5_000, 0),
      whole(0, 50, 2_500, SEPTEMBER_54_TO_56),
      whole(0, 50, 2_500, SEPTEMBER_54_TO_56),
      whole(0, 50, 2_000, 0),
      whole(0, 50, 2_000, 0),
    ],
    wrong: {
      answer: [
        whole(1_000, 100, 5_000, 0),
        whole(0, 50, 2_250, SEPTEMBER_54_TO_56),
        whole(0, 50, 2_250, SEPTEMBER_54_TO_56),
        whole(0, 50, 2_250, 0),
        whole(0, 50, 2_250, 0),
      ],
      clause: "1091(d)",
    },
  },
  {
    name: "26 CFR 1.1091-2(a) example 1",
    blocks: [
      { bought: "1935-01-02", shares: 1, cost: 100, sold: "1955-01-15", price: 80 },
      { bought: "1955-02-01", shares: 1, cost: 90 },
    ],
    answer: [whole(20, 1, 100, 0), whole(0, 1, 110, days("1935-01-02", "1955-01-15"))],
  },
  {
    name: "26 CFR 1.1091-2(a) example 2",
    blocks: [
      { bought: "1935-01-02", shares: 1, cost: 100, sold: "1955-01-15", price: 80 },
      { bought: "1955-02-01", shares: 1, cost: 70 },
    ],
    answer: [whole(20, 1, 100, 0), whole(0, 1, 90, days("1935-01-02", "1955-01-15"))],
  },
  {
    name: "Form 1099-B instructions, box 1g (Alex)",
    blocks: [
      { bought: "2024-09-16", shares: 100, cost: 1_000, sold: "2024-10-10", price: 600 },
      { bought: "2024-10-21", shares: 75, cost: 450 },
    ],
    answer: [whole(300, 100, 1_000, 0), whole(0, 75, 750, 24)],
    wrong: { answer: [whole(400, 100, 1_000, 0), whole(0, 75, 850, 24)], clause: "1091(a)" },
  },
  {
    name: "Pub. 550, loss and gain on the same day",
    blocks: [
      { bought: "2019-01-02", shares: 100, cost: 15_800, sold: "2024-12-27", price: 12_500 },
      { bought: "2019-05-01", shares: 100, cost: 10_000, sold: "2024-12-27", price: 12_500 },
      { bought: "2019-09-03", shares: 100, cost: 9_500, sold: "2024-12-27", price: 12_500 },
      { bought: "2025-01-10", shares: 250, cost: 25_000 },
    ],
    answer: [
      whole(3_300, 100, 15_800, 0),
      whole(0, 100, 10_000, 0),
      whole(0, 100, 9_500, 0),
      {
        loss: 0,
        parts: [
          [100, 13_300, days("2019-01-02", "2024-12-27")],
          [150, 15_000, 0],
        ],
      },
    ],
    wrong: {
      answer: [
        whole(0, 100, 15_800, 0),
        whole(0, 100, 10_000, 0),
        whole(0, 100, 9_500, 0),
        whole(0, 250, 25_000, 0),
      ],
      clause: "1091(a)",
    },
  },
  {
    name: "a lot that is partly a replacement, stated as one block of 100",
    blocks: [
      PARTLY_REPLACED.old,
      { ...PARTLY_REPLACED.lot, shares: 100, cost: 4_000, price: 4_500 },
      PARTLY_REPLACED.after,
    ],
    answer: [
      whole(1_000, 50, 3_000, 0),
      {
        loss: 750,
        parts: [
          [50, 3_000, OLD_DAYS],
          [50, 2_000, 0],
        ],
      },
      whole(0, 50, 3_050, OLD_DAYS + 41),
    ],
    wrong: {
      answer: [
        whole(1_000, 50, 3_000, 0),
        whole(250, 100, 5_000, OLD_DAYS),
        whole(0, 50, 2_550, OLD_DAYS + 41),
      ],
      clause: "1091(a)",
    },
  },
  {
    name: "a lot that is partly a replacement, stated as 50 and 50",
    blocks: [
      PARTLY_REPLACED.old,
      { ...PARTLY_REPLACED.lot, shares: 50, cost: 2_000, price: 2_250 },
      { ...PARTLY_REPLACED.lot, shares: 50, cost: 2_000, price: 2_250 },
      PARTLY_REPLACED.after,
    ],
    answer: [
      whole(1_000, 50, 3_000, 0),
      whole(750, 50, 3_000, OLD_DAYS),
      whole(0, 50, 2_000, 0),
      whole(0, 50, 3_050, OLD_DAYS + 41),
    ],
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
    answer: [whole(0, 100, 10_000, 0), whole(0, 100, 10_000, 0)],
    wrong: {
      answer: [whole(3_000, 100, 10_000, 0), whole(0, 100, 13_000, 17)],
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
    answer: [whole(3_000, 100, 10_000, 0), whole(0, 100, 10_000, 0), whole(0, 100, 10_100, 17)],
    wrong: {
      answer: [whole(3_000, 100, 10_000, 0), whole(0, 100, 13_000, 17), whole(0, 100, 7_100, 0)],
      clause: "1091(d)",
    },
  },
  {
    name: "all 100 shares sold 14 days after their purchase",
    blocks: [{ bought: "2025-03-03", shares: 100, cost: 10_000, sold: "2025-03-17", price: 7_000 }],
    answer: [whole(0, 100, 10_000, 0)],
    wrong: { answer: [whole(3_000, 100, 13_000, 14)], clause: "1091(a)" },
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
    answer: [
      whole(3_000, 200, 24_000, 0),
      whole(500, 100, 12_000, 0),
      whole(0, 100, 12_000, 0),
      {
        loss: 0,
        parts: [
          [200, 20_000, days("1953-01-01", "1955-01-15")],
          [100, 9_000, days("1953-01-01", "1960-01-15")],
        ],
      },
    ],
    wrong: {
      answer: [
        whole(0, 200, 24_000, 0),
        whole(0, 100, 12_000, 0),
        whole(0, 100, 12_000, 0),
        whole(0, 300, 25_500, 0),
      ],
      clause: "1091(a)",
    },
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
    answer: [
      whole(4_500, 300, 36_000, 0),
      whole(0, 100, 12_000, 0),
      whole(0, 300, 30_000, days("1953-01-01", "1954-12-15")),
    ],
    wrong: {
      answer: [
        whole(4_500, 300, 36_000, 0),
        whole(500, 100, 12_000, 0),
        whole(0, 300, 30_500, days("1953-01-01", "1954-12-15")),
      ],
      clause: "1091(a)",
    },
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
    answer: [whole(2_000, 100, 10_000, 0), whole(0, 100, 2_900, OLD_DAYS)],
  },
  {
    name: "Rev. Rul. 56-406: warrants sold, the stock bought",
    blocks: [
      { ...OLD, security: "warrant", optionOn: "stock", sold: "2025-05-01", price: 8_000 },
      { bought: "2025-05-01", shares: 100, cost: 900 },
    ],
    answer: [whole(0, 100, 10_000, 0), whole(0, 100, 900, 0)],
  },
  {
    name: "Rev. Rul. 2008-5: an IRA buys the stock",
    blocks: [
      { bought: "2006-01-03", shares: 100, cost: 1_000, sold: "2007-12-20", price: 600 },
      { ira: true, bought: "2007-12-21", shares: 100, cost: 600 },
    ],
    answer: [whole(400, 100, 1_000, 0), whole(0, 100, 600, days("2006-01-03", "2007-12-20"))],
    wrong: {
      answer: [whole(400, 100, 1_000, 0), whole(0, 100, 1_000, days("2006-01-03", "2007-12-20"))],
      clause: "1091(d)",
    },
  },
  {
    name: "the spouse buys the stock (the statute, not Pub. 550)",
    blocks: [
      { ...OLD, sold: "2025-05-01", price: 8_000 },
      { person: 2, bought: "2025-05-02", shares: 100, cost: 8_100 },
    ],
    answer: [whole(0, 100, 10_000, 0), whole(0, 100, 8_100, 0)],
  },
  {
    name: "community property: half of the spouse's purchase is the seller's",
    blocks: [
      { ...OLD, sold: "2025-05-01", price: 8_000 },
      { person: 1, purchase: 7, bought: "2025-05-02", shares: 50, cost: 4_050 },
      { person: 2, purchase: 7, bought: "2025-05-02", shares: 50, cost: 4_050 },
    ],
    answer: [whole(1_000, 100, 10_000, 0), whole(0, 50, 5_050, OLD_DAYS), whole(0, 50, 4_050, 0)],
  },
  {
    name: "earliest sale first (26 CFR 1.1091-1(b)): days 0 and 40, one purchase on day 20",
    blocks: [
      { ...OLD, sold: "2025-06-10", price: 9_000 },
      { ...OLD, sold: "2025-05-01", price: 5_000 },
      { bought: "2025-05-21", shares: 100, cost: 6_000 },
    ],
    answer: [
      whole(0, 100, 10_000, 0),
      whole(5_000, 100, 10_000, 0),
      whole(0, 100, 11_000, OLD_DAYS),
    ],
    wrong: {
      answer: [
        whole(1_000, 100, 10_000, 0),
        whole(0, 100, 10_000, 0),
        whole(0, 100, 7_000, OLD_DAYS + 40),
      ],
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
    answer: [
      whole(0, 100, 10_000, 0),
      whole(5_000, 100, 10_000, 0),
      whole(0, 100, 11_000, OLD_DAYS),
    ],
  },
  {
    name: "two sales on one day, in the order of the list",
    orderKnown: true,
    blocks: [
      { ...OLD, bought: "2022-01-03", sold: "2025-05-01", price: 9_000 },
      { ...OLD, sold: "2025-05-01", price: 5_000 },
      { bought: "2025-05-21", shares: 100, cost: 6_000 },
    ],
    answer: [
      whole(1_000, 100, 10_000, 0),
      whole(0, 100, 10_000, 0),
      whole(0, 100, 7_000, days("2022-01-03", "2025-05-01")),
    ],
  },
  {
    name: "a replacement is sold at a loss and replaced: the loss and the days move on",
    blocks: [
      { ...OLD, sold: "2025-05-01", price: 8_000 },
      { bought: "2025-05-05", shares: 100, cost: 8_100, sold: "2025-06-20", price: 7_000 },
      { bought: "2025-07-01", shares: 100, cost: 6_900, sold: "2025-12-01", price: 6_000 },
    ],
    answer: [
      whole(2_000, 100, 10_000, 0),
      whole(3_100, 100, 10_100, OLD_DAYS),
      whole(0, 100, 10_000, OLD_DAYS + 46),
    ],
  },
  {
    name: "an earlier purchase in the period replaces too, when it is still held",
    blocks: [
      { bought: "2025-06-01", shares: 100, cost: 5_500 },
      { bought: "2025-06-10", shares: 100, cost: 5_000, sold: "2025-06-20", price: 4_000 },
    ],
    answer: [whole(0, 100, 6_500, 10), whole(1_000, 100, 5_000, 0)],
  },
  {
    name: "OPEN: two recent lots sold on one day",
    blocks: TWO_LOTS,
    /* Only shares held after that day: -$200 and -$100. */
    answer: [whole(0, 100, 1_000, 0), whole(0, 100, 900, 0)],
    otherReadings: [
      /* By the letter: -$300 and $0. */
      [whole(200, 100, 1_300, 29), whole(300, 100, 1_100, 19)],
      /* Shares still held in the order of the sales: $0 and -$300. */
      [whole(200, 100, 1_000, 0), whole(0, 100, 1_100, 19)],
    ],
    /* The loss is disallowed and is in no basis. */
    wrong: { answer: [whole(200, 100, 1_000, 0), whole(0, 100, 900, 0)], clause: "1091(a)" },
  },
  {
    name: "OPEN: two recent lots sold on December 30 and January 5",
    blocks: TWO_LOTS_ACROSS_YEARS,
    /* Only shares held after that day, or in the order of the sales: -$250 in January, $0 in December. */
    answer: [whole(0, 100, 1_050, 10), whole(50, 100, 900, 0)],
    /* By the letter: $0 in January, -$250 in December. */
    otherReadings: [[whole(250, 100, 1_050, 10), whole(50, 100, 1_150, 36)]],
    wrong: { answer: [whole(0, 100, 1_000, 0), whole(0, 100, 900, 0)], clause: "1091(a)" },
  },
  {
    name: "to the cent: a loss of $1.00 on 3 shares, replaced by 1 and by 2",
    blocks: [
      { ...OLD, shares: 3, cost: 1_000, sold: "2025-05-01", price: 900 },
      { bought: "2025-05-02", shares: 1, cost: 300 },
      { bought: "2025-05-03", shares: 2, cost: 600 },
    ],
    answer: [whole(100, 3, 1_000, 0), whole(0, 1, 333, OLD_DAYS), whole(0, 2, 667, OLD_DAYS)],
  },
];

/* The results of all sales: the price less the basis, plus the loss that is not deductible. */
const totalOf = (blocks: BlockInput[], answer: Answer): number =>
  blocks.reduce((sum, { sold, price }, index) => {
    const { loss, parts } = answer[index];
    const basis = parts.reduce((all, [, each]) => all + each, 0);
    return sold === undefined ? sum : sum + (price ?? 0) - basis + loss;
  }, 0);

function runExamples(): void {
  for (const { name, blocks, orderKnown, answer, otherReadings = [], wrong } of EXAMPLES) {
    record(name, checkMatching(blocks, answer, orderKnown));
    otherReadings.forEach((other, index) => {
      record(`${name}, reading ${index + 2}`, checkMatching(blocks, other, orderKnown));
      tracker.recordNeg(
        totalOf(blocks, other) === totalOf(blocks, answer),
        `${name}, reading ${index + 2}: another total`,
      );
    });
    if (wrong === undefined) continue;
    const refused = checkMatching(blocks, wrong.answer, orderKnown);
    expectClause(`${name}: the wrong answer`, refused, wrong.clause);
  }
}

/*
 * § 1091(a): "no deduction shall be allowed" for the loss of a share that is replaced. So the amount not deductible is
 * 0 or the whole loss, with the basis that § 1091(d) gives. True when the reading does this for every sale.
 */
function disallowsWholeLosses(blocks: BlockInput[], reading: unknown): boolean {
  const results = checks.RequiredReturn(factsOf(blocks), reading);
  return blocks.every(({ sold, price }, index) => {
    const loss: number = results[index].dtor_disallowed.toNumber();
    const basis: number = results[index].dtor_parts[0].dtor_basis.toNumber();
    return sold === undefined || loss === 0 || loss === basis - (price ?? 0);
  });
}

/* Two lots that replace each other: the letter of the statute gives amounts that contradict § 1091(a). */
function openQuestion(): void {
  const chosen = checks.ACTIVE__SOLD__REPLACEMENT__RULE.dtor_chosen;
  const byTheLetter = wash.SoldReplacementReading.create_AcquiredIsEnough();
  for (const blocks of [TWO_LOTS, TWO_LOTS_ACROSS_YEARS]) {
    const sale = `two lots, the first sold ${blocks[0].sold}`;
    tracker.recordNeg(disallowsWholeLosses(blocks, chosen), `${sale}: a part of a loss is left`);
    tracker.recordNeg(!disallowsWholeLosses(blocks, byTheLetter), `${sale}: the letter fits`);
  }
}

/* 8949-LINE-2-CENTS: two rows of $10.40 print $10 each, and their total is $21. */
function totalKeepsTheCents(): void {
  const row: Row = { proceeds: 10.4, basis: 0, codes: "", adjustment: 0 };
  const totals = (sum: number): Violation[] =>
    checkTotals([row, row], { d: sum, e: 0, g: 0, h: sum });
  record("a total of two rows of $10.40", totals(21));
  expectClause("the printed rows added", totals(20), "Schedule D (d)");
  const rule = checks.ACTIVE__TOTAL__ROUNDING__RULE;
  tracker.recordNeg(rule?.dtor_id.toVerbatimString(false) === "8949-LINE-2-CENTS", "no record");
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
  const bitcoin = { property: "OtherProperty", security: "Bitcoin" } as const;
  expectWash("Bitcoin sold and bought again", false, isWashSale(bitcoin, bitcoin));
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
  const refused = checkMatching(short, [{ loss: 0, parts: [[100, 900, 0]] }]);
  expectClause("a short sale is refused, not passed", refused, "facts");
}

/* Every amount of the regulation's example 2, changed by $1,000 and by $1, and one broken input. */
function changeEachAmount(): void {
  const { blocks, answer } = EXAMPLES[1];
  const change = (at: number, by: number, column: number): Answer =>
    answer.map(({ loss, parts }, index) => {
      if (index !== at) return { loss, parts };
      if (column < 0) return { loss: loss + by, parts };
      const [first, ...rest] = parts;
      const changed = first.map((value, each) => (each === column ? value + by : value)) as Part;
      return { loss, parts: [changed, ...rest] };
    });
  const columns: Array<[clause: string, column: number]> = [
    ["1091(a)", -1],
    ["1.1091-1(c)", 0],
    ["1091(d)", 1],
    ["1223(3)", 2],
  ];
  for (const by of [1_000, 1])
    for (const at of blocks.keys())
      for (const [clause, column] of columns)
        expectClause(
          `block ${at}, ${clause} + ${by}`,
          checkMatching(blocks, change(at, by, column)),
          clause,
        );
  const late = [blocks[0], { ...blocks[1], bought: "1954-12-03" }, blocks[2]];
  expectClause("purchase date input", checkMatching(late, answer), "1091(a)");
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

const dates = { read: 0, unread: 0, twoPurchases: 0 };

/*
 * A sale at a loss, and another listed purchase that the module counts as its replacement (`Replaces`).
 * This asks whether some of the loss is disallowed, not how much. One purchase is one day in one account.
 */
function informAboutDates(scenario: string, sales: Sale[]): void {
  const purchases = new Map<string, number>();
  const readable = sales.flatMap((sale) => {
    const sold = isoOf(sale.dateSold, 2099);
    const bought = isoOf(sale.dateAcquired, TAX_YEAR);
    if (sold === undefined || bought === undefined) {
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
      shares: 1,
      cost: cents(sale.row.basis),
      price: cents(sale.row.proceeds),
    };
    return [{ sale, name: sale.description, share: (blockOf(block, 0, 1) as any).dtor_share }];
  });
  for (const { sale, name, share } of readable) {
    const others = readable.filter((other) => other.name === name && other.share !== share);
    const isNamedTwice = others.some((other) => !other.share.dtor_purchase.eq(share.dtor_purchase));
    if (isNamedTwice) dates.twoPurchases += 1;
    const isLoss = cents(sale.row.basis) > cents(sale.row.proceeds);
    if (isLoss && !isWash(sale.row) && others.some((other) => checks.Replaces(share, other.share)))
      washByDates.push(`${scenario}, sale ${sale.tradeId}`);
  }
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
  /* One row with "VARIOUS": a lot with a loss of $500, disallowed, and a lot with a gain of $1,500. */
  { name: "case two lots on one row", proceeds: 25_000, basis: 24_000, adjustment: 500 },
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
  const negative = { proceeds: 8_000, basis: 10_000, codes: "W", adjustment: -1_200 };
  const row12 = { codeW: true, d: 8_000, e: 10_000, g: -1_200, h: -3_200 };
  expectClause("a negative code W amount", checkRow(negative, row12), "8949 code W");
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
  console.log(`With sales and no code W, so no amount checked: ${counts.noWash}`);
  console.log(`With a wash sale, so amounts checked: ${counts.washReturns}`);
  console.log(`Form 8949 rows with every amount checked: ${counts.washRows}`);
  console.log(`Form 8949 pages, line 2 checked: ${counts.pages}`);
  console.log(`Schedule D lines checked: ${counts.lines}`);
  console.log(
    `Other rows: ${counts.otherRows}. Only the missing code W is checked: a wrong amount on them passes`,
  );
  console.log("Checked rows that reach each case:");
  for (const [rule, count] of reached) console.log(`  ${String(count).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  console.log("For information, questions for the intake:");
  console.log(`  Code W amounts above the loss on their row: ${moreThanTheLoss.length}`);
  for (const each of moreThanTheLoss) console.log(`    - ${each}`);
  console.log(
    `  Wash sales by the dates of the listed sales, with no code W: ${washByDates.length}. ` +
      `Read: ${dates.read} sales (not scenarios), ${dates.twoPurchases} of them with another purchase of the same name; ` +
      `without a readable date: ${dates.unread}.`,
  );
  console.log(
    "  This proves little: unsold replacements are not in the facts, and names must match exactly.",
  );
  for (const each of washByDates) console.log(`    - ${each}`);
  changeOnPassingReturn();
  await runMadeCases(scenarios);
  runExamples();
  openQuestion();
  totalKeepsTheCents();
  limitTests();
  changeEachAmount();
  console.log(`Published examples and made matchings checked: ${EXAMPLES.length}`);
  tracker.finish("IRC-1091");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
