/*
 * Runs the modules of §§ 1(j), 3 and 1(h) on every 2025 scenario: Form 1040 lines 3a and 16, and Schedule D
 * lines 18 and 19. The tax under $100,000 is the Tax Table's.
 *
 * Four kinds of checks:
 *   1. The printed tables. All 2,062 rows of the 2025 Tax Table, the 20 rows of the Tax Computation
 *      Worksheet, and the tax that § 1(j)(2) prints for 2018, each read from the library's own blocks.
 *   2. Each scenario with a Form 1040. Line 16 also adds taxes of other sections. They are taken off first,
 *      at the engine's amounts:
 *        - Form 8814 line 15 of every child (§ 1(g)(7)) and Form 4972 line 30 or 7 (box 1 and box 2);
 *        - the amounts written next to box 3: Form 8621 (1291TAX), Form 8978, an education credit recapture
 *          (ECR), § 962 and § 965 (965INC).
 *      Three taxes stand in the place of the tax on taxable income. There a line that asks for this tax is
 *      checked instead of line 16:
 *        - Form 8615 (§ 1(g)): line 17, the tax on the child's taxable income;
 *        - Schedule J (§ 1301): line 4, the tax on the income without the elected farm income;
 *        - Form 2555 (§ 911(f)): no line of the return holds one. sweep911.ts checks line 16, and this script
 *          checks the other three lines.
 *      Each run prints every tax that it takes off, and every return where another line is checked.
 *   3. Made returns through the engine, at each edge that few scenarios touch.
 *   4. The engine's two tax worksheets and its tax table on a grid of made amounts around every edge.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts and decisions: the filing status, the qualified dividends (Form 1099-DIV box 1b and
 *     Schedules K-1), the collectibles gain (Form 1099-DIV box 2d, Schedules K-1, the sales with code C and the
 *     stated answer for Forms 6252 and 8824), the small business stock (code Q), and the buildings sold with
 *     what a fund, an entity or a trust reports as unrecaptured section 1250 gain (box 2b, Schedules K-1).
 *   - Engine lines of other sections: Form 1040 line 15 (§ 63), Schedule D lines 7, 14, 15 and 16, or Form
 *     1040 line 7a (§§ 1211, 1212 and 1222), Form 4952 lines 4e and 4g (§ 163(d)), Form 4797 lines 7 and 8
 *     (§ 1231), and Form 8814 line 9 (§ 1(g)(7)).
 *   - The engine's exchange rates, for dividends in a foreign currency.
 *   - The unrecaptured section 1250 gain in an installment sale (Form 6252, § 453): an amount of the engine
 *     that no form prints.
 * Nothing here checks these amounts, nor the taxes that are taken off line 16.
 *
 * Line 16 has two lawful amounts (1H-ROUND-ONCE): rounded once, and with each worksheet line rounded, as the
 * engine does. Any other amount fails. The run names the returns where the two differ.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import exchangeRatesMod from "../../../../engine/src/currency/rates.js";
import factsMod from "../../../../engine/src/facts/index.js";
import qdcgMod from "../../../../engine/src/worksheets/qdcg.js";
import scheduleDTaxMod from "../../../../engine/src/worksheets/scheduleDTax.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { resolveMainRepoRoot, resolveRepoFile } from "../../scripts/generateSourceIds.mjs";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import {
  assertCatalogFieldId,
  bool,
  hasField,
  num,
  str,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { dailyRate, isoDayOf } =
  exchangeRatesMod as typeof import("../../../../engine/src/currency/rates.js");
const { isDividendFactKey } = factsMod as typeof import("../../../../engine/src/facts/index.js");
const { computeQdcg, taxByAmount } =
  qdcgMod as typeof import("../../../../engine/src/worksheets/qdcg.js");
const { computeScheduleDTax } =
  scheduleDTaxMod as typeof import("../../../../engine/src/worksheets/scheduleDTax.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
type Status = Parameters<typeof taxByAmount>[1];
type Fields = Record<string, unknown>;
type Dafny = any;

const TAX_YEAR = 2025;

/* === The compiled modules === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ BigNumber, _dafny, TaxCore, IRC__001h__CapitalGains, IRC__001j__RateSchedule })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const gainsLaw = dafny.IRC__001h__CapitalGains;
const gainsRules = gainsLaw.__default;
const ratesLaw = dafny.IRC__001j__RateSchedule;
const ratesRules = ratesLaw.__default;

const big = (value: number): Dafny => {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new dafny.BigNumber(value);
};
const seq = (items: Dafny[]): Dafny => dafny._dafny.Seq.of(...items);

const STATUS_NAMES: Record<Status, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};
const STATUSES = Object.keys(STATUS_NAMES) as Status[];
const statusOf = (status: Status): Dafny =>
  dafny.TaxCore.FilingStatus[`create_${STATUS_NAMES[status]}`]();

interface Building {
  depreciation: number;
  gain: number;
  ordinaryIncome: number;
}

interface Input {
  taxYear: number;
  status: Status;
  taxableIncome: number;
  /* In cents. */
  qualifiedDividends: number;
  netCapitalGain: number;
  elected: number;
  gainFromInvestmentProperty: number;
  collectibles: number;
  stock: { excluded: number; percentage: number }[];
  netShortTermLoss: number;
  longTermLossCarryover: number;
  buildings: Building[];
  otherBusinessProperty: number;
  netSection1231Gain: number;
  recaptured: number;
  otherProperty: number;
}

const factsOf = (input: Input): Dafny =>
  gainsLaw.Facts.create_Facts(
    big(input.taxYear),
    statusOf(input.status),
    big(input.taxableIncome),
    big(input.qualifiedDividends),
    big(input.netCapitalGain),
    big(input.elected),
    big(input.gainFromInvestmentProperty),
    big(input.collectibles),
    seq(
      input.stock.map(({ excluded, percentage }) =>
        gainsLaw.SmallBusinessStock.create_SmallBusinessStock(big(excluded), big(percentage)),
      ),
    ),
    big(input.netShortTermLoss),
    big(input.longTermLossCarryover),
    gainsLaw.DepreciatedRealProperty.create_DepreciatedRealProperty(
      seq(
        input.buildings.map((each) =>
          gainsLaw.SoldBuilding.create_SoldBuilding(
            big(each.depreciation),
            big(each.gain),
            big(each.ordinaryIncome),
          ),
        ),
      ),
      big(input.otherBusinessProperty),
      big(input.netSection1231Gain),
      big(input.recaptured),
      big(input.otherProperty),
    ),
  );

interface Snapshot {
  line3a: number;
  line18: number;
  line19: number;
  tax: number;
}

const snapshotOf = ({ line3a, line18, line19, tax }: Snapshot): Dafny =>
  gainsLaw.ReturnSnapshot.create_ReturnSnapshot(big(line3a), big(line18), big(line19), big(tax));

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

const violationsOf = (found: Dafny): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => ({
    clause: found[index].dtor_clause.toVerbatimString(false),
    law: found[index].dtor_expected.toNumber(),
    engine: found[index].dtor_actual.toNumber(),
  }));

