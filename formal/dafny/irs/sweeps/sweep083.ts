/*
 * §§ 83, 421 to 424 and 56(b)(3), shares received for work: runs the module IRC_083_422_EquityComp on
 * the 2025 scenarios.
 *
 *   npx tsx formal/dafny/irs/sweeps/sweep083.ts
 *
 * What tests the engine:
 *   - Form 6251 line 2i, on each scenario that lists Form 6251 or has an incentive option exercise.
 *     The engine reads line 2i from the option facts only (isoSpread.ts), so a scenario with neither
 *     is not run. The run prints how many.
 *   - The same line on made cases: the facts of one scenario with another Form 3921 or other answers.
 *
 * What tests the module, and not the engine:
 *   - The published examples (`EXAMPLES`, `MINIMUM_TAX`).
 *   - The sales on Form 8949. There the wages and the column (g) correction are typed in from the
 *     example's own answer. The engine only adds the row and puts it in the right Part. It figures
 *     neither the wages nor the basis.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts: grantDate (Form 3921 box 1), transferDate (box 2), amountPaid (box 3 times box 5,
 *     and what was paid for the option), valueAtTransfer (box 4 times box 5), vesting and disposition
 *     (the `amt.iso_*` answers).
 *   - No field comes from an engine line.
 *   - Constants, because no scenario fact states them. A Form 3921 is for "an incentive stock option
 *     described in section 422(b)", so the terms of the option are met and the job had not ended. The
 *     value at grant is the option price, the most that § 422(b)(4) lets it be. The form does not say
 *     when the shares became exercisable: the sweep puts at most $100,000 in each year from the grant
 *     to the exercise, and fails when they do not fit. No election, no deferral, no dividends, paid in
 *     money.
 *   - A spread that is only stated, with no Form 3921, becomes a lot with a price of 0. That check
 *     shows only that the engine prints the stated amount.
 *
 * Nothing checks these (the run prints them):
 *   - The part of Form W-2 box 1 that comes from shares. The wages are one number.
 *   - Schedule 1 line 8k of scenario tcb-ca-007, and Form 6251 line 2k of scenario ulin.
 *
 * Differences are of two kinds, both printed on each run with their amounts (`KNOWN_DIFFERENCES`):
 *   - "engine": the engine reports a gap, or never asks for an amount that its own line needs.
 *   - "intake": the engine is right for the facts it takes, and nobody asks the question that would
 *     show that the facts are wrong.
 * An amount that changes, or a difference that goes away, fails.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import factsMod from "../../../../engine/src/facts/index.js";
import runScenarioMod from "../../../../engine/tests/golden/runScenario.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";

const {
  AMT_ADJUSTMENT_KEYS,
  AMT_KEYS,
  isIsoExerciseFactKey,
  makeIsoExerciseFactKey,
  makeIsoExerciseTermsKey,
  OTHER_INCOME_KEYS,
} = factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateScenarioForms } =
  runScenarioMod as typeof import("../../../../engine/tests/golden/runScenario.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
type EvaluatedForm = Evaluated["forms"] extends Map<string, infer Form> ? Form : never;

const TAX_YEAR = 2025;
const LINE_2I = "form-6251.0.line.2i_incentive_stock_options";
const LINE_2K = "form-6251.0.line.2k_disposition_of_property";
const LINE_8K = "schedule-1.0.line.8k";
const AMT_LINE = "form-6251.0.line.11_amt";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(`${bundle}\n;({ _dafny, BigNumber, IRC__083__422__EquityComp })`, {
  require: createRequire(resolve(here, "../../../package.json")),
  console,
  process,
  Buffer,
});
const shares = dafny.IRC__083__422__EquityComp;
const checks = shares.__default;

const big = (value: number): unknown => new dafny.BigNumber(Math.trunc(value));
const cents = (dollars: number): unknown => big(Math.round(dollars * 100));
const seq = (items: unknown[]): unknown => dafny._dafny.Seq.of(...items);

/* === Facts of a lot, in dollars and plain dates === */

/* "2025-06-12" */
type Date8 = string;

/* The shares that first became exercisable in one year, at their value at grant. */
interface YearStep {
  year: number;
  value: number;
  earlier?: number;
  boughtBefore?: number;
}

interface OptionTerms {
  planApproved?: boolean;
  planDate?: Date8;
  expires?: Date8;
  optionPrice?: number;
  /* Exercisable at once: one step, in the year of the grant. */
  valueAtGrant?: number;
  /* Or the steps, one for each year in which shares first became exercisable. */
  steps?: YearStep[];
  valuedInGoodFaith?: boolean;
  movesOnlyAtDeath?: boolean;
  ownsOverTenPercent?: boolean;
  termsSayNotIncentive?: boolean;
}

type Award =
  | { kind: "stock" | "unit" | "nonstatutory" }
  | ({ kind: "incentive" } & OptionTerms)
  | { kind: "plan"; valueAtGrant: number; priceAtGrant: number };

type Disposition =
  | {
      kind: "sold";
      on: Date8;
      price: number;
      costs?: number;
      lossCounts?: boolean;
      excuse?: "CertificateOfDivestiture" | "InsolvencyProceeding";
    }
  | { kind: "given"; on: Date8; value: number; received: number }
  | { kind: "died"; on: Date8; value: number }
  | { kind: "forfeited"; on: Date8; received: number };

interface Lot {
  award: Award;
  granted: Date8;
  transferred: Date8;
  paid: number;
  value: number;
  /* Left out: paid in money. */
  oldShares?: { basis: number; heldFrom: Date8 };
  /* Left out: vested at the transfer. */
  vests?: { on: Date8; value: number } | "not yet";
  electedAfterDays?: number;
  amtElectedAfterDays?: number;
  deferredUntil?: Date8;
  /* Left out: in the job on the day of the exercise. */
  left?: { on: Date8; lastDayOfMonth?: boolean; disabled?: boolean };
  dividends?: number;
  /* Left out: still held. */
  gone?: Disposition;
}

function day(text: Date8): unknown {
  const [year, month, date] = text.split("-").map(Number);
  return shares.Day.create_Day(big(year), big(month), big(date));
}

const stepsOf = ({ steps, valueAtGrant = 0 }: OptionTerms, granted: Date8): YearStep[] =>
  steps ?? [{ year: Number(granted.slice(0, 4)), value: valueAtGrant }];

const valueOfSteps = (steps: YearStep[]): number =>
  steps.reduce((total, { value }) => total + value, 0);

const stepOf = ({ year, value, earlier = 0, boughtBefore = 0 }: YearStep): unknown =>
  shares.YearStep.create_YearStep(big(year), cents(value), cents(earlier), cents(boughtBefore));

function awardOf(award: Award, granted: Date8): unknown {
  if (award.kind === "stock") return shares.Award.create_RestrictedStock();
  if (award.kind === "unit") return shares.Award.create_RestrictedStockUnit();
  if (award.kind === "nonstatutory") return shares.Award.create_NonstatutoryOption();
  if (award.kind === "plan")
    return shares.Award.create_PurchasePlanOption(
      cents(award.valueAtGrant),
      cents(award.priceAtGrant),
    );
  const steps = stepsOf(award, granted);
  return shares.Award.create_IncentiveStockOption(
    shares.OptionTerms.create_OptionTerms(
      award.planApproved ?? true,
      day(award.planDate ?? "2015-01-02"),
      day(award.expires ?? "2025-12-31"),
      cents(award.optionPrice ?? valueOfSteps(steps)),
      award.valuedInGoodFaith ?? false,
      award.movesOnlyAtDeath ?? true,
      award.ownsOverTenPercent ?? false,
      award.termsSayNotIncentive ?? false,
      seq(steps.map(stepOf)),
    ),
  );
}

function dispositionOf(gone: Disposition | undefined): unknown {
  const kinds = shares.Disposition;
  if (gone === undefined) return kinds.create_StillHeld();
  if (gone.kind === "given")
    return kinds.create_GivenAway(day(gone.on), cents(gone.value), cents(gone.received));
  if (gone.kind === "died") return kinds.create_DiedOwning(day(gone.on), cents(gone.value));
  if (gone.kind === "forfeited") return kinds.create_Forfeited(day(gone.on), cents(gone.received));
  const excuse = shares.Excuse[`create_${gone.excuse ?? "NoExcuse"}`]();
  const costs = cents(gone.costs ?? 0);
  return kinds.create_Sold(day(gone.on), cents(gone.price), costs, gone.lossCounts ?? true, excuse);
}

function vestingOf(vests: Lot["vests"]): unknown {
  if (vests === undefined) return shares.Vesting.create_AtTransfer();
  if (vests === "not yet") return shares.Vesting.create_NotYet();
  return shares.Vesting.create_Later(day(vests.on), cents(vests.value));
}

const electionOf = (days: number | undefined): unknown =>
  days === undefined
    ? shares.Election.create_NoElection()
    : shares.Election.create_FiledAfter(big(days));

function jobOf(left: Lot["left"]): unknown {
  if (left === undefined) return shares.Job.create_InTheJob();
  return shares.Job.create_Left(day(left.on), left.lastDayOfMonth ?? false, left.disabled ?? false);
}

function factsOf(lot: Lot): unknown {
  return shares.Facts.create_Facts(
    awardOf(lot.award, lot.granted),
    day(lot.granted),
    day(lot.transferred),
    cents(lot.paid),
    lot.oldShares === undefined
      ? shares.Payment.create_Money()
      : shares.Payment.create_OldShares(cents(lot.oldShares.basis), day(lot.oldShares.heldFrom)),
    cents(lot.value),
    vestingOf(lot.vests),
    electionOf(lot.electedAfterDays),
    electionOf(lot.amtElectedAfterDays),
    lot.deferredUntil === undefined
      ? shares.Deferral.create_NoDeferral()
      : shares.Deferral.create_DeferredUntil(day(lot.deferredUntil)),
    jobOf(lot.left),
    cents(lot.dividends ?? 0),
    dispositionOf(lot.gone),
  );
}