const checkGains = (input: Input, snapshot: Snapshot): Violation[] =>
  violationsOf(gainsRules.Check__IRC__001h(factsOf(input), snapshotOf(snapshot)));

const checkRates = (status: Status, amount: number, tax: number, taxYear = TAX_YEAR): Violation[] =>
  violationsOf(
    ratesRules.Check__IRC__001j(
      ratesLaw.Facts.create_Facts(big(taxYear), statusOf(status), big(amount)),
      big(tax),
    ),
  );

const textOf = (found: Violation[]): string =>
  found.map(({ clause, law, engine }) => `${clause}: law ${law}, engine ${engine}`).join("; ");

/* === Counting === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = {
  scenarios: 0,
  line16: 0,
  line17: 0,
  line4: 0,
  withForm2555: 0,
  made: 0,
  rows: 0,
  grid: 0,
};
/* What is taken off line 16, and what is checked in its place. */
const takenOff: string[] = [];
const replaced: string[] = [];
/* Returns, and grid points, where the engine has the second lawful amount and not the first. */
const byLine: string[] = [];
let gridByLine = 0;

const LINE_16 = "1(h)(1)/1040 line 16";

/* Which rules the checked returns reach, on scenarios and on made returns. */
const RULES: ReadonlyArray<[rule: string, reached: (input: Input, parts: Parts) => boolean]> = [
  ["§ 3(a): the Tax Table on all income", (input) => input.taxableIncome < 100_000],
  ["§ 1(j)(2): $100,000 or more", (input) => input.taxableIncome >= 100_000],
  ["§ 1(j)(2): the 37 percent rate", (input, parts) => parts.ordinary > endOf(input.status, 6)],
  ["§ 1(h)(1)(B): gain at 0 percent", (_, parts) => parts.atZero > 0],
  ["§ 1(h)(1)(C): gain at 15 percent", (_, parts) => parts.at15 > 0],
  ["§ 1(h)(1)(D): gain at 20 percent", (_, parts) => parts.at20 > 0],
  ["§ 1(h)(1)(E): gain at 25 percent", (_, parts) => parts.at25 > 0],
  ["§ 1(h)(1)(F): gain at 28 percent", (_, parts) => parts.at28 > 0],
  [
    "§ 1(h)(1)(A)(ii): gain at the ordinary rates below 25 percent",
    (input, parts) => parts.ordinary > Math.max(0, input.taxableIncome - preferred(input)),
  ],
  ["§ 1(h)(1): more gain than taxable income", (input) => preferred(input) > input.taxableIncome],
  ["§ 1(h)(2): an investment income election", (input) => input.elected > 0],
  [
    "§ 1(h)(11)(D)(i): an election that reaches the dividends",
    (input) => input.elected > input.gainFromInvestmentProperty,
  ],
  ["§ 1(h)(4)(A)(i): collectibles", (input) => input.collectibles !== 0],
  ["§ 1(h)(7): small business stock", (input) => input.stock.length > 0],
  [
    "§ 1(h)(4)(B): a loss against the gains at 28 and 25 percent",
    (input) =>
      input.netCapitalGain > 0 &&
      input.netShortTermLoss + input.longTermLossCarryover > 0 &&
      (input.collectibles > 0 || input.otherProperty > 0 || input.buildings.length > 0),
  ],
  ["§ 1(h)(6)(A)(i): a building with depreciation", (input) => input.buildings.length > 0],
  [
    "§ 1(h)(6)(B): the net section 1231 gain is the limit",
    (input) =>
      input.netCapitalGain > 0 &&
      input.netSection1231Gain <
        input.otherBusinessProperty +
          input.buildings.reduce(
            (total, each) =>
              total + Math.max(0, Math.min(each.depreciation, each.gain) - each.ordinaryIncome),
            0,
          ),
  ],
  ["§ 1(h)(8): a recaptured section 1231 loss", (input) => input.recaptured > 0],
];
const reached = new Map(RULES.map(([rule]) => [rule, { scenarios: 0, made: 0 }]));

interface Parts {
  ordinary: number;
  atZero: number;
  at15: number;
  at20: number;
  at25: number;
  at28: number;
}

const preferred = (input: Input): number =>
  input.netCapitalGain + Math.round(input.qualifiedDividends / 100) - input.elected;

const endOf = (status: Status, end: number): number =>
  ratesRules
    .Clause__1__j__3__TableFor(statusOf(status), big(TAX_YEAR))
    [`dtor_end${end}`].toNumber();

function partsOf(status: Status, income: number, gains: Dafny): Parts {
  const parts = gainsRules.Clause__1__h__1__Parts(statusOf(status), big(income), gains);
  return {
    ordinary: parts.dtor_ordinary.toNumber(),
    atZero: parts.dtor_atZero.toNumber(),
    at15: parts.dtor_at15.toNumber(),
    at20: parts.dtor_at20.toNumber(),
    at25: parts.dtor_at25.toNumber(),
    at28: parts.dtor_at28.toNumber(),
  };
}

/* The tax rounded once. */
const lawTaxOf = (input: Input): number =>
  gainsRules
    .TaxWithGains(
      statusOf(input.status),
      big(input.taxableIncome),
      gainsRules.GainsOf(factsOf(input)),
    )
    .toNumber();

function countRules(input: Input, isMade: boolean): void {
  const parts = partsOf(input.status, input.taxableIncome, gainsRules.GainsOf(factsOf(input)));
  for (const [rule, isReached] of RULES) {
    const count = reached.get(rule);
    if (count !== undefined && isReached(input, parts)) count[isMade ? "made" : "scenarios"] += 1;
  }
}

/* === 1. The printed tables === */

const databases = new Map<string, DatabaseSync>();
function printed(path: string, where: string, value: string): string[] {
  const found =
    databases.get(path) ??
    new DatabaseSync(resolveRepoFile(path, resolveMainRepoRoot()), { readOnly: true });
  databases.set(path, found);
  const rows = found
    .prepare(`SELECT text FROM ref_blocks WHERE ${where} = ? ORDER BY block_id`)
    .all(value) as { text: string }[];
  if (rows.length === 0) throw new Error(`${path} has no block for ${value}`);
  return rows.map(({ text }) => text);
}

const CORPUS = "canon/.data/corpus.db";
const LAW = "canon/.data/law/federal.db";
const numberIn = (text: string): number => Number(text.replaceAll(/[$,]/g, ""));

function fail(ok: boolean, message: string): void {
  if (!ok) tracker.recordFail(message);
}

/* Each printed row has a tax for single, joint, separate and head of household. */
const COLUMNS: Status[][] = [
  ["single"],
  ["married_filing_jointly", "qualifying_surviving_spouse"],
  ["married_filing_separately"],
  ["head_of_household"],
];