/* === What a return shows for one part of a lot, in whole dollars === */

interface Part {
  wages?: number;
  dividends?: number;
  sale?: { basis: number; gain: number; longTerm: boolean };
  forfeitureOrdinary?: number;
  forfeitureCapital?: number;
}

function snapshotOf(part: Part): unknown {
  const { sale } = part;
  return shares.PartSnapshot.create_PartSnapshot(
    big(part.wages ?? 0),
    big(part.dividends ?? 0),
    sale === undefined
      ? shares.SaleRow.create_NoSale()
      : shares.SaleRow.create_SaleRow(big(sale.basis), big(sale.gain), sale.longTerm),
    big(part.forfeitureOrdinary ?? 0),
    big(part.forfeitureCapital ?? 0),
  );
}

interface Violation {
  clause: string;
  law: number;
  found: number;
}

const violationsOf = (found: { length: number; [index: number]: any }): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => ({
    clause: found[index].dtor_clause.toVerbatimString(false),
    law: found[index].dtor_expected.toNumber(),
    found: found[index].dtor_actual.toNumber(),
  }));

const textOf = (found: Violation[]): string =>
  found.map((each) => `${each.clause}: law ${each.law}, return ${each.found}`).join("; ");

/* A lot that the module does not take is an error of this script. */
function validFacts(name: string, lot: Lot): unknown {
  const facts = factsOf(lot);
  if (checks.ValidFacts(facts) !== true) throw new Error(`${name}: the facts are not valid`);
  return facts;
}

const lotsOf = (name: string, lots: Lot[]): unknown =>
  seq(lots.map((lot) => validFacts(name, lot)));

const checkParts = (name: string, lot: Lot, parts: Part[]): Violation[] =>
  violationsOf(checks.Check__IRC__083__Shares(validFacts(name, lot), seq(parts.map(snapshotOf))));

const checkLine2i = (name: string, lots: Lot[], line2i: number): Violation[] =>
  violationsOf(checks.Check__IRC__056__Line2i(lotsOf(name, lots), big(line2i)));

interface OtherSales {
  separate?: boolean;
  gain?: number;
  amtGain?: number;
}

const checkLine2k = (
  name: string,
  lots: Lot[],
  line2k: number,
  { separate = false, gain = 0, amtGain = 0 }: OtherSales = {},
): Violation[] =>
  violationsOf(
    checks.Check__IRC__056__Line2k(
      lotsOf(name, lots),
      separate,
      cents(gain),
      cents(amtGain),
      big(line2k),
    ),
  );

/* === Which rules a lot reaches === */

const RULES: ReadonlyArray<[rule: string, reached: (lot: Lot) => boolean]> = [
  ["incentive option", ({ award }) => award.kind === "incentive"],
  ["§ 422(d): over $100,000", (lot) => partsOf(lot) > 1 || isWhollyOver(lot)],
  [
    "§ 422(d): exercisable over several years",
    ({ award }) => award.kind === "incentive" && (award.steps?.length ?? 0) > 1,
  ],
  ["26 CFR 1.422-5: paid for with old shares", ({ oldShares }) => oldShares !== undefined],
  ["§ 422(b): another term not met", (lot) => failsTerms(lot)],
  ["§ 422(a)(2), § 423(a)(2): the job had ended", ({ left }) => left !== undefined],
  ["not vested at the transfer", ({ vests }) => vests !== undefined],
  ["§ 83(b): election", ({ electedAfterDays }) => electedAfterDays !== undefined],
  ["the election for the minimum tax", (lot) => lot.amtElectedAfterDays !== undefined],
  ["§ 83(i): deferral", ({ deferredUntil }) => deferredUntil !== undefined],
  ["§ 421(b): left too soon", (lot) => isDisqualified(lot)],
  ["§ 422(c)(2): the limit binds", (lot) => limitBinds(lot)],
  ["§ 421(d), § 422(c)(3): an excused sale", ({ gone }) => gone?.kind === "sold" && !!gone.excuse],
  ["§ 423(c): purchase plan, held long enough or died", (lot) => isPlanIncome(lot)],
  ["restricted stock", ({ award }) => award.kind === "stock"],
  ["restricted stock unit", ({ award }) => award.kind === "unit"],
  ["nonstatutory option", ({ award }) => award.kind === "nonstatutory"],
  ["shares go back to the corporation", ({ gone }) => gone?.kind === "forfeited"],
  [
    "26 CFR 1.83-1(c): given away before vesting",
    (lot) => lot.gone?.kind === "given" && !!lot.vests,
  ],
];

const partsOf = (lot: Lot): number =>
  checks.Clause__422__d__1__Parts(validFacts("rules", lot)).length;

function isWhollyOver({ award, granted }: Lot): boolean {
  if (award.kind !== "incentive") return false;
  return stepsOf(award, granted).every(
    ({ earlier = 0, boughtBefore = 0 }) => earlier + boughtBefore >= 100_000,
  );
}

function failsTerms(lot: Lot): boolean {
  if (lot.award.kind !== "incentive") return false;
  const facts = validFacts("rules", lot) as { dtor_award: { dtor_terms: unknown } };
  return !checks.Clause__422__b__IsIncentiveOption(facts, facts.dtor_award.dtor_terms);
}

const isDisqualified = (lot: Lot): boolean =>
  checks.Clause__421__b__Disqualified(validFacts("rules", lot));

function limitBinds(lot: Lot): boolean {
  if (lot.award.kind !== "incentive" || lot.gone?.kind !== "sold") return false;
  const worth = typeof lot.vests === "object" ? lot.vests.value : lot.value;
  return isDisqualified(lot) && (lot.gone.lossCounts ?? true) && lot.gone.price < worth;
}

const isPlanIncome = (lot: Lot): boolean =>
  lot.award.kind === "plan" && lot.gone !== undefined && !isDisqualified(lot);

type Source = "scenarios" | "made cases" | "examples";
const SOURCES: Source[] = ["scenarios", "made cases", "examples"];
const reached = new Map<string, Record<Source, number>>(
  RULES.map(([rule]) => [rule, { scenarios: 0, "made cases": 0, examples: 0 }]),
);

function countRules(lots: Lot[], source: Source): void {
  for (const [rule, isReached] of RULES) {
    const count = reached.get(rule);
    if (count !== undefined && lots.some(isReached)) count[source] += 1;
  }
}

/* === Readers of a scenario and of its figured return === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { scenarios: 0, notRun: 0, fromForms: 0, stated: 0, noExercise: 0 };
const passing = new Map<string, { lots: Lot[]; line2i: number }>();

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

const files = (result: Evaluated, formId: string): boolean => {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
};

const fieldsOf = (form: EvaluatedForm | undefined): Record<string, unknown> =>
  Object.fromEntries(
    (form?.fields ?? []).flatMap((each) =>
      each.result?.ok ? [[each.fieldId, each.result.value]] : [],
    ),
  );

function line(result: Evaluated, fieldId: string): number | undefined {
  assertCatalogFieldId(fieldId);
  const formId = fieldId.slice(0, fieldId.indexOf("."));
  const value = fieldsOf(result.forms.get(formId))[fieldId];
  return typeof value === "number" ? value : undefined;
}

/* The reason the engine gives for a line it does not figure; undefined when it gives none. */
function engineGap(result: Evaluated, fieldId: string): string | undefined {
  const formId = fieldId.slice(0, fieldId.indexOf("."));
  const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
  const gap = field?.result as { ok: boolean; reason?: string; unsupported?: boolean } | undefined;
  return gap !== undefined && !gap.ok && gap.unsupported === true
    ? (gap.reason ?? "no reason")
    : undefined;
}

/* === The lots of a scenario === */

interface Form3921 {
  box1: string;
  box2: string;
  box3: number;
  box4: number;
  box5: number;
}

interface ExerciseTerms {
  vesting: "at_exercise" | "in_year" | "after_year";
  fmvPerShareWhenVested?: number;
  optionCost?: number;
}

/* "06/12/2025" to "2025-06-12" */
function isoDate(printed: string): Date8 {
  const [month, date, year] = printed.split("/");
  return `${year}-${month}-${date}`;
}

const tenYearsLater = (from: Date8): Date8 => `${Number(from.slice(0, 4)) + 10}${from.slice(4)}`;

function vestingFrom(terms: ExerciseTerms | undefined, { box5 }: Form3921): Lot["vests"] {
  if (terms?.vesting === "after_year") return "not yet";
  if (terms?.vesting !== "in_year") return undefined;
  /* The answer gives the value and the year, not the day. */
  return { on: "2025-12-31", value: (terms.fmvPerShareWhenVested ?? 0) * box5 };
}

/* At most $100,000 in each year from the grant to the exercise, as the form implies. */
function stepsWithinLimit(value: number, from: Date8, to: Date8): YearStep[] {
  const first = Number(from.slice(0, 4));
  const years = Math.ceil(value / 100_000);
  if (first + years - 1 > Number(to.slice(0, 4)))
    throw new Error("Form 3921: more than $100,000 a year since the grant");
  return Array.from({ length: years }, (_unused, index) => ({
    year: first + index,
    value: Math.min(100_000, value - 100_000 * index),
  }));
}

function lotOfForm(form: Form3921, terms: ExerciseTerms | undefined): Lot {
  const price = form.box3 * form.box5;
  const granted = isoDate(form.box1);
  return {
    award: {
      kind: "incentive",
      planDate: granted,
      expires: tenYearsLater(granted),
      optionPrice: price,
      steps: stepsWithinLimit(price, granted, isoDate(form.box2)),
    },
    granted,
    transferred: isoDate(form.box2),
    paid: price + (terms?.optionCost ?? 0),
    value: form.box4 * form.box5,
    vests: vestingFrom(terms, form),
  };
}

/* The stated spread as a lot: the check shows only that the engine prints it. */
const lotOfSpread = (spread: number): Lot => ({
  award: { kind: "incentive", valueAtGrant: 1, valuedInGoodFaith: true, optionPrice: 0 },
  granted: "2024-01-02",
  transferred: "2025-06-30",
  paid: 0,
  value: spread,
});

type LotsFound =
  { from: "forms" | "statement" | "nothing"; lots: Lot[] } | { from: "unanswered"; reason: string };

function lotsIn(scenario: Scenario): LotsFound {
  const forms = scenario.facts.filter(({ key }) => isIsoExerciseFactKey(key));
  const spread = factValue(scenario, AMT_KEYS.isoExerciseSpread);
  if (forms.length === 0)
    return typeof spread === "number" && spread > 0
      ? { from: "statement", lots: [lotOfSpread(spread)] }
      : { from: "nothing", lots: [] };
  if (factValue(scenario, AMT_KEYS.isoSharesHeldAtYearEnd) !== true)
    return { from: "unanswered", reason: "the facts do not say that all shares are still held" };
  const allVested = factValue(scenario, AMT_KEYS.isoVestedNothingPaid) === true;
  const lots = forms.map(({ key, value }) => {
    const terms = factValue(scenario, makeIsoExerciseTermsKey(key)) as ExerciseTerms | undefined;
    return lotOfForm(value as Form3921, allVested ? undefined : terms);
  });
  return { from: "forms", lots };
}

/* === Known differences between the engine and the law === */

interface KnownDifference {
  kind: "engine" | "intake";
  why: string;
  clause: string;
  law: number;
  engine: number | "gap";
}

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "case sold in the year of exercise": {
    kind: "engine",
    why: "§ 56(b)(3): all shares were sold early in the year of the exercise, so both taxes have the same wages and line 2i is 0. The engine reports a gap (ISO_SOLD_IN_YEAR_UNSUPPORTED; 6251/QUESTIONS.md, Should we do this now, item 5)",
    clause: "6251 line 2i",
    law: 0,
    engine: "gap",
  },
  "case shares of an earlier year sold": {
    kind: "engine",
    why: "The example of the line 2k instructions: shares from a 2024 exercise are sold in 2025. The basis for the minimum tax is higher, and line 2k is negative. The engine never asks for it: the line is blank, and no missing input names it",
    clause: "6251 line 2k",
    law: -118_000,
    engine: 0,
  },
  "case over the limit, one form for all shares": {
    kind: "intake",
    why: "§ 422(d): $250,000 of value at grant, all exercisable in the first year. $120,000 of the $300,000 spread is on line 2i, and $180,000 is wages. Form 3921 is only for the incentive part, and with such a form the engine is right (the case before this one). Nobody asks when the shares became exercisable",
    clause: "6251 line 2i",
    law: 120_000,
    engine: 300_000,
  },
  "case job ended six months before": {
    kind: "intake",
    why: "§ 422(a)(2): the option was exercised more than 3 months after the job ended, so the $90,000 is wages of 2025 for both taxes. The engine takes the form as an exercise under § 421. Nobody asks when the job ended",
    clause: "6251 line 2i",
    law: 0,
    engine: 90_000,
  },
  "case unit wages taxed twice": {
    kind: "intake",
    why: "Shares from a unit, worth $20,000 when delivered, are in Form W-2 box 1 and are sold for $21,000. Form 1099-B prints a basis of $0. The right basis is $20,000. The engine takes the printed basis, and nobody asks about it",
    clause: "8949 gain",
    law: 1_000,
    engine: 21_000,
  },
  "case option wages taxed twice": {
    kind: "intake",
    why: "Pub. 525, Example 8: $200 of wages are in Form W-2. Form 1099-B prints only the price paid, $1,000, as basis",
    clause: "8949 gain",
    law: 300,
    engine: 500,
  },
  "case purchase plan wages taxed twice": {
    kind: "intake",
    why: "Pub. 525, Example 10: $200 of wages are in Form W-2. Form 1099-B prints only the price paid, $2,000, as basis",
    clause: "8949 gain",
    law: 800,
    engine: 1_000,
  },
};
const met = new Set<string>();

const UNCHECKED: string[] = [];

/* Amounts that a scenario states, with no fact on the shares they come from. */
function listUnchecked(scenario: Scenario): void {
  const stated: Array<[key: string, where: string]> = [
    [OTHER_INCOME_KEYS.stockOptions, "Schedule 1 line 8k"],
    [AMT_ADJUSTMENT_KEYS.dispositionOfProperty, "Form 6251 line 2k"],
  ];
  for (const [key, where] of stated) {
    const amount = factValue(scenario, key);
    if (typeof amount === "number") UNCHECKED.push(`${scenario.name}, ${where}: ${amount}, stated`);
  }
}

function settleKnown(name: string, known: KnownDifference, found: Violation[], gap?: string): void {
  met.add(name);
  const shown = known.engine === "gap" ? `a gap ("${gap?.slice(0, 90)}...")` : known.engine;
  const kind = known.kind === "engine" ? "KNOWN DIFFERENCE" : "INTAKE GAP";
  console.log(`${kind} ${name}: ${known.clause}: law ${known.law}, engine ${shown}. ${known.why}.`);
  const differs = found.find(({ clause }) => clause === known.clause);
  const same =
    known.engine === "gap"
      ? gap !== undefined && found.length === 0
      : differs !== undefined &&
        differs.law === known.law &&
        differs.found === known.engine &&
        /* A wrong basis and the gain it makes are one difference. */
        found.every(({ clause }) => clause === known.clause || clause === "8949 basis");
  if (!same) tracker.recordFail(`${name}: the known difference changed: ${textOf(found) || gap}`);
}

function record(name: string, found: Violation[], counted: boolean): void {
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, found);
  else if (found.length > 0) tracker.recordFail(`${name}: ${textOf(found)}`);
  else if (counted) tracker.recordPass();
}

/* === The sweep of line 2i === */

const FORMS = ["form-6251"];

async function evaluate(scenario: Scenario, also: string[] = []): Promise<Evaluated> {
  const formIds = new Set([...scenario.forms.map(({ formId }) => formId), ...FORMS, ...also]);
  return evaluateScenarioForms(scenario, [...formIds]);
}

/* Line 2i is blank when nothing is to be entered. A blank with a lot of the year must mean 0. */
const line2iOf = (result: Evaluated): number => line(result, LINE_2I) ?? 0;

async function sweepScenario(scenario: Scenario): Promise<void> {
  const found = lotsIn(scenario);
  const listed = scenario.forms.some(({ formId }) => formId === "form-6251");
  if (found.from === "nothing" && !listed) {
    counts.notRun += 1;
    return;
  }
  const result = await evaluate(scenario);
  if (found.from === "unanswered") {
    leftOut.push(`${scenario.name}: ${found.reason}`);
    return;
  }
  if (!files(result, "form-6251")) {
    tracker.recordFail(`${scenario.name}: no Form 6251`);
    return;
  }
  const gap = engineGap(result, LINE_2I);
  if (gap !== undefined) {
    leftOut.push(`${scenario.name}: engine gap on line 2i: ${gap.slice(0, 120)}`);
    return;
  }
  const violations = checkLine2i(scenario.name, found.lots, line2iOf(result));
  record(scenario.name, violations, true);
  if (found.from === "forms") {
    counts.fromForms += 1;
    countRules(found.lots, "scenarios");
  } else counts[found.from === "statement" ? "stated" : "noExercise"] += 1;
  if (violations.length === 0 && found.from === "forms")
    passing.set(scenario.name, { lots: found.lots, line2i: line2iOf(result) });
}

/* === Made cases for line 2i, through the engine === */

const BASE = "pevin";
const EXERCISE = "2025-06-12";
const FORM_KEY = makeIsoExerciseFactKey("made-case", EXERCISE);

const form3921 = (
  box3: number,
  box4: number,
  box5: number,
): Form3921 & { employerName: string } => ({
  employerName: "Made Case Inc.",
  box1: "03/01/2022",
  box2: "06/12/2025",
  box3,
  box4,
  box5,
});

const HELD = { [AMT_KEYS.isoSharesHeldAtYearEnd]: true };
const VESTED = { ...HELD, [AMT_KEYS.isoVestedNothingPaid]: true };
const withTerms = (terms: ExerciseTerms): Record<string, unknown> => ({
  ...HELD,
  [AMT_KEYS.isoVestedNothingPaid]: false,
  [makeIsoExerciseTermsKey(FORM_KEY)]: terms,
});

/* 10,000 shares at $25 a share, all first exercisable in one year, worth $55 a share at exercise. */
const OVER_THE_LIMIT: Lot = {
  award: {
    kind: "incentive",
    planDate: "2022-01-03",
    expires: "2032-03-01",
    valueAtGrant: 250_000,
  },
  granted: "2022-03-01",
  transferred: EXERCISE,
  paid: 250_000,
  value: 550_000,
};

interface MadeCase {
  name: string;
  facts: Record<string, unknown>;
  /* What the law sees, when it is more than the facts of the engine say. */
  lots?: Lot[];
}