function taxTableRows(): void {
  const text = printed(CORPUS, "section_id", "irs-1040-inst-2025::sec::assemble-your").join("\n");
  const rows = text
    .split("\n")
    .map((line) => line.trim().split(" "))
    .filter((cells) => cells.length === 6 && cells.every((cell) => /^[\d,]+$/.test(cell)))
    .map((cells) => cells.map(numberIn))
    .sort(([low], [otherLow]) => low - otherLow);
  fail(rows.length === 2_062, `the Tax Table has ${rows.length} rows, not 2,062`);
  let next = 0;
  for (const [low, high, ...taxes] of rows) {
    fail(low === next, `the Tax Table has a gap at ${next}`);
    next = high;
    COLUMNS.forEach((statuses, column) => {
      for (const status of statuses) {
        const found = [low, high - 1].flatMap((amount) =>
          checkRates(status, amount, taxes[column]),
        );
        fail(found.length === 0, `Tax Table row ${low} to ${high}, ${status}: ${textOf(found)}`);
      }
    });
    counts.rows += 1;
  }
  fail(next === 100_000, `the Tax Table ends at ${next}`);
}

const scheduleCents = (status: Status, amount: number, taxYear: number): number =>
  ratesRules.Clause__1__j__1__ScheduleCents(big(amount), statusOf(status), big(taxYear)).toNumber();

/* "Over $103,350 but not over $197,300 $ × 24% (0.24) $ $ 7,153.00 $": the rate, less the amount. */
function taxComputationWorksheet(): void {
  const text = printed(
    CORPUS,
    "section_id",
    "irs-1040-inst-2025::sec::2025-tax-computation-worksheet-line-16",
  ).join("\n");
  const row =
    /(At least|Over) \$([\d,]+)(?: but not over \$([\d,]+))? \$ × (\d+)% \([\d.]+\) \$ \$ ([\d,.]+) \$/g;
  const rows = [...text.matchAll(row)];
  fail(rows.length === 20, `the Tax Computation Worksheet has ${rows.length} rows, not 20`);
  rows.forEach(([, start, from, to, rate, less], index) => {
    const first = numberIn(from) + (start === "Over" ? 1 : 0);
    const last = to === undefined ? 5_000_000 : numberIn(to);
    for (const status of COLUMNS[Math.floor(index / 5)])
      for (const amount of [first, last]) {
        const cents = Number(rate) * amount - Math.round(numberIn(less) * 100);
        const law = scheduleCents(status, amount, TAX_YEAR);
        fail(law === cents, `Tax Computation Worksheet, ${status}, ${amount}: ${law} and ${cents}`);
      }
    counts.rows += 1;
  });
}

/* "Over $19,050 but not over $77,400 | $1,905, plus 12% of the excess over $19,050." */
function tablesOf2018(): void {
  ["A", "C", "D", "B"].forEach((letter, column) => {
    const [text] = printed(LAW, "block_id", `usc-26-2025::sec::s1::j-2-${letter}`);
    const rows = [...text.matchAll(/Over \$([\d,]+)[^|]*\| \$([\d,.]+), plus (\d+)%/g)];
    fail(rows.length === 6, `§ 1(j)(2)(${letter}) prints ${rows.length} rows with a tax, not 6`);
    const statuses = COLUMNS[{ A: 1, C: 0, D: 2, B: 3 }[letter] ?? column];
    for (const [, from, tax, rate] of rows)
      for (const status of statuses) {
        const start = numberIn(from);
        const cents = Math.round(numberIn(tax) * 100);
        const law = [0, 100].map((more) => scheduleCents(status, start + more, 2018));
        const right = law[0] === cents && law[1] === cents + 100 * Number(rate);
        fail(right, `§ 1(j)(2)(${letter}), ${status}, ${from}: ${law.join(" and ")}`);
        counts.rows += 1;
      }
  });
}

/* === 2. The scenarios === */

const files = (result: Evaluated, formId: string): boolean => {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
};

/* The lines of a form that files; a form that does not file has none. */
function linesOf(result: Evaluated, formId: string): Fields {
  if (formId !== "form-1040" && !files(result, formId)) return {};
  return Object.fromEntries(
    (result.forms.get(formId)?.fields ?? []).flatMap((field) =>
      field.result?.ok ? [[field.fieldId, field.result.value]] : [],
    ),
  );
}

const line = (result: Evaluated, formId: string, suffix: string): number =>
  num(linesOf(result, formId), `${formId}.${suffix}`);

function lineOnEveryCopy(result: Evaluated, formId: string, suffix: string): number {
  assertCatalogFieldId(`${formId}.0.${suffix}`);
  return Object.entries(linesOf(result, formId))
    .filter(([fieldId, value]) => fieldId.endsWith(suffix) && typeof value === "number")
    .reduce((total, [, value]) => total + (value as number), 0);
}

const filingStatus = (scenario: Scenario): Status =>
  scenario.decisions.find(({ decisionKey }) => decisionKey === "decisions.scope.filing_status")
    ?.decision as Status;

const amountIn = (value: unknown, name: string): number => {
  const amount = (value as Record<string, unknown> | null | undefined)?.[name];
  return typeof amount === "number" ? amount : 0;
};
const cents = (amount: number): number => Math.round(amount * 100);
const total = (amounts: number[]): number => amounts.reduce((all, each) => all + each, 0);

interface ForeignCurrency {
  code: string;
  byDate?: { date: string; amounts: Record<string, number> }[];
}

/* Dividends in a foreign currency: each payment at the rate of its day, by the engine's tables. */
function foreignDividends({ code, byDate = [] }: ForeignCurrency, box: string): number {
  return total(
    byDate.map(({ date, amounts }) => {
      const rate = dailyRate(code, isoDayOf(date) ?? "");
      if (!rate.ok) throw new Error(rate.gap);
      return cents((amounts[box] ?? 0) / rate.rate);
    }),
  );
}

/* A box of the Forms 1099-DIV, in cents. */
const dividendBox = (scenario: Scenario, box: string): number =>
  total(
    scenario.facts
      .filter(({ category, key }) => category === "investment_income" && isDividendFactKey(key))
      .map(({ value }) => {
        const { foreignCurrency } = value as { foreignCurrency?: ForeignCurrency };
        return foreignCurrency === undefined
          ? cents(amountIn(value, box))
          : foreignDividends(foreignCurrency, box);
      }),
  );

interface EntityBox {
  box: string;
  amount?: number;
}

/* A box of the Schedules K-1, in cents, by the box number that each of the three forms gives it. */
const entityBox = (scenario: Scenario, boxes: Record<string, string>): number =>
  total(
    Object.entries(boxes).flatMap(([entity, box]) =>
      scenario.facts
        .filter(({ key }) => key.startsWith(`k1.${entity}.`))
        .flatMap(({ value }) => (value as { boxes?: EntityBox[] }).boxes ?? [])
        .filter((each) => each.box === box)
        .map((each) => cents(each.amount ?? 0)),
    ),
  );

const wholeDollars = (inCents: number): number => Math.floor((inCents + 50) / 100);

interface Sale {
  dateAcquired?: string;
  dateSold?: string;
  proceeds: number;
  costBasis?: number;
  adjustmentCode?: string;
  adjustmentAmount?: number;
}

const dateOf = (text: string | undefined): number => {
  const [month, day, year] = (text ?? "").split("/").map(Number);
  return year * 10_000 + month * 100 + day;
};