const MADE_CASES: MadeCase[] = [
  {
    name: "case vested later in the year",
    facts: {
      [FORM_KEY]: form3921(10, 25, 1_000),
      ...withTerms({ vesting: "in_year", fmvPerShareWhenVested: 30 }),
    },
  },
  {
    name: "case vested below the price",
    facts: {
      [FORM_KEY]: form3921(10, 25, 1_000),
      ...withTerms({ vesting: "in_year", fmvPerShareWhenVested: 7 }),
    },
  },
  {
    name: "case not vested by the end of the year",
    facts: { [FORM_KEY]: form3921(10, 25, 1_000), ...withTerms({ vesting: "after_year" }) },
  },
  {
    name: "case paid for the option",
    facts: {
      [FORM_KEY]: form3921(10, 25, 1_000),
      ...withTerms({ vesting: "at_exercise", optionCost: 2_000 }),
    },
  },
  {
    name: "case two exercises, one below the price",
    facts: {
      [FORM_KEY]: form3921(10, 25, 1_000),
      [makeIsoExerciseFactKey("made-case", "2025-06-13")]: form3921(40, 25, 1_000),
      ...VESTED,
    },
  },
  {
    name: "case with cents and a part of a share",
    facts: { [FORM_KEY]: form3921(8.125, 58.3775, 1_234.5), ...VESTED },
  },
  {
    name: "case over the limit, a form for the incentive part",
    facts: { [FORM_KEY]: form3921(25, 55, 4_000), ...VESTED },
    lots: [OVER_THE_LIMIT],
  },
  {
    name: "case over the limit, one form for all shares",
    facts: { [FORM_KEY]: form3921(25, 55, 10_000), ...VESTED },
    lots: [OVER_THE_LIMIT],
  },
  {
    name: "case job ended six months before",
    facts: { [FORM_KEY]: form3921(10, 100, 1_000), ...VESTED },
    lots: [
      {
        award: {
          kind: "incentive",
          planDate: "2022-01-03",
          expires: "2032-03-01",
          valueAtGrant: 10_000,
        },
        granted: "2022-03-01",
        transferred: EXERCISE,
        paid: 10_000,
        value: 100_000,
        left: { on: "2024-12-12" },
      },
    ],
  },
  {
    name: "case sold in the year of exercise",
    facts: { [FORM_KEY]: form3921(10, 25, 1_000), [AMT_KEYS.isoSharesHeldAtYearEnd]: false },
    lots: [
      {
        ...lotOfForm(form3921(10, 25, 1_000), undefined),
        gone: { kind: "sold", on: "2025-09-15", price: 28_000 },
      },
    ],
  },
];

const categoryOf = (key: string): string =>
  key.startsWith("account.") ? "investment_income" : "other";

/* The base scenario with its option exercise taken out and the made facts put in. */
function madeScenario(
  name: string,
  facts: Record<string, unknown>,
  scenarios: Scenario[],
): Scenario {
  const from = scenarios.find((scenario) => scenario.name === BASE);
  if (from === undefined) throw new Error(`No scenario ${BASE}`);
  const kept = from.facts.filter(
    ({ key }) => !isIsoExerciseFactKey(key) && !key.startsWith("amt.iso_"),
  );
  const added = Object.entries(facts).map(([key, value]) => ({
    ...from.facts[0],
    id: key,
    category: categoryOf(key),
    key,
    value,
  })) as Scenario["facts"];
  return { ...from, name, facts: [...kept, ...added] };
}

async function runMadeCase({ name, facts, lots }: MadeCase, scenarios: Scenario[]): Promise<void> {
  const scenario = madeScenario(name, facts, scenarios);
  const result = await evaluate(scenario);
  const found = lots === undefined ? lotsIn(scenario) : { from: "forms", lots };
  if (!("lots" in found) || !files(result, "form-6251")) {
    tracker.recordFail(`${name}: no lots, or no Form 6251`);
    return;
  }
  countRules(found.lots, "made cases");
  const gap = engineGap(result, LINE_2I);
  const known = KNOWN_DIFFERENCES[name];
  if (gap === undefined) record(name, checkLine2i(name, found.lots, line2iOf(result)), true);
  else if (known?.engine === "gap")
    settleKnown(name, known, checkLine2i(name, found.lots, known.law), gap);
  else tracker.recordFail(`${name}: engine gap: ${gap}`);
}

/* === Published examples, and lots that no published example has === */

interface Example {
  /* The block with the example, or why there is none. */
  name: string;
  lot: Lot;
  parts: Part[];
}

const ISO_100: Award = { kind: "incentive", valueAtGrant: 100 };
const REG: Lot = {
  award: ISO_100,
  granted: "2024-06-01",
  transferred: "2024-08-01",
  paid: 100,
  value: 200,
};
const soldOn = (on: Date8, price: number): Disposition => ({ kind: "sold", on, price });
const PLAN_100: Award = { kind: "plan", valueAtGrant: 100, priceAtGrant: 85 };
const PLAN: Lot = {
  award: PLAN_100,
  granted: "2022-06-01",
  transferred: "2023-06-01",
  paid: 85,
  value: 120,
};
const STOCK: Lot = {
  award: { kind: "stock" },
  granted: "2015-11-01",
  transferred: "2015-11-01",
  paid: 1_000,
  value: 10_000,
};
const LATE_EXERCISE: Lot = {
  award: { kind: "incentive", valueAtGrant: 10_000 },
  granted: "2022-03-01",
  transferred: "2025-06-12",
  paid: 10_000,
  value: 100_000,
};
const VESTED_LATER: Lot = {
  award: { kind: "incentive", valueAtGrant: 10_000 },
  granted: "2024-01-02",
  transferred: "2024-10-01",
  paid: 10_000,
  value: 10_000,
  vests: { on: "2025-04-01", value: 50_000 },
};