/* Sales held for more than one year with a code of Form 8949 column (f). */
const longTermSales = (scenario: Scenario, code: string): Sale[] =>
  scenario.facts
    .filter(({ key }) => /\.trades\./.test(key))
    .map(({ value }) => value as Sale)
    .filter((sale) => (sale.adjustmentCode ?? "").includes(code))
    .filter((sale) => dateOf(sale.dateSold) - dateOf(sale.dateAcquired) > 10_000);

const gainOf = (sale: Sale): number =>
  Math.round(sale.proceeds) -
  Math.round(sale.costBasis ?? 0) +
  Math.round(sale.adjustmentAmount ?? 0);

/* § 1202(a)(3) and (4): stock acquired after February 17, 2009, and after September 27, 2010. */
function stockOf(sale: Sale): Input["stock"][number] {
  const acquired = dateOf(sale.dateAcquired);
  if (!(acquired > 20090217)) throw new Error("no fact says the § 1202 percentage of the stock");
  const percentage = acquired > 20100927 ? 100 : 75;
  return { excluded: -Math.round(sale.adjustmentAmount ?? 0), percentage };
}

interface BuildingSale {
  kind: string;
  dateAcquired: string;
  dateSold: string;
  grossSalesPrice: number;
  costOrOtherBasis: number;
  expenseOfSale?: number;
  depreciationAllowed?: number;
  additionalDepreciationAfter1975?: number;
}

/* Form 4797 Part III: the buildings sold at a gain. Line 26g is line 26a, or the gain if that is less. */
const buildingsOf = (scenario: Scenario): Building[] =>
  scenario.facts
    .filter(({ key }) => key.startsWith("business_property_sale."))
    .map(({ value }) => value as BuildingSale)
    .filter((sale) => sale !== null && sale.kind === "section_1250")
    .map((sale) => {
      const depreciation = Math.round(sale.depreciationAllowed ?? 0);
      const basis = Math.round(sale.costOrOtherBasis + (sale.expenseOfSale ?? 0)) - depreciation;
      const gain = Math.round(sale.grossSalesPrice) - basis;
      const additional = Math.round(sale.additionalDepreciationAfter1975 ?? 0);
      return { depreciation, gain, ordinaryIncome: Math.min(gain, additional) };
    })
    .filter(({ gain }) => gain > 0);

/* The Forms 8814 of the return, one for each child. The return holds only the first copy. */
function childrensForms(result: Evaluated, name: "line9" | "line15"): number {
  if (!files(result, "form-8814")) return 0;
  const { form8814Totals } = result.ctx.filingInfo as {
    form8814Totals?: Partial<Record<typeof name, number>>;
  };
  const amount = form8814Totals?.[name];
  if (amount === undefined) throw new Error(`Form 8814 files and has no ${name}`);
  return amount;
}

interface InstallmentTotal {
  amounts?: number[];
}

/* The section 1250 gain in the year's installments, which Form 6252 does not print. */
function installments(result: Evaluated, name: "worksheetLine4" | "worksheetLine12"): number {
  const { form6252Totals } = result.ctx.filingInfo as {
    form6252Totals?: Record<string, InstallmentTotal | undefined>;
  };
  return total(form6252Totals?.[name]?.amounts ?? []);
}

/* § 1222(11): the smaller of Schedule D lines 15 and 16, or Form 1040 line 7a. */
function netCapitalGain(result: Evaluated): number {
  const form1040 = linesOf(result, "form-1040");
  if (!files(result, "schedule-d")) {
    const reported = bool(form1040, "form-1040.line.7b_schedule_d_not_required");
    return reported ? Math.max(0, num(form1040, "form-1040.line.7a")) : 0;
  }
  const longTerm = line(result, "schedule-d", "0.line.15_net_long_term_gain_loss");
  return Math.max(
    0,
    Math.min(longTerm, line(result, "schedule-d", "1.line.16_combined_gain_loss")),
  );
}

const statedCollectibles = (scenario: Scenario): number =>
  total(
    scenario.facts
      .filter(({ key }) => key === "capital_gains.collectibles_gain_other_forms")
      .map(({ value }) => (typeof value === "number" ? Math.round(value) : 0)),
  );

function inputOf(scenario: Scenario, result: Evaluated): Input {
  const election = (suffix: string): number => line(result, "form-4952", suffix);
  return {
    taxYear: scenario.taxYear,
    status: filingStatus(scenario),
    taxableIncome: line(result, "form-1040", "line.15"),
    qualifiedDividends:
      dividendBox(scenario, "box1b") +
      entityBox(scenario, { partnership: "6b", s_corporation: "5b", trust: "2b" }) +
      cents(childrensForms(result, "line9")),
    netCapitalGain: netCapitalGain(result),
    elected: election("0.line.4g_elected_investment_income"),
    gainFromInvestmentProperty: election("0.line.4e_smaller_net_gain_or_capital_gain"),
    collectibles:
      total(longTermSales(scenario, "C").map(gainOf)) +
      statedCollectibles(scenario) +
      wholeDollars(
        dividendBox(scenario, "box2d") +
          entityBox(scenario, { partnership: "9b", s_corporation: "8b", trust: "4b" }),
      ),
    stock: longTermSales(scenario, "Q").map(stockOf),
    netShortTermLoss: Math.max(0, -line(result, "schedule-d", "0.line.7_net_short_term_gain_loss")),
    longTermLossCarryover: line(result, "schedule-d", "0.line.14_long_term_loss_carryover"),
    buildings: buildingsOf(scenario),
    otherBusinessProperty:
      installments(result, "worksheetLine4") +
      wholeDollars(entityBox(scenario, { partnership: "9c", s_corporation: "8c" })),
    netSection1231Gain: line(result, "form-4797", "0.line.7_net_section_1231_gain_loss"),
    recaptured: line(result, "form-4797", "0.line.8_nonrecaptured_section_1231_losses"),
    otherProperty:
      installments(result, "worksheetLine12") +
      wholeDollars(dividendBox(scenario, "box2b") + entityBox(scenario, { trust: "4c" })),
  };
}

/* The amounts next to box 3 of line 16: "1291TAX 1,305; Form 8978 7,718". */
function box3Taxes(result: Evaluated): [name: string, amount: number][] {
  const entries = str(linesOf(result, "form-1040"), "form-1040.line.16_other_form_number");
  if (entries === "") return [];
  return entries.split("; ").map((entry) => {
    const split = entry.lastIndexOf(" ");
    const text = entry.slice(split + 1);
    const amount = numberIn(text.replaceAll(/[()-]/g, ""));
    if (Number.isNaN(amount)) throw new Error(`line 16 box 3 holds "${entry}"`);
    return [entry.slice(0, split), /[(-]/.test(text) ? -amount : amount];
  });
}

/* The taxes of other sections in line 16. */
function otherTaxes(result: Evaluated): [name: string, amount: number][] {
  const lumpSum =
    lineOnEveryCopy(result, "form-4972", "line.30_tax_on_lump_sum_distribution") ||
    lineOnEveryCopy(result, "form-4972", "line.7_capital_gain_tax");
  const inBoxes: [string, number][] = [
    ["Form 8814", childrensForms(result, "line15")],
    ["Form 4972", lumpSum],
  ];
  return [...inBoxes, ...box3Taxes(result)].filter(([, amount]) => amount !== 0);
}

/* Why the engine leaves a line blank: a gap, or the answers it waits for. Undefined: it gives no reason. */
function whyBlank(result: Evaluated, formId: string, fieldId: string): string | undefined {
  const found = result.forms.get(formId)?.fields.find((field) => field.fieldId === fieldId)?.result;
  if (found !== undefined && !found.ok) {
    const { unsupported, behindGap, reason } = found as {
      unsupported?: boolean;
      behindGap?: unknown;
      reason?: string;
    };
    if (unsupported === true || behindGap !== undefined)
      return `engine gap: ${(reason ?? "no reason").slice(0, 200)}`;
  }
  const waiting = [...result.forms.values()].flatMap((form) =>
    files(result, form.formId) ? form.missingInputs.map((key) => `${key} (${form.formId})`) : [],
  );
  return waiting.length > 0 ? `the engine waits for ${waiting.join(", ")}` : undefined;
}

interface Passing {
  input: Input;
  snapshot: Snapshot;
}
const passing = new Map<string, Passing>();

function record(name: string, found: Violation[], isMade: boolean): boolean {
  if (found.length > 0) tracker.recordFail(`${name}: ${textOf(found)}`);
  else if (isMade) counts.made += 1;
  else tracker.recordPass();
  return found.length === 0;
}

interface TaxLine {
  count: "line16" | "line17" | "line4";
  tax: number;
}

/* The amount to check, and the line it is on. Undefined: the return has none. */
function taxLine(name: string, result: Evaluated): TaxLine | undefined {
  const line16 = line(result, "form-1040", "line.16");
  const inPlace = (count: TaxLine["count"], label: string, tax: number): TaxLine => {
    replaced.push(`${name}: line 16 is $${line16}, not checked. ${label} is $${tax}, checked`);
    return { count, tax };
  };
  if (files(result, "form-2555")) return undefined;
  if (files(result, "form-8615")) {
    const tax = line(result, "form-8615", "0.line.17_tax_on_line_4");
    return inPlace("line17", "Form 8615 line 17", tax);
  }
  if (files(result, "schedule-j")) {
    const tax = line(result, "schedule-j", "0.line.4_tax_on_line3_2025");
    return inPlace("line4", "Schedule J line 4", tax);
  }
  const others = otherTaxes(result);
  for (const [tax, amount] of others)
    takenOff.push(`${name}: ${tax}, $${amount} of the $${line16} on line 16`);
  return { count: "line16", tax: line16 - total(others.map(([, amount]) => amount)) };
}

/* § 1301(a)(1)(A): Schedule J line 4 taxes the income without the elected farm income and its gain. */
function withoutFarmIncome(input: Input, result: Evaluated): Input {
  if (!files(result, "schedule-j")) return input;
  const gain = line(result, "schedule-j", "0.line.2b_net_capital_gain_included");
  if (line(result, "schedule-j", "0.line.2c_unrecaptured_1250_gain") > 0)
    throw new Error("Schedule J line 2c: the gain at 25 percent is not split here");
  return {
    ...input,
    taxableIncome: line(result, "schedule-j", "0.line.3_income_less_elected_farm"),
    netCapitalGain: input.netCapitalGain - gain,
  };
}

function checkReturn(name: string, scenario: Scenario, result: Evaluated, isMade: boolean): void {
  if (!files(result, "form-1040")) {
    leftOut.push(`${name}: the return holds no Form 1040`);
    return;
  }
  const form1040 = linesOf(result, "form-1040");
  const blank = ["form-1040.line.15", "form-1040.line.16"].find((id) => !hasField(form1040, id));
  if (blank !== undefined) {
    const why = whyBlank(result, "form-1040", blank);
    if (why === undefined) tracker.recordFail(`${name}: ${blank} is blank with no reason`);
    else leftOut.push(`${name}: ${why}`);
    return;
  }
  const checked = taxLine(name, result);
  const input = withoutFarmIncome(inputOf(scenario, result), result);
  const once = lawTaxOf(input);
  const snapshot = {
    line3a: num(form1040, "form-1040.line.3a"),
    line18: line(result, "schedule-d", "1.line.18_rate_gain_worksheet_amount"),
    line19: line(result, "schedule-d", "1.line.19_unrecaptured_sec1250_gain"),
    tax: checked?.tax ?? once,
  };
  if (checked === undefined) {
    leftOut.push(
      `${name}, line 16 only: Form 2555 files, so § 911(f) gives it. sweep911.ts checks it`,
    );
    record(`${name} (lines 3a, 18 and 19)`, checkGains(input, snapshot), isMade);
    counts.withForm2555 += isMade ? 0 : 1;
    return;
  }
  if (checked.tax !== once)
    byLine.push(`${name}: $${checked.tax} in whole dollars line by line, $${once} rounded once`);
  if (!isMade) counts[checked.count] += 1;
  countRules(input, isMade);
  if (record(name, checkGains(input, snapshot), isMade)) passing.set(name, { input, snapshot });
  /* With no gain and no dividends the module of § 1(j) and § 3 alone gives the tax. */
  if (preferred(input) + input.elected === 0) {
    const found = checkRates(input.status, input.taxableIncome, checked.tax);
    if (found.length > 0) tracker.recordFail(`${name}, § 1(j) alone: ${textOf(found)}`);
  }
}

/* A scenario lists the forms it locks. The return also holds each form that the engine must file. */
async function wholeReturn(scenario: Scenario): Promise<Evaluated> {
  const listed = scenario.forms.map(({ formId }) => formId);
  const first = await evaluateScenarioForms(scenario);
  const { mustFile } = first.filingInfo as { mustFile?: Record<string, { value?: unknown }> };
  const needed = Object.entries(mustFile ?? {})
    .filter(([, resolution]) => resolution.value === true)
    .map(([formId]) => formId);
  const formIds = [...new Set([...listed, ...needed])];
  return formIds.length === listed.length ? first : evaluateScenarioForms(scenario, formIds);
}

/* === 3. Made returns, through the engine === */

type Fact = Scenario["facts"][number];
type Change = Record<string, unknown>;

interface MadeReturn {
  name: string;
  base: string;
  /* Changes to the value of a fact, by its key. */
  facts?: Record<string, Change>;
  /* Facts that the base does not have, by key, with the category. */
  added?: Record<string, [category: string, value: unknown]>;
  decisions?: Record<string, unknown>;
}

const factRow = (base: Scenario, key: string, category: string, value: unknown): Fact =>
  ({ ...base.facts[0], id: `sweep-001-${key}`, key, category, value }) as Fact;

function makeScenario(base: Scenario, made: MadeReturn): Scenario {
  const { facts = {}, added = {}, decisions = {} } = made;
  for (const key of Object.keys(facts))
    if (!base.facts.some((fact) => fact.key === key)) throw new Error(`${made.name}: no ${key}`);
  const changed = base.facts.map((fact) =>
    fact.key in facts
      ? { ...fact, value: { ...(fact.value as object), ...facts[fact.key] } }
      : fact,
  );
  const more = Object.entries(added).map(([key, [category, value]]) =>
    factRow(base, key, category, value),
  );
  const kept = base.decisions.filter(({ decisionKey }) => !(decisionKey in decisions));
  const stated = Object.entries(decisions).map(([decisionKey, decision]) => ({
    ...base.decisions[0],
    decisionKey,
    decision,
  }));
  return {
    ...base,
    name: made.name,
    facts: [...changed, ...more],
    decisions: [...kept, ...stated],
  } as Scenario;
}

const wageFact = (scenario: Scenario): Fact => {
  const found = scenario.facts.find(({ category }) => category === "wages");
  if (found === undefined) throw new Error(`${scenario.name} has no wages`);
  return found;
};

const STATUS_DECISION = "decisions.scope.filing_status";

/* A scenario whose only income is wages, for each filing status. */
const WAGE_EARNERS: Record<Status, string> = {
  single: "haman",
  married_filing_jointly: "taim",
  married_filing_separately: "haman",
  head_of_household: "takima",
  qualifying_surviving_spouse: "haman",
};

/* What the engine asks of a separate return before it gives a standard deduction. */
const SEPARATE_ANSWERS: MadeReturn["added"] = {
  "filing_status.spouse_itemizes": ["filing_status", false],
  "filing_status.lived_apart_from_spouse_last_6_months": ["filing_status", false],
  "filing_status.legally_separated_apart_at_year_end": ["filing_status", false],
  "filing_status.spouse_no_income_no_return": ["filing_status", false],
};

/* The same person with this filing status, and with these wages from one employer. */
const wageEarner = (base: Scenario, status: Status, box1: number): Scenario => {
  const wage = wageFact(base);
  const made = makeScenario(base, {
    name: "",
    base: base.name,
    decisions: { [STATUS_DECISION]: status },
    ...(status === "married_filing_separately" ? { added: SEPARATE_ANSWERS } : {}),
  });
  return {
    ...made,
    name: `${status}, wages of ${box1}`,
    facts: made.facts.map((fact) =>
      fact.category === "wages"
        ? { ...fact, value: { ...(fact.value as object), box1: fact.key === wage.key ? box1 : 0 } }
        : fact,
    ),
  };
};

/* The incomes at the edges of the Tax Table and of each rate, for each filing status. */
async function edgesOfTheRates(scenarios: readonly Scenario[]): Promise<void> {
  for (const status of STATUSES) {
    const base = scenarios.find(({ name }) => name === WAGE_EARNERS[status]);
    if (base === undefined) throw new Error(`no scenario ${WAGE_EARNERS[status]}`);
    const ends = [1, 2, 3, 4, 5, 6].map((end) => endOf(status, end));
    const edges = [
      ...[0, 4, 5, 24, 25, 2_999, 3_000, 99_949, 99_950, 99_999, 100_000],
      ...ends.flatMap((end) => [end, end + 1]),
    ];
    const probe = line(
      await wholeReturn(wageEarner(base, status, 300_000)),
      "form-1040",
      "line.15",
    );
    for (const income of edges) {
      const made = wageEarner(base, status, 300_000 - probe + income);
      const result = await wholeReturn(made);
      const found = line(result, "form-1040", "line.15");
      if (found !== income) throw new Error(`${made.name}: taxable income ${found}, not ${income}`);
      checkReturn(`${status}, taxable income ${income}`, made, result, true);
    }
  }
}

const GOLD = "account.inland-empire-brokerage.trades.ieb-d-01";
const PAINTING = "account.private-sales.trades.pvt-f-01";
const FUND = "account.inland-empire-brokerage.dividends";
const WAGES = "employer.palouse-grain-logistics";

const investmentInterest = (elected: number): MadeReturn["added"] => ({
  "investment_interest.expense_paid": ["investment_income", 60_000],
  "investment_interest.elected_qualified_dividends_and_gain": ["investment_income", elected],
  "investment_interest.investment_expenses": ["investment_income", 0],
});

/*
 * arinvar: single, wages $140,000. Dividends $4,000. Net capital gain $27,800, with $17,850 at 28 percent
 * and $1,200 at 25 percent.
 */
const MADE_RETURNS: MadeReturn[] = [
  { name: "gain at 0 percent", base: "arinvar", facts: { [WAGES]: { box1: 20_000 } } },
  { name: "all gain, no other income", base: "arinvar", facts: { [WAGES]: { box1: 0 } } },
  {
    name: "the Tax Table and gain at 28 percent",
    base: "arinvar",
    facts: { [WAGES]: { box1: 90_000 } },
  },
  {
    name: "ordinary income across the 24 percent end",
    base: "arinvar",
    facts: { [WAGES]: { box1: 205_000 } },
  },
  {
    name: "every gain above the 24 percent end",
    base: "arinvar",
    facts: { [WAGES]: { box1: 230_000 } },
  },
  { name: "gain at 20, 25 and 28 percent", base: "arinvar", facts: { [WAGES]: { box1: 700_000 } } },
  {
    /*
     * Collectibles: 12,000 − 38,000 + 400 = −25,600. With $2,550 of other losses, $28,150 comes off the
     * $30,150 of gain at 25 percent. $2,000 is left on line 19.
     */
    name: "a collectibles loss",
    base: "arinvar",
    facts: {
      [WAGES]: { box1: 230_000 },
      [PAINTING]: { costBasis: 61_000 },
      [FUND]: { box1a: 40_000, box2a: 40_000, box2b: 30_150 },
    },
  },
  {
    /* An exclusion of $9,000 that is 75 percent of the gain: one third of it is at 28 percent, $3,000. */
    name: "small business stock of 2010",
    base: "arinvar",
    facts: {
      [WAGES]: { box1: 230_000 },
      [GOLD]: { dateAcquired: "01/15/2010", adjustmentCode: "Q", adjustmentAmount: -9_000 },
    },
  },
  {
    name: "small business stock of 2012",
    base: "arinvar",
    facts: {
      [WAGES]: { box1: 230_000 },
      [GOLD]: { dateAcquired: "01/15/2012", adjustmentCode: "Q", adjustmentAmount: -12_000 },
    },
  },
  {
    name: "an investment income election of gain",
    base: "arinvar",
    facts: { [WAGES]: { box1: 230_000 } },
    added: investmentInterest(20_000),
  },
  {
    /* All of the gain and $2,000 of the dividends. */
    name: "an investment income election of gain and dividends",
    base: "arinvar",
    facts: { [WAGES]: { box1: 230_000 } },
    added: investmentInterest(29_800),
  },
  {
    name: "a building, with 1231 losses of earlier years",
    base: "berelain",
    facts: { "employer.south-plains-college": { box1: 230_000 } },
  },
  {
    name: "a separate return across $300,000",
    base: "careane",
    facts: { "employer.rio-grande-pediatrics": { box1: 300_000 } },
  },
];

async function madeReturns(scenarios: readonly Scenario[]): Promise<void> {
  for (const made of MADE_RETURNS) {
    const base = scenarios.find(({ name }) => name === made.base);
    if (base === undefined) throw new Error(`no scenario ${made.base}`);
    const scenario = makeScenario(base, made);
    checkReturn(made.name, scenario, await wholeReturn(scenario), true);
    const passed = passing.get(made.name);
    if (passed !== undefined)
      console.log(
        `  made: ${made.name}: ${JSON.stringify(passed.snapshot)} on ${passed.input.taxableIncome}`,
      );
  }
}

/* === 4. The engine's worksheets, around every edge === */

interface GridGains {
  dividends: number;
  gain: number;
  rate28: number;
  unrecaptured1250: number;
}

const gainsWith = (gains: GridGains): Dafny =>
  gainsLaw.Gains.create_Gains(
    ...[gains.dividends, gains.gain, gains.rate28, gains.unrecaptured1250].map(big),
  );

const lawTax = (status: Status, income: number, gains: GridGains): number =>
  gainsRules.TaxWithGains(statusOf(status), big(income), gainsWith(gains)).toNumber();

/* The worksheet that the engine uses for these gains (1040/qdcgInputs.ts). */
function engineTax(status: Status, income: number, gains: GridGains): number {
  const common = {
    taxableIncome: income,
    qualifiedDividends: gains.dividends,
    form4952Line4g: 0,
    filingStatus: status,
  };
  if (gains.rate28 + gains.unrecaptured1250 === 0)
    return computeQdcg({ ...common, netLongTermGain: gains.gain, taxYear: TAX_YEAR }).tax;
  return computeScheduleDTax({
    ...common,
    form4952Line4e: 0,
    scheduleDLine15: gains.gain,
    scheduleDLine16: gains.gain,
    scheduleDLine18: gains.rate28,
    scheduleDLine19: gains.unrecaptured1250,
  }).tax;
}

const isLawful = (status: Status, income: number, gains: GridGains, tax: number): boolean =>
  gainsRules.IsLawfulTax(statusOf(status), big(income), gainsWith(gains), big(tax));

/* How a gain can be made up: dividends or gain, at each of the rates, and mixed. */
const MIXES: ((gain: number) => GridGains)[] = [
  (gain) => ({ dividends: gain, gain: 0, rate28: 0, unrecaptured1250: 0 }),
  (gain) => ({ dividends: 0, gain, rate28: 0, unrecaptured1250: gain }),
  (gain) => ({ dividends: 0, gain, rate28: gain, unrecaptured1250: 0 }),
  (gain) => ({
    dividends: Math.floor(gain / 7),
    gain: gain - Math.floor(gain / 7),
    rate28: Math.floor(gain / 5),
    unrecaptured1250: Math.floor(gain / 3),
  }),
  /* More gain at the two rates than there is net capital gain. */
  (gain) => ({ dividends: gain, gain, rate28: gain, unrecaptured1250: gain }),
];
const GAIN_AMOUNTS = [0, 1, 777, 40_000, 333_333, 2_000_000];

function edgeIncomes(status: Status): number[] {
  const year = big(TAX_YEAR);
  const zeroEnd = gainsRules.Clause__1__j__5__B__i__MaximumZeroRateAmount(statusOf(status), year);
  const end15 = gainsRules.Clause__1__j__5__B__ii__Maximum15PercentAmount(statusOf(status), year);
  const ends = [1, 2, 3, 4, 5, 6].map((end) => endOf(status, end));
  return [
    ...[0, 1, 5, 15, 25, 3_000, 99_950, 99_999, 100_000, 100_001, 5_000_000],
    ...[...ends, zeroEnd.toNumber(), end15.toNumber()].flatMap((end) => [end - 1, end, end + 1]),
  ];
}

/*
 * At each point the total income is an edge, or the income that is no gain is one. The engine rounds each
 * worksheet line, so it must have the second lawful amount, which is at most $2 from the first. Where they are
 * $2 apart, the dollar between them must not pass.
 */
function gridOfWorksheets(): void {
  for (const status of STATUSES)
    for (const edge of edgeIncomes(status))
      for (const amount of GAIN_AMOUNTS)
        for (const mix of MIXES) {
          const gains = mix(amount);
          for (const income of [edge, edge + gains.dividends + gains.gain])
            checkPoint(status, income, gains);
        }
}

function checkPoint(status: Status, income: number, gains: GridGains): void {
  const law = lawTax(status, income, gains);
  const engine = engineTax(status, income, gains);
  counts.grid += 1;
  if (law === engine) return;
  const where = `worksheet, ${status}, income ${income}, ${JSON.stringify(gains)}`;
  fail(isLawful(status, income, gains, engine), `${where}: law ${law}, engine ${engine}`);
  gridByLine += 1;
  if (Math.abs(law - engine) !== 2) return;
  const between = isLawful(status, income, gains, (law + engine) / 2);
  tracker.recordNeg(!between, `${where}: the dollar between ${law} and ${engine} passes`);
}

/* === Negative tests === */

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation of ${clause}`,
  );
}

const CLAUSES: Record<keyof Snapshot, string> = {
  line3a: "1(h)(11)(B)/1040 line 3a",
  line18: "1(h)(4)/Schedule D line 18",
  line19: "1(h)(6)/Schedule D line 19",
  tax: LINE_16,
};
const FACTS = "001h facts";

/* Each line of a passing return changed, and each fact that the return depends on. */
function changeOnPassingReturns(): void {
  const { input, snapshot } = passed("arinvar");
  for (const name of Object.keys(CLAUSES) as (keyof Snapshot)[])
    for (const change of [1_000, 1])
      expectClause(
        `${name} + ${change}`,
        checkGains(input, { ...snapshot, [name]: snapshot[name] + change }),
        CLAUSES[name],
      );
  const changes: [name: string, change: Partial<Input>, line: keyof Snapshot][] = [
    ["filing status", { status: "head_of_household" }, "tax"],
    ["taxable income", { taxableIncome: input.taxableIncome + 1_000 }, "tax"],
    ["dividends", { qualifiedDividends: input.qualifiedDividends + 100 }, "line3a"],
    ["net capital gain", { netCapitalGain: input.netCapitalGain + 1_000 }, "tax"],
    ["election", { elected: 5_000, gainFromInvestmentProperty: 27_800 }, "tax"],
    ["collectibles", { collectibles: input.collectibles + 100 }, "line18"],
    ["stock", { stock: [{ excluded: 9_000, percentage: 75 }] }, "line18"],
    ["short-term loss", { netShortTermLoss: input.netShortTermLoss + 100 }, "line18"],
    ["carryover", { longTermLossCarryover: input.longTermLossCarryover + 100 }, "line18"],
    ["other property", { otherProperty: input.otherProperty + 100 }, "line19"],
  ];
  for (const [name, change, lineName] of changes)
    expectClause(name, checkGains({ ...input, ...change }, snapshot), CLAUSES[lineName]);

  const shop = passed("berelain");
  const [building, ...others] = shop.input.buildings;
  const onShop: [name: string, change: Partial<Input>][] = [
    ["depreciation", { buildings: [{ ...building, depreciation: 1_000 }, ...others] }],
    ["gain of a building", { buildings: [{ ...building, gain: 1_000 }, ...others] }],
    ["ordinary income", { buildings: [{ ...building, ordinaryIncome: 1_000 }, ...others] }],
    ["installments", { otherBusinessProperty: 1_000 }],
    ["section 1231 gain", { netSection1231Gain: 1_000 }],
    ["recaptured losses", { recaptured: 0 }],
  ];
  for (const [name, change] of onShop)
    expectClause(name, checkGains({ ...shop.input, ...change }, shop.snapshot), CLAUSES.line19);
}

function passed(name: string): Passing {
  const found = passing.get(name);
  if (found === undefined) throw new Error(`${name} did not pass`);
  return found;
}

/* Facts that cannot be. The check must report them, and not pass. */
function factsThatCannotBe(): void {
  const { input, snapshot } = passed("arinvar");
  const wrong: Partial<Input>[] = [
    { taxYear: 2024 },
    { taxableIncome: -1 },
    { qualifiedDividends: -1 },
    { netCapitalGain: -1 },
    { gainFromInvestmentProperty: -1 },
    { elected: -1 },
    { elected: 4_001 },
    { stock: [{ excluded: 1_000, percentage: 55 }] },
    { stock: [{ excluded: -1, percentage: 50 }] },
    { netShortTermLoss: -1 },
    { longTermLossCarryover: -1 },
    { buildings: [{ depreciation: -1, gain: 0, ordinaryIncome: 0 }] },
    { otherBusinessProperty: -1 },
    { recaptured: -1 },
    { otherProperty: -1 },
  ];
  for (const change of wrong)
    expectClause(JSON.stringify(change), checkGains({ ...input, ...change }, snapshot), FACTS);
  expectClause("a return for 2024", checkRates("single", 50_000, 0, 2024), "001j facts");
  expectClause("income below 0", checkRates("single", -1, 0), "001j facts");
}

/* Amounts by hand, also those that the old modules had wrong. */
function amountsByHand(): void {
  const isTax = (name: string, found: number, right: number): void =>
    tracker.recordNeg(found === right, `${name}: ${found}, not ${right}`);
  const none: GridGains = { dividends: 0, gain: 0, rate28: 0, unrecaptured1250: 0 };
  /* The row "85,200 85,250 13,664" of the Tax Table. The rates alone give $13,658. */
  isTax("$85,200, single", lawTax("single", 85_200, none), 13_664);
  expectClause("the rates and not the table", checkRates("single", 85_200, 13_658), "3(a)");
  /* 22% of $100,000 less $5,086, where the table has ended. */
  isTax("$100,000, single", lawTax("single", 100_000, none), 16_914);
  expectClause("the last row at $100,000", checkRates("single", 100_000, 16_909), "1(j)(2)");
  /*
   * Single, $700,000 of wages after deductions and $100,000 of gain on a building, all of it depreciation:
   * 37% of $700,000 less $42,979.75 is $216,020.25, and 25% of $100,000 is $25,000.
   */
  const building = { ...none, gain: 100_000, unrecaptured1250: 100_000 };
  isTax("gain at 25 percent", lawTax("single", 800_000, building), 241_020);
  /* The same gain on gold: 28% is $28,000. */
  isTax(
    "gain at 28 percent",
    lawTax("single", 800_000, { ...building, unrecaptured1250: 0, rate28: 100_000 }),
    244_020,
  );
  /*
   * In the 12 percent bracket gold is taxed at 12 percent, not at 28. $40,000, half of it gold: the Tax
   * Table on $40,000 gives $4,565.
   */
  isTax(
    "gold in the 12 percent bracket",
    lawTax("single", 40_000, { ...none, gain: 20_000, rate28: 20_000 }),
    4_565,
  );
  /*
   * A separate return, $290,000 of wages after deductions and $20,000 of gain: $10,000 at 15 percent and
   * $10,000 at 20. 35% of $290,000 less $30,452.75 is $71,047.25. With $300,025 as the end it is $1.25 less.
   */
  const gain = { ...none, gain: 20_000 };
  isTax(
    "a separate return at $300,000",
    lawTax("married_filing_separately", 310_000, gain),
    74_547,
  );
  /* 1H-ROUND-ONCE: 24% of $150,002 less $7,153 is $28,847.48, and 15% of $3,003 is $450.45: $29,297.93. */
  const cents = { ...none, gain: 3_003 };
  isTax("rounded once", lawTax("single", 153_005, cents), 29_298);
  for (const [tax, right] of [
    [29_296, false],
    [29_297, true],
    [29_298, true],
    [29_299, false],
  ] as const)
    tracker.recordNeg(
      isLawful("single", 153_005, cents, tax) === right,
      `$${tax} is ${right ? "" : "not "}a lawful tax`,
    );
  /* Under $100,000 of ordinary income too, when gain is taxed at 15 and at 20 percent. */
  const twoRates = { ...none, gain: 560_000 };
  isTax("rounded once, two rates", lawTax("single", 600_003, twoRates), 90_643);
  tracker.recordNeg(isLawful("single", 600_003, twoRates, 90_644), "$90,644 is a lawful tax");
}

function list(title: string, items: string[]): void {
  console.log(`${title} (${items.length}):`);
  for (const each of items) console.log(`  - ${each}`);
}

async function main(): Promise<void> {
  taxTableRows();
  taxComputationWorksheet();
  tablesOf2018();
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else
      await wholeReturn(scenario)
        .then((result) => checkReturn(scenario.name, scenario, result, false))
        .catch((error: unknown) => tracker.recordFail(`${scenario.name}: ${String(error)}`));
  }
  const ofScenarios = leftOut.length;
  await edgesOfTheRates(scenarios);
  await madeReturns(scenarios);
  gridOfWorksheets();
  changeOnPassingReturns();
  factsThatCannotBe();
  amountsByHand();

  console.log(`Rows of printed tables that the module gives, at both ends: ${counts.rows}`);
  console.log(`2025 scenarios: ${counts.scenarios}`);
  console.log(`Returns with Form 1040 line 16 checked: ${counts.line16}`);
  console.log(`Returns with Form 8615 line 17 checked in its place: ${counts.line17}`);
  console.log(`Returns with Schedule J line 4 checked in its place: ${counts.line4}`);
  console.log(`Returns with a Form 2555, lines 3a, 18 and 19 checked: ${counts.withForm2555}`);
  console.log(`Made returns through the engine that agree: ${counts.made}`);
  console.log(
    `Made amounts in the engine's worksheets: ${counts.grid}, all lawful. On ${gridByLine} the engine has the amount rounded line by line`,
  );
  list("Taxes of other sections taken off line 16, not checked here", takenOff);
  list("Another line checked in the place of line 16", replaced);
  list("The two lawful amounts differ (1H-ROUND-ONCE)", byLine);
  console.log("Returns that reach each rule (scenarios, made returns):");
  for (const [rule, count] of reached)
    console.log(
      `  ${String(count.scenarios).padStart(4)} ${String(count.made).padStart(4)}  ${rule}`,
    );
  console.log(`Left out (${ofScenarios} scenarios, ${leftOut.length - ofScenarios} made returns):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  tracker.finish("IRC-001");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