/* The dates are moved so that the year of the income is 2025. */
const PUBLISHED: Example[] = [
  {
    name: "26 CFR 1.422-1(b)(3) Example 1",
    lot: { ...REG, gone: soldOn("2025-06-01", 250) },
    parts: [{ wages: 100, sale: { basis: 200, gain: 50, longTerm: false } }],
  },
  {
    name: "26 CFR 1.422-1(b)(3) Example 2",
    lot: { ...REG, vests: { on: "2025-02-01", value: 225 }, gone: soldOn("2025-06-01", 250) },
    parts: [{ wages: 125, sale: { basis: 225, gain: 25, longTerm: false } }],
  },
  {
    name: "26 CFR 1.422-1(b)(3) Example 3(ii)",
    lot: { ...REG, gone: soldOn("2025-06-01", 150) },
    parts: [{ wages: 50, sale: { basis: 150, gain: 0, longTerm: false } }],
  },
  {
    /* The loss of $50 is then refused by § 1091. */
    name: "26 CFR 1.422-1(b)(3) Example 3(iii)",
    lot: { ...REG, gone: { kind: "sold", on: "2025-06-01", price: 150, lossCounts: false } },
    parts: [{ wages: 100, sale: { basis: 200, gain: -50, longTerm: false } }],
  },
  {
    name: "26 CFR 1.422-1(b)(3) Example 3(iv)",
    lot: { ...REG, gone: soldOn("2025-06-01", 50) },
    parts: [{ wages: 0, sale: { basis: 100, gain: -50, longTerm: false } }],
  },
  {
    name: "26 CFR 1.421-2(b)(1)(ii) Example 1",
    lot: { ...REG, paid: 1_000, value: 2_000, gone: soldOn("2025-12-15", 2_000) },
    parts: [{ wages: 1_000, sale: { basis: 2_000, gain: 0, longTerm: true } }],
  },
  {
    name: "26 CFR 1.421-2(b)(1)(ii) Example 2",
    lot: { ...REG, paid: 1_000, value: 3_000, gone: soldOn("2025-07-31", 7_000) },
    parts: [{ wages: 2_000, sale: { basis: 3_000, gain: 4_000, longTerm: false } }],
  },
  {
    name: "26 CFR 1.83-1(f) Example 1",
    lot: { ...STOCK, vests: { on: "2025-11-01", value: 25_000 } },
    parts: [{ wages: 24_000 }],
  },
  {
    name: "26 CFR 1.83-1(f) Example 2",
    lot: { ...STOCK, vests: { on: "2025-11-01", value: 23_000 } },
    parts: [{ wages: 22_000 }],
  },
  {
    name: "26 CFR 1.83-1(f) Example 3",
    lot: { ...STOCK, vests: "not yet", gone: soldOn("2025-05-05", 12_000) },
    parts: [{ wages: 11_000, sale: { basis: 12_000, gain: 0, longTerm: false } }],
  },
  {
    name: "26 CFR 1.83-1(c), the year of the sale to the wife",
    lot: {
      ...{ ...STOCK, granted: "2025-01-02", transferred: "2025-01-02", paid: 50, value: 100 },
      vests: { on: "2026-02-02", value: 120 },
      gone: { kind: "given", on: "2025-03-03", value: 100, received: 10 },
    },
    parts: [{ wages: 10 }],
  },
  {
    name: "26 CFR 1.83-1(c), the year of the vesting",
    lot: {
      ...{ ...STOCK, granted: "2024-01-02", transferred: "2024-01-02", paid: 50, value: 100 },
      vests: { on: "2025-02-02", value: 120 },
      gone: { kind: "given", on: "2024-03-03", value: 100, received: 10 },
    },
    parts: [{ wages: 60 }],
  },
  {
    name: "26 CFR 1.83-3(c)(4) Example 4",
    lot: {
      ...STOCK,
      paid: 0,
      value: 90,
      gone: { kind: "forfeited", on: "2025-07-01", received: 50 },
    },
    parts: [{ forfeitureOrdinary: -40 }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 1",
    lot: { ...PLAN, gone: soldOn("2025-01-01", 150) },
    parts: [{ wages: 15, sale: { basis: 100, gain: 50, longTerm: true } }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 2",
    lot: { ...PLAN, gone: soldOn("2025-01-01", 75) },
    parts: [{ wages: 0, sale: { basis: 85, gain: -10, longTerm: true } }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 3",
    lot: {
      ...{ ...PLAN, award: { ...PLAN_100, priceAtGrant: 90 }, paid: 108 },
      gone: soldOn("2025-01-01", 150),
    },
    parts: [{ wages: 10, sale: { basis: 118, gain: 32, longTerm: true } }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 4",
    lot: {
      ...{ ...PLAN, award: { ...PLAN_100, priceAtGrant: 95 }, paid: 95 },
      gone: soldOn("2025-01-01", 150),
    },
    parts: [{ wages: 5, sale: { basis: 100, gain: 50, longTerm: true } }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 5",
    lot: { ...PLAN, gone: { kind: "given", on: "2025-01-01", value: 150, received: 0 } },
    parts: [{ wages: 15 }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 7",
    lot: { ...PLAN, gone: { kind: "died", on: "2025-08-01", value: 150 } },
    parts: [{ wages: 15 }],
  },
  {
    name: "26 CFR 1.423-2(k)(3) Example 8",
    lot: {
      ...{ ...PLAN, granted: "2024-06-01", transferred: "2025-06-01" },
      gone: { kind: "died", on: "2025-08-01", value: 150 },
    },
    parts: [{ wages: 15 }],
  },
  {
    name: "Pub. 525 Example 12",
    lot: { ...STOCK, vests: { on: "2025-11-01", value: 20_000 } },
    parts: [{ wages: 19_000 }],
  },
];

/* 26 CFR 1.422-5(e): 100 shares bought with 40 old ones, and 75 of them sold. */
const SWAP: Lot = {
  award: { kind: "incentive", valueAtGrant: 600 },
  granted: "2024-06-01",
  transferred: "2025-06-01",
  paid: 0,
  value: 1_500,
};
const SWAPPED: Lot = {
  ...{ ...SWAP, award: { kind: "incentive", valueAtGrant: 150 }, paid: 375, value: 375 },
  oldShares: { basis: 75, heldFrom: "2022-06-01" },
};
const MORE_PUBLISHED: Example[] = [
  {
    name: "26 CFR 1.422-5(e) Example 2, 60 shares with nothing paid",
    lot: { ...SWAP, gone: soldOn("2025-09-01", 1_800) },
    parts: [{ wages: 1_500, sale: { basis: 1_500, gain: 300, longTerm: false } }],
  },
  {
    name: "26 CFR 1.422-5(e) Example 2, 15 shares for old shares",
    lot: { ...SWAPPED, gone: soldOn("2025-09-01", 450) },
    parts: [{ wages: 0, sale: { basis: 75, gain: 375, longTerm: true } }],
  },
  {
    name: "26 CFR 1.422-5(e) Example 3",
    lot: { ...SWAP, gone: { kind: "given", on: "2025-09-01", value: 1_800, received: 0 } },
    parts: [{ wages: 1_500 }],
  },
  {
    name: "26 CFR 1.422-5(e) Example 4",
    lot: { ...SWAP, award: { kind: "nonstatutory" }, value: 750 },
    parts: [{ wages: 750 }],
  },
  {
    name: "26 CFR 1.422-5(e) Example 5",
    lot: {
      ...{ ...SWAP, award: { kind: "nonstatutory" }, paid: 200, value: 900, vests: "not yet" },
      gone: soldOn("2025-06-01", 1_000),
    },
    parts: [{ wages: 800, sale: { basis: 1_000, gain: 0, longTerm: false } }],
  },
  {
    name: "26 CFR 1.424-1(c)(4) Example 2",
    lot: {
      ...{ ...REG, award: { kind: "incentive", valueAtGrant: 10_000 }, paid: 10_000 },
      ...{ value: 12_000, granted: "2023-06-01", gone: soldOn("2025-08-02", 13_000) },
    },
    parts: [{ sale: { basis: 10_000, gain: 3_000, longTerm: true } }],
  },
  {
    name: "26 CFR 1.424-1(c)(4) Example 9",
    lot: {
      ...{ ...REG, award: { kind: "incentive", valueAtGrant: 5 }, paid: 5, value: 10 },
      gone: soldOn("2025-01-01", 25),
    },
    parts: [{ wages: 5, sale: { basis: 10, gain: 15, longTerm: false } }],
  },
];

/* The sales of Pub. 525, which also run through the engine. */
const PUBLISHED_SALES: Example[] = [
  {
    name: "Pub. 525 Example 8",
    lot: {
      award: { kind: "incentive", valueAtGrant: 1_000 },
      granted: "2023-03-12",
      transferred: "2024-01-07",
      paid: 1_000,
      value: 1_200,
      gone: soldOn("2025-01-27", 1_500),
    },
    parts: [{ wages: 200, sale: { basis: 1_200, gain: 300, longTerm: true } }],
  },
  {
    name: "Pub. 525 Example 10",
    lot: {
      award: { kind: "plan", valueAtGrant: 2_200, priceAtGrant: 2_000 },
      granted: "2022-06-15",
      transferred: "2023-12-15",
      paid: 2_000,
      value: 2_300,
      gone: soldOn("2025-02-15", 3_000),
    },
    parts: [{ wages: 200, sale: { basis: 2_200, gain: 800, longTerm: true } }],
  },
  {
    name: "Pub. 525 Example 11",
    lot: {
      award: { kind: "plan", valueAtGrant: 2_200, priceAtGrant: 2_000 },
      granted: "2023-03-15",
      transferred: "2024-09-15",
      paid: 2_000,
      value: 2_300,
      gone: soldOn("2025-03-15", 3_000),
    },
    parts: [{ wages: 300, sale: { basis: 2_300, gain: 700, longTerm: false } }],
  },
];

/* Made by us from the text named, because no example with amounts was found. */
const UNPUBLISHED_SALES: Example[] = [
  {
    name: "a unit delivered and sold on one day with a $12 fee",
    lot: {
      award: { kind: "unit" },
      granted: "2023-02-10",
      transferred: "2025-02-10",
      paid: 0,
      value: 20_000,
      gone: { kind: "sold", on: "2025-02-10", price: 20_000, costs: 12 },
    },
    parts: [{ wages: 20_000, sale: { basis: 20_000, gain: -12, longTerm: false } }],
  },
  {
    name: "an incentive option held long enough: all capital gain",
    lot: { ...LATE_EXERCISE, transferred: "2024-05-02", gone: soldOn("2025-05-03", 130_000) },
    parts: [{ wages: 0, sale: { basis: 10_000, gain: 120_000, longTerm: true } }],
  },
  {
    name: "422C2-SELLING-COSTS: the limit before costs",
    lot: { ...REG, gone: { kind: "sold", on: "2025-06-01", price: 150, costs: 5 } },
    parts: [{ wages: 50, sale: { basis: 150, gain: -5, longTerm: false } }],
  },
  {
    name: "a nonstatutory option exercised and sold in 2025",
    lot: {
      ...{ ...LATE_EXERCISE, award: { kind: "nonstatutory" }, transferred: "2025-01-15" },
      gone: soldOn("2025-11-15", 108_000),
    },
    parts: [{ wages: 90_000, sale: { basis: 100_000, gain: 8_000, longTerm: false } }],
  },
];

const JOB = { ...LATE_EXERCISE.award } as Award;
const FOUR_YEARS: Lot = {
  award: {
    kind: "incentive",
    planDate: "2021-01-04",
    expires: "2031-03-01",
    steps: [2022, 2023, 2024, 2025].map((year) => ({ year, value: 90_000 })),
  },
  granted: "2021-03-01",
  transferred: EXERCISE,
  paid: 360_000,
  value: 720_000,
};
/* The same exercise with $30,000 a year of options granted before it. */
const FOUR_YEARS_WITH_EARLIER = withEarlierValue(FOUR_YEARS, 30_000);

function withEarlierValue(lot: Lot, earlier: number): Lot {
  if (lot.award.kind !== "incentive") return lot;
  const steps = stepsOf(lot.award, lot.granted).map((step) => ({ ...step, earlier }));
  return { ...lot, award: { ...lot.award, steps } };
}

const UNPUBLISHED: Example[] = [
  {
    name: "§ 422(d): $90,000 a year for four years, all exercised in 2025",
    lot: FOUR_YEARS,
    parts: [{}],
  },
  {
    name: "§ 422(d): the same with $30,000 a year granted before it: $20,000 a year is over",
    lot: FOUR_YEARS_WITH_EARLIER,
    parts: [{}, { wages: 80_000 }],
  },
  {
    name: "422-LATE-VESTING-TERM: held long enough, sold 4 months after the vesting",
    lot: {
      ...{ ...VESTED_LATER, granted: "2022-01-03", transferred: "2023-02-01" },
      gone: soldOn("2025-08-01", 110_000),
    },
    parts: [{ sale: { basis: 10_000, gain: 100_000, longTerm: true } }],
  },
  {
    name: "§ 422(d): $250,000 at grant, a spread of $300,000",
    lot: OVER_THE_LIMIT,
    parts: [{}, { wages: 180_000 }],
  },
  {
    name: "§ 422(d): the same, sold in the year",
    lot: { ...OVER_THE_LIMIT, gone: soldOn("2025-10-01", 600_000) },
    parts: [
      { wages: 120_000, sale: { basis: 220_000, gain: 20_000, longTerm: false } },
      { wages: 180_000, sale: { basis: 330_000, gain: 30_000, longTerm: false } },
    ],
  },
  {
    name: "§ 422(a)(2): exercised 6 months after the job ended",
    lot: { ...LATE_EXERCISE, left: { on: "2024-12-12" } },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "§ 422(a)(2): the same in 2023, sold in 2025",
    lot: {
      ...{ ...LATE_EXERCISE, transferred: "2023-06-12", left: { on: "2022-12-12" } },
      gone: soldOn("2025-06-13", 130_000),
    },
    parts: [{ wages: 0, sale: { basis: 100_000, gain: 30_000, longTerm: true } }],
  },
  {
    name: "§ 422(a)(2): in the job on the day 3 months before",
    lot: { ...LATE_EXERCISE, left: { on: "2025-03-12" } },
    parts: [{}],
  },
  {
    name: "§ 422(a)(2): the job ended a day earlier",
    lot: { ...LATE_EXERCISE, left: { on: "2025-03-11" } },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "§ 422(a)(2): the job ended on the last day of February, exercise on May 31",
    lot: {
      ...LATE_EXERCISE,
      transferred: "2025-05-31",
      left: { on: "2025-02-28", lastDayOfMonth: true },
    },
    parts: [{}],
  },
  {
    name: "§ 422(a)(2): over the turn of the year",
    lot: { ...LATE_EXERCISE, transferred: "2025-01-10", left: { on: "2024-10-09" } },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "§ 422(c)(6): disabled, exercised within a year",
    lot: { ...LATE_EXERCISE, left: { on: "2024-06-12", disabled: true } },
    parts: [{}],
  },
  {
    name: "§ 422(c)(6): disabled, exercised after a year",
    lot: { ...LATE_EXERCISE, left: { on: "2024-06-11", disabled: true } },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "§ 423(a)(2): a purchase plan has no longer period for a disabled person",
    lot: {
      ...{ ...PLAN, transferred: "2025-06-02", granted: "2024-06-03" },
      left: { on: "2025-01-02", disabled: true },
    },
    parts: [{ wages: 35 }],
  },
  {
    name: "§ 422(a)(1): sold on the second anniversary of the grant",
    lot: { ...REG, granted: "2023-08-01", gone: soldOn("2025-08-01", 250) },
    parts: [{ wages: 100, sale: { basis: 200, gain: 50, longTerm: false } }],
  },
  {
    name: "§ 422(a)(1): sold the day after",
    lot: { ...REG, granted: "2023-08-01", gone: soldOn("2025-08-02", 250) },
    parts: [{ sale: { basis: 100, gain: 150, longTerm: true } }],
  },
  {
    name: "§ 422(b)(6): owner of more than 10 percent, price of 100 percent",
    lot: { ...LATE_EXERCISE, award: { ...JOB, ownsOverTenPercent: true } as Award },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "§ 422(c)(5): the same owner, price of 110 percent and 5 years",
    lot: {
      ...LATE_EXERCISE,
      award: {
        ...{ kind: "incentive", valueAtGrant: 10_000, optionPrice: 11_000 },
        ...{ ownsOverTenPercent: true, expires: "2027-03-01" },
      },
      paid: 11_000,
    },
    parts: [{}],
  },
  {
    name: "§ 422(b)(4): price below the value at grant",
    lot: { ...LATE_EXERCISE, award: { ...JOB, optionPrice: 9_000 } as Award, paid: 9_000 },
    parts: [{ wages: 91_000 }],
  },
  {
    name: "§ 422(c)(1): the same, valued in good faith",
    lot: {
      ...LATE_EXERCISE,
      award: { ...JOB, optionPrice: 9_000, valuedInGoodFaith: true } as Award,
      paid: 9_000,
    },
    parts: [{}],
  },
  {
    name: "§ 421(d): sold early under a certificate of divestiture",
    lot: {
      ...REG,
      gone: { kind: "sold", on: "2025-06-01", price: 250, excuse: "CertificateOfDivestiture" },
    },
    parts: [{ sale: { basis: 100, gain: 150, longTerm: false } }],
  },
  {
    name: "§ 422(c)(3): sold early for the creditors in an insolvency proceeding",
    lot: {
      ...REG,
      gone: { kind: "sold", on: "2025-06-01", price: 250, excuse: "InsolvencyProceeding" },
    },
    parts: [{ sale: { basis: 100, gain: 150, longTerm: false } }],
  },
  {
    name: "§ 423: a purchase plan has no rule for insolvency",
    lot: {
      ...{ ...PLAN, transferred: "2024-08-01" },
      gone: { kind: "sold", on: "2025-06-02", price: 150, excuse: "InsolvencyProceeding" },
    },
    parts: [{ wages: 35, sale: { basis: 120, gain: 30, longTerm: false } }],
  },
  {
    name: "§ 422(a)(1): given away early, wages with no limit",
    lot: { ...REG, gone: { kind: "given", on: "2025-06-01", value: 150, received: 0 } },
    parts: [{ wages: 100 }],
  },
  {
    name: "26 CFR 1.421-2(d): the owner of option shares dies early",
    lot: { ...REG, gone: { kind: "died", on: "2025-06-01", value: 250 } },
    parts: [{}],
  },
  {
    name: "26 CFR 1.83-1(d): shares that vest at death are the estate's",
    lot: {
      ...{ ...STOCK, vests: { on: "2025-06-01", value: 25_000 } },
      gone: { kind: "died", on: "2025-06-01", value: 25_000 },
    },
    parts: [{}],
  },
  {
    name: "§ 83(b): elected on day 30, with dividends",
    lot: {
      ...{ ...STOCK, granted: "2025-02-03", transferred: "2025-02-03", vests: "not yet" },
      ...{ electedAfterDays: 30, dividends: 40 },
    },
    parts: [{ wages: 9_000 }],
  },
  {
    name: "§ 83(b)(2): filed on day 31, with dividends",
    lot: {
      ...{ ...STOCK, granted: "2025-02-03", transferred: "2025-02-03", vests: "not yet" },
      ...{ electedAfterDays: 31, dividends: 40 },
    },
    parts: [{ dividends: 40 }],
  },
  {
    name: "§ 83(b): elected in 2024, sold in 2025 after the shares vested",
    lot: {
      ...{ ...STOCK, transferred: "2024-02-05", granted: "2024-02-05", electedAfterDays: 5 },
      vests: { on: "2025-02-05", value: 40_000 },
      gone: soldOn("2025-02-06", 41_000),
    },
    parts: [{ sale: { basis: 10_000, gain: 31_000, longTerm: true } }],
  },
  {
    name: "26 CFR 1.83-2(a): forfeited after an election",
    lot: {
      ...{ ...STOCK, transferred: "2024-02-05", granted: "2024-02-05", paid: 3_000 },
      ...{ electedAfterDays: 5, vests: "not yet" },
      gone: { kind: "forfeited", on: "2025-03-05", received: 500 },
    },
    parts: [{ forfeitureCapital: -2_500 }],
  },
  {
    name: "26 CFR 1.83-1(b)(2): forfeited with no election",
    lot: {
      ...{ ...STOCK, vests: "not yet", paid: 3_000 },
      gone: { kind: "forfeited", on: "2025-03-05", received: 500 },
    },
    parts: [{ forfeitureOrdinary: -2_500 }],
  },
  {
    name: "§ 83(i)(1)(B)(iv): five years after the shares vested",
    lot: {
      ...{ ...LATE_EXERCISE, award: { kind: "nonstatutory" }, granted: "2018-05-01" },
      ...{ transferred: "2020-03-02", deferredUntil: "2027-01-04" },
    },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "§ 83(i): an event before the five years",
    lot: {
      ...{ ...LATE_EXERCISE, award: { kind: "unit" }, paid: 0 },
      ...{ transferred: "2023-03-02", deferredUntil: "2025-09-10" },
    },
    parts: [{ wages: 100_000 }],
  },
  {
    name: "§ 422(b), last sentence: a deferral ends the incentive option",
    lot: { ...LATE_EXERCISE, transferred: "2023-03-02", deferredUntil: "2025-09-10" },
    parts: [{ wages: 90_000 }],
  },
  {
    name: "26 CFR 1.422-1(b)(3) Example 2: a section 83(b) election does not count",
    lot: { ...VESTED_LATER, electedAfterDays: 10, gone: soldOn("2025-06-01", 60_000) },
    parts: [{ wages: 40_000, sale: { basis: 50_000, gain: 10_000, longTerm: false } }],
  },
  {
    name: "§ 422(a)(1): shares bought back before they vest, at cost",
    lot: {
      ...{ ...VESTED_LATER, vests: "not yet" },
      gone: { kind: "forfeited", on: "2025-02-01", received: 10_000 },
    },
    parts: [{}],
  },
];

const EXAMPLES = [
  ...PUBLISHED,
  ...MORE_PUBLISHED,
  ...PUBLISHED_SALES,
  ...UNPUBLISHED_SALES,
  ...UNPUBLISHED,
];

/* 26 CFR 1.422-4(d): value of the option, of the earlier options in the year, and within the limit. */
const YEAR_LIMIT_EXAMPLES: ReadonlyArray<
  [name: string, value: number, earlier: number, within: number]
> = [
  ["Example 1", 100_000, 0, 100_000],
  ["Example 2, the Z option", 75_000, 100_000, 0],
  ["Example 3, Option 2", 50_000, 60_000, 40_000],
  ["Example 3, Option 3", 40_000, 110_000, 0],
  ["Example 4(ii), Option 2", 40_000, 80_000, 20_000],
  ["Example 4(iii), Option 3", 20_000, 100_000, 0],
  ["Example 5(ii), Option 3", 40_000, 60_000, 40_000],
  ["Example 5(iii), Option 3", 40_000, 100_000, 0],
  ["Example 6", 150_000, 0, 100_000],
];

interface MinimumTaxExample {
  name: string;
  lots: Lot[];
  line2i?: number;
  line2k?: number;
  others?: OtherSales;
}

const LOT_2K: Lot = {
  award: { kind: "incentive", valueAtGrant: 10_000 },
  granted: "2023-01-03",
  transferred: "2024-03-13",
  paid: 10_000,
  value: 100_000,
};
const LINE_2K_LOTS: Lot[] = [
  { ...LOT_2K, gone: soldOn("2025-01-18", 75_000) },
  { ...LOT_2K, gone: soldOn("2025-04-21", 60_000) },
];
/* Exercised in 2023, vested and sold in 2025, after both holding periods. */
const HELD_LONG: Lot = {
  ...{ ...VESTED_LATER, granted: "2022-01-03", transferred: "2023-02-01" },
  gone: soldOn("2025-06-01", 30_000),
};

const BOUGHT_BACK: Lot = {
  award: { kind: "incentive", valueAtGrant: 10_000 },
  granted: "2025-01-02",
  transferred: "2025-02-03",
  paid: 10_000,
  value: 25_000,
  vests: "not yet",
  amtElectedAfterDays: 10,
  gone: { kind: "forfeited", on: "2025-10-01", received: 10_000 },
};

const MINIMUM_TAX: MinimumTaxExample[] = [
  {
    name: "Form 6251 instructions, line 2i",
    lots: [
      {
        ...LATE_EXERCISE,
        award: { kind: "incentive", valueAtGrant: 1_000 },
        paid: 1_000,
        value: 2_500,
      },
    ],
    line2i: 1_500,
    line2k: 0,
  },
  {
    name: "Pub. 525 Example 7",
    lots: [
      {
        award: { kind: "incentive", valueAtGrant: 900 },
        granted: "2024-04-08",
        transferred: "2025-01-07",
        paid: 900,
        value: 1_400,
        vests: { on: "2025-01-27", value: 1_600 },
      },
    ],
    line2i: 700,
  },
  { name: "Form 6251 instructions, line 2k", lots: LINE_2K_LOTS, line2i: 0, line2k: -118_000 },
  {
    name: "line 2k with $100,000 of other gains",
    lots: LINE_2K_LOTS,
    line2k: -180_000,
    others: { gain: 100_000, amtGain: 100_000 },
  },
  {
    name: "line 2k on a separate return",
    lots: LINE_2K_LOTS,
    line2k: -116_500,
    others: { separate: true },
  },
  {
    name: "§ 422(d): $120,000 of the $300,000",
    lots: [OVER_THE_LIMIT],
    line2i: 120_000,
    line2k: 0,
  },
  {
    name: "§ 422(d): $90,000 a year for four years, a spread of $360,000",
    lots: [FOUR_YEARS],
    line2i: 360_000,
    line2k: 0,
  },
  {
    name: "56B3-FORFEITED-IN-YEAR: bought back at cost after the election",
    lots: [BOUGHT_BACK],
    line2i: 0,
    line2k: 0,
  },
  {
    name: "bought back in 2025, elected in 2024: the income of 2024 stays",
    lots: [{ ...BOUGHT_BACK, transferred: "2024-05-05", granted: "2024-01-02" }],
    line2i: 0,
    line2k: 0,
  },
  { name: "exercised in 2024, vests in 2025", lots: [VESTED_LATER], line2i: 40_000, line2k: 0 },
  {
    name: "56B3-SAME-YEAR-DISP: vested and sold early in 2025",
    lots: [{ ...VESTED_LATER, gone: soldOn("2025-06-01", 30_000) }],
    line2i: 0,
    line2k: 0,
  },
  { name: "56B3-HOLDING-PERIOD-MET", lots: [HELD_LONG], line2i: 40_000, line2k: -23_000 },
  {
    name: "the election for the minimum tax, day 30",
    lots: [{ ...LATE_EXERCISE, vests: "not yet", amtElectedAfterDays: 30 }],
    line2i: 90_000,
  },
  {
    name: "the election for the minimum tax, day 31",
    lots: [{ ...LATE_EXERCISE, vests: "not yet", amtElectedAfterDays: 31 }],
    line2i: 0,
  },
  {
    name: "elected for the minimum tax in 2024, vests in 2025",
    lots: [{ ...VESTED_LATER, amtElectedAfterDays: 3 }],
    line2i: 0,
    line2k: 0,
  },
  {
    name: "the job ended too early",
    lots: [{ ...LATE_EXERCISE, left: { on: "2024-12-12" } }],
    line2i: 0,
    line2k: 0,
  },
  {
    name: "no adjustment for a purchase plan or a nonstatutory option",
    lots: [PLAN, { ...LATE_EXERCISE, award: { kind: "nonstatutory" } }],
    line2i: 0,
    line2k: 0,
  },
];

/* A test touches the engine when it starts from a line that the engine figured. */
const tests = { engine: 0, module: 0, running: "module" as "engine" | "module" };

function recordTest(right: boolean, message: string): void {
  tests[tests.running] += 1;
  tracker.recordNeg(right, message);
}

function expectClause(name: string, found: Violation[], clause: string): void {
  const caught = found.some((each) => each.clause === clause);
  recordTest(caught, `${name}: no violation from ${clause} (${textOf(found)})`);
}

function expectAccepted(name: string, found: Violation[]): void {
  recordTest(found.length === 0, `${name}: ${textOf(found)}`);
}

/* Every amount of one part, changed by $1 and by $1,000, and the term turned around. */
function wrongParts(part: Part): Array<[clause: string, wrong: Part]> {
  const amounts: Array<[string, (by: number) => Part]> = [
    ["wages", (by) => ({ ...part, wages: (part.wages ?? 0) + by })],
    ["dividends", (by) => ({ ...part, dividends: (part.dividends ?? 0) + by })],
    [
      "forfeiture ordinary",
      (by) => ({ ...part, forfeitureOrdinary: (part.forfeitureOrdinary ?? 0) + by }),
    ],
    [
      "forfeiture capital",
      (by) => ({ ...part, forfeitureCapital: (part.forfeitureCapital ?? 0) + by }),
    ],
  ];
  const wrong = amounts.flatMap(([clause, change]) =>
    [1, 1_000].map((by): [string, Part] => [clause, change(by)]),
  );
  const { sale } = part;
  if (sale === undefined)
    return [...wrong, ["8949 row", { ...part, sale: { basis: 0, gain: 0, longTerm: false } }]];
  return [
    ...wrong,
    ["8949 basis", { ...part, sale: { ...sale, basis: sale.basis + 1 } }],
    ["8949 gain", { ...part, sale: { ...sale, gain: sale.gain + 1 } }],
    ["8949 term", { ...part, sale: { ...sale, longTerm: !sale.longTerm } }],
    ["8949 row", { ...part, sale: undefined }],
  ];
}

function runExamples(): void {
  for (const { name, lot, parts } of EXAMPLES) {
    countRules([lot], "examples");
    expectAccepted(name, checkParts(name, lot, parts));
    parts.forEach((part, index) => {
      for (const [clause, wrong] of wrongParts(part)) {
        const changed = parts.map((each, at) => (at === index ? wrong : each));
        expectClause(name, checkParts(name, lot, changed), clause);
      }
    });
  }
  const oneRow = [{ wages: 300_000 }];
  const whole = "§ 422(d) as one part";
  expectClause(whole, checkParts(whole, OVER_THE_LIMIT, oneRow), "422(d) parts");
  for (const { name, lots, line2i, line2k, others } of MINIMUM_TAX) {
    countRules(lots, "examples");
    if (line2i !== undefined) {
      expectAccepted(`${name}, line 2i`, checkLine2i(name, lots, line2i));
      expectClause(name, checkLine2i(name, lots, line2i + 1), "6251 line 2i");
    }
    if (line2k !== undefined) {
      expectAccepted(`${name}, line 2k`, checkLine2k(name, lots, line2k, others));
      expectClause(name, checkLine2k(name, lots, line2k + 1, others), "6251 line 2k");
    }
  }
  for (const [name, value, earlier, within] of YEAR_LIMIT_EXAMPLES) {
    const step = stepOf({ year: 2025, value, earlier });
    const found = checks.Clause__422__d__StepWithinLimit(step).toNumber();
    recordTest(found === within * 100, `1.422-4(d) ${name}: ${found / 100}, not ${within}`);
  }
}

/* === Sales through the engine: Form 8949 and Schedule 1 line 8k === */

const shortDate = (date: Date8): string => {
  const [year, month, each] = date.split("-");
  return `${month}/${each}/${year.slice(2)}`;
};

/*
 * What the taxpayer states for a sale: Form 1099-B shows the price less costs, and the price paid as
 * basis. The wages are the correction in column (g), with code B, and go on Schedule 1 line 8k as if
 * no Form W-2 had them.
 */
function saleFacts({ lot, parts }: Example): Record<string, unknown> {
  const { gone } = lot;
  const [{ wages = 0 }] = parts;
  if (gone?.kind !== "sold") throw new Error("not a sale");
  return {
    "account.made.trades.t1": {
      tradeId: "t1",
      description: "100 shares MADE CASE INC",
      quantity: 100,
      dateAcquired: shortDate(lot.transferred),
      dateSold: shortDate(gone.on),
      proceeds: gone.price - (gone.costs ?? 0),
      costBasis: lot.paid,
      ...(wages > 0 ? { adjustmentCode: "B", adjustmentAmount: -wages } : {}),
    },
    ...(wages > 0 ? { [OTHER_INCOME_KEYS.stockOptions]: wages } : {}),
  };
}

const PARTS_OF_FORM_8949 = ["0.part1", "1.part2"];

function partFrom(result: Evaluated): Part {
  const rows = PARTS_OF_FORM_8949.flatMap((prefix, index) => {
    const at = (column: string): number | undefined =>
      line(result, `form-8949.${prefix}.row1_${column}`);
    const [basis, gain] = [at("cost_basis"), at("gain_loss")];
    if (basis === undefined || gain === undefined) return [];
    return [{ basis: basis - (at("adjustment_amount") ?? 0), gain, longTerm: index === 1 }];
  });
  return { wages: line(result, LINE_8K) ?? 0, sale: rows.length === 1 ? rows[0] : undefined };
}

async function runSale(example: Example, scenarios: Scenario[]): Promise<void> {
  const { name, lot } = example;
  const scenario = madeScenario(name, saleFacts(example), scenarios);
  const result = await evaluate(scenario, ["form-8949", "schedule-1", "schedule-d"]);
  countRules([lot], "made cases");
  const part = partFrom(result);
  record(`${name} (row added by the engine)`, checkParts(name, lot, [part]), true);
  if (part.sale === undefined) return;
  const gain = part.sale.gain + 1;
  const wrong = checkParts(name, lot, [{ ...part, sale: { ...part.sale, gain } }]);
  tests.running = "engine";
  expectClause(`${name} (row added by the engine) gain + 1`, wrong, "8949 gain");
  tests.running = "module";
}

/* === Sales whose wages are in Form W-2, with the basis that the broker prints === */

const TAXED_TWICE: Array<Example & { printedBasis: number }> = [
  {
    name: "case unit wages taxed twice",
    lot: {
      award: { kind: "unit" },
      granted: "2023-03-03",
      transferred: "2025-03-03",
      paid: 0,
      value: 20_000,
      gone: soldOn("2025-08-04", 21_000),
    },
    parts: [{ wages: 20_000, sale: { basis: 20_000, gain: 1_000, longTerm: false } }],
    printedBasis: 0,
  },
  { ...PUBLISHED_SALES[0], name: "case option wages taxed twice", printedBasis: 1_000 },
  { ...PUBLISHED_SALES[1], name: "case purchase plan wages taxed twice", printedBasis: 2_000 },
];

const SALE_FORMS = ["form-8949", "schedule-1", "schedule-d", "form-1040"];
const TOTAL_TAX = "form-1040.line.24";

/* The wages are part of the W-2 that the base scenario has. */
async function runTaxedTwice(
  { name, lot, parts, printedBasis }: (typeof TAXED_TWICE)[number],
  scenarios: Scenario[],
): Promise<void> {
  const [part] = parts;
  const wages = part.wages ?? 0;
  const { [OTHER_INCOME_KEYS.stockOptions]: _onSchedule1, ...right } = saleFacts({
    name,
    lot: { ...lot, paid: printedBasis },
    parts,
  });
  const key = "account.made.trades.t1";
  const corrected = right[key] as Record<string, unknown>;
  const asPrinted = { ...corrected, adjustmentCode: undefined, adjustmentAmount: undefined };
  const wrong = await evaluate(madeScenario(name, { [key]: asPrinted }, scenarios), SALE_FORMS);
  const fixed = await evaluate(madeScenario(name, { [key]: corrected }, scenarios), SALE_FORMS);
  countRules([lot], "made cases");
  record(name, checkParts(name, lot, [{ ...partFrom(wrong), wages }]), true);
  record(`${name}, corrected`, checkParts(name, lot, [{ ...partFrom(fixed), wages }]), true);
  console.log(
    `  Total tax (Form 1040 line 24) on ${BASE}'s return with this sale: ${line(wrong, TOTAL_TAX)} as printed, ${line(fixed, TOTAL_TAX)} with the right basis.`,
  );
}

/* === Shares of a 2024 exercise sold in 2025, on a return with an exercise in 2025 === */

const saleOf = (tradeId: string, on: Date8, proceeds: number, wages: number): unknown => ({
  tradeId,
  description: "100 shares MADE CASE INC",
  quantity: 100,
  dateAcquired: shortDate(LOT_2K.transferred),
  dateSold: shortDate(on),
  proceeds,
  costBasis: LOT_2K.paid,
  ...(wages > 0 ? { adjustmentCode: "B", adjustmentAmount: -wages } : {}),
});

const missingInputsOf = (result: Evaluated): string[] => {
  const { filingInfo } = result as unknown as {
    filingInfo: { missingInputs?: Record<string, string[]> };
  };
  return Object.values(filingInfo.missingInputs ?? {}).flat();
};

async function runEarlierYearSale(scenarios: Scenario[]): Promise<void> {
  const name = "case shares of an earlier year sold";
  const facts = {
    [FORM_KEY]: form3921(8, 58, 4_000),
    ...VESTED,
    "account.made.trades.t1": saleOf("t1", "2025-01-18", 75_000, 65_000),
    "account.made.trades.t2": saleOf("t2", "2025-04-21", 60_000, 0),
  };
  const result = await evaluate(madeScenario(name, facts, scenarios), SALE_FORMS);
  if (missingInputsOf(result).includes(AMT_ADJUSTMENT_KEYS.dispositionOfProperty))
    tracker.recordFail(`${name}: the engine now asks for line 2k`);
  const net = line(result, "schedule-d.1.line.16_combined_gain_loss") ?? 0;
  const others = { gain: net - 50_000, amtGain: net - 50_000 };
  record(name, checkLine2k(name, LINE_2K_LOTS, line(result, LINE_2K) ?? 0, others), true);
  const stated = { ...facts, [AMT_ADJUSTMENT_KEYS.dispositionOfProperty]: -118_000 };
  const told = await evaluate(madeScenario(name, stated, scenarios), SALE_FORMS);
  console.log(
    `  Minimum tax on ${BASE}'s return with these sales: ${line(result, AMT_LINE)}; with line 2k stated: ${line(told, AMT_LINE) ?? engineGap(told, AMT_LINE) ?? "blank"}. Other gains: ${others.gain}.`,
  );
}

/* Line 2k: the engine prints what the taxpayer states, here the amount of the instructions. */
async function runStatedLine2k(scenarios: Scenario[]): Promise<void> {
  const name = "case line 2k of the instructions";
  const facts = {
    [AMT_ADJUSTMENT_KEYS.dispositionOfProperty]: -118_000,
    [AMT_KEYS.isoExerciseSpread]: 1,
  };
  const result = await evaluate(madeScenario(name, facts, scenarios));
  record(name, checkLine2k(name, LINE_2K_LOTS, line(result, LINE_2K) ?? 0), true);
}

/* === Negative tests on passing returns === */

/* $90,000 of other options in each year of the lot. */
const withEarlierGrants = (lot: Lot): Lot => withEarlierValue(lot, 90_000);

function changePassingReturns(): void {
  tests.running = "engine";
  if (passing.size === 0) recordTest(false, "no scenario with a Form 3921 passed");
  for (const [name, { lots, line2i }] of passing) {
    for (const change of [1, -1, 1_000, -1_000]) {
      const found = checkLine2i(name, lots, line2i + change);
      expectClause(`${name} line 2i + ${change}`, found, "6251 line 2i");
    }
    const [first, ...others] = lots;
    const broken: Array<[string, Lot]> = [
      ["price paid", { ...first, paid: first.paid + 5 }],
      ["value at exercise", { ...first, value: first.value - 5 }],
      ["exercised last year", { ...first, transferred: "2024-12-30" }],
      ["job ended", { ...first, left: { on: "2024-06-30" } }],
      ["not vested", { ...first, vests: "not yet" }],
      ["over the limit", withEarlierGrants(first)],
    ];
    for (const [what, lot] of broken)
      expectClause(`${name}, ${what}`, checkLine2i(name, [lot, ...others], line2i), "6251 line 2i");
  }
}

function report(): void {
  const checked = counts.fromForms + counts.stated + counts.noExercise;
  console.log(`2025 scenarios: ${counts.scenarios}, with line 2i checked on ${checked}`);
  console.log(`Not run, no option exercise and Form 6251 not listed: ${counts.notRun}`);
  console.log(`Line 2i checked, from Forms 3921: ${counts.fromForms}`);
  console.log(`Line 2i checked, from a stated spread (the engine prints it): ${counts.stated}`);
  console.log(`Line 2i checked, Form 6251 with no exercise in 2025 (blank): ${counts.noExercise}`);
  console.log("Lots that reach each rule (scenarios, made cases through the engine, examples):");
  for (const [rule, count] of reached) {
    const shown = SOURCES.map((source) => String(count[source]).padStart(4)).join("");
    console.log(`${shown}  ${rule}`);
  }
  console.log(
    `Tests that start from a line of the engine: ${tests.engine}. Tests of the module alone: ${tests.module}.`,
  );
  console.log("Nothing checks these:");
  console.log("  - the part of Form W-2 box 1 that comes from shares, on every scenario");
  for (const each of UNCHECKED) console.log(`  - ${each}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else {
      listUnchecked(scenario);
      await sweepScenario(scenario);
    }
  }
  for (const made of MADE_CASES) await runMadeCase(made, scenarios);
  for (const sale of [...PUBLISHED_SALES, ...UNPUBLISHED_SALES]) await runSale(sale, scenarios);
  await runStatedLine2k(scenarios);
  for (const each of TAXED_TWICE) await runTaxedTwice(each, scenarios);
  await runEarlierYearSale(scenarios);
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
  console.log(`Made cases for line 2i through the engine: ${MADE_CASES.length}`);
  runExamples();
  changePassingReturns();
  report();
  tracker.finish("IRC_083_422_EquityComp");
}

await main();
