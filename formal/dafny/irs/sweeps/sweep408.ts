/*
 * Runs the § 408 / § 408A module (Form 8606 Parts I to III) on every 2025 scenario.
 *
 * What is checked:
 *   - each person with a traditional or Roth IRA fact, or an IRA Form 1099-R: every line of that
 *     person's Form 8606, or that no form files. A spouse's form is a second copy, which the engine
 *     makes when it prints; this script makes it the same way.
 *   - each return with an IRA distribution: Form 1040 line 4b, all persons together.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts: the IRA answers (`retirement.traditional_ira.*`, `retirement.roth_ira.*`),
 *     Form 1099-R boxes 1, 2a and 7, the charity amount (`federal_return.qcd.*`), the health savings
 *     transfer (`hsa.*qualified_funding_distribution`), the dates of birth and the Forms W-2.
 *   - Lines of a section with its own module: Schedule 1 line 20, the deduction of § 219
 *     (IRC_062_Adjustments). What § 219 allows without its phase-out is figured by that module's
 *     clauses, from the W-2 wages and birth dates, plus Schedule 1 lines 2a, 15 and 16 and Schedule SE
 *     line 3 for other pay (219F1-SELF-EMPLOYMENT-EARNINGS).
 *   - Lines of a section with NO module, so nothing here proves them: Form 8915-F line 3 column (b)
 *     and line 4 column (b), the qualified disaster distributions of § 72(t)(11), and line 26, their
 *     income of the year, which line 4b adds.
 *
 * The engine's facts do not say where a repayment went. It went to an IRA: § 72(t)(2)(H)(v)(II) does not
 * let a distribution from an IRA be repaid to an employer plan.
 *
 * Known differences between the engine and the law are listed in KNOWN_DIFFERENCES. Each run prints
 * them with both amounts. They do not count as passed. An amount that changes, a difference that goes
 * away, and any other difference fail.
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
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import {
  assertCatalogFieldId,
  hasField,
  num,
  str,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { isRetirementDistributionFactKey, isW2FactKey, SPOUSE_KEYS } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
/* The declared type of evaluateScenarioForms leaves out the context that it returns. */
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  ctx: Parameters<typeof evaluateForm>[1];
};
type EvaluatedForm = ReturnType<typeof evaluateForm>;
type Fields = Record<string, unknown>;
type Owner = "taxpayer" | "spouse";
/* The facts by the names of the Dafny fields. */
type FactsInput = Record<string, unknown>;

const TAX_YEAR = 2025;
const OWNERS: Owner[] = ["taxpayer", "spouse"];
const FORM = "form-8606";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, TaxCore, IRC__062__Adjustments, IRC__408__ProRataIraBasis })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const ira = dafny.IRC__408__ProRataIraBasis;
const checks = ira.__default;
const section219 = dafny.IRC__062__Adjustments.__default;

const FACT_FIELDS = [
  ...["designation", "allowableWithoutPhaseOut", "deductionTaken", "contributedAfterYearEnd"],
  ...["basisFromEarlierYears", "earlierWorksheetBasis", "distributedFromTraditional", "rolledOver"],
  ...["returnedContributions", "recharacterized", "inherited", "paidToCharity"],
  ...["paidToHealthSavings", "convertedToRoth", "yearEndValue", "repaidIn2025"],
  ...[
    "disasterFromTraditional",
    "repayable",
    "repaidToIra",
    "distributedFromRoth",
    "qualifiedByPayer",
  ],
  ...["afterAge59DeathOrDisability", "fiveYearPeriodOver", "rothNotOnLine19", "firstHomeCosts"],
  ...["firstHomeInEarlierYears", "rothContributions", "earlierRothWorksheetBasis"],
  ...["rothConversionsBefore2025", "disasterFromRoth", "rothRepaid"],
];

const big = (value: number): unknown => new dafny.BigNumber(Math.trunc(value));
const toDafny = (value: unknown): unknown => (typeof value === "number" ? big(value) : value);
const cents = (amount: number | undefined): number => Math.round((amount ?? 0) * 100);

const factsOf = (input: FactsInput): unknown =>
  ira.Facts.create_Facts(...FACT_FIELDS.map((name) => toDafny(input[name])));

/* === Form 8606 as a snapshot === */

/* The lines of each part, in the order of the Dafny datatype. Line 10 is read on its own. */
const PART_I: ReadonlyArray<[name: string, suffix: string]> = [
  ["line1", "0.line.1_nondeductible_traditional_contributions"],
  ["line2", "0.line.2_total_traditional_basis"],
  ["line3", "0.line.3_total_contributions_and_basis"],
];
const LINE_14 = "0.line.14_total_traditional_basis_end";
const BEFORE_LINE_10: ReadonlyArray<[name: string, suffix: string]> = [
  ["line4", "0.line.4_contributions_made_in_2026"],
  ["line5", "0.line.5_basis_less_2026_contributions"],
  ["line6", "0.line.6_traditional_ira_year_end_value"],
  ["line7", "0.line.7_traditional_ira_distributions"],
  ["line8", "0.line.8_net_roth_conversion_amount"],
  ["line9", "0.line.9_total_value_distributions_conversions"],
];
const AFTER_LINE_10: ReadonlyArray<[name: string, suffix: string]> = [
  ["line11", "0.line.11_nontaxable_conversion_portion"],
  ["line12", "0.line.12_nontaxable_distribution_portion"],
  ["line13", "0.line.13_total_nontaxable_distributions"],
  ["line15a", "1.line.15a_line_7_minus_line_12"],
  ["line15b", "1.line.15b_qualified_disaster_distributions"],
  ["line15c", "1.line.15c_taxable_traditional_distributions"],
];
const RATIO_WHOLE = "0.line.10_nontaxable_ratio_whole";
const RATIO_DECIMAL = "0.line.10_nontaxable_ratio_decimal";
const PART_II: ReadonlyArray<[name: string, suffix: string]> = [
  ["line16", "1.line.16_net_amount_converted"],
  ["line17", "1.line.17_basis_in_conversion"],
  ["line18", "1.line.18_taxable_conversion_amount"],
];
const PART_III: ReadonlyArray<[name: string, suffix: string]> = [
  ["line19", "1.line.19_nonqualified_roth_distributions"],
  ["line20", "1.line.20_first_time_homebuyer_expenses"],
  ["line21", "1.line.21_line_19_minus_line_20"],
  ["line22", "1.line.22_basis_roth_contributions"],
  ["line23", "1.line.23_line_21_minus_line_22"],
  ["line24", "1.line.24_basis_roth_conversions_rollovers"],
  ["line25a", "1.line.25a_line_23_minus_line_24"],
  ["line25b", "1.line.25b_roth_qualified_disaster_distributions"],
  ["line25c", "1.line.25c_taxable_roth_distributions"],
];

/* The lines of one Form 8606, by name; a part that is not there has no names. */
type Lines = Record<string, number>;

const field = (suffix: string): string => `${FORM}.${suffix}`;

/*
 * A blank line where the form asks for a number is a failure. These may be blank and count as 0:
 * lines 15b, 20 and 25b (the engine leaves a 0 there blank: 8606/QUESTIONS.md 1), and the Part III
 * lines that a line 23 or 25a of 0 skips.
 */
function blankLines(fields: Fields, lines: Lines): string[] {
  const optional = new Set(["line15b", "line20", "line25b"]);
  if (lines.line23 === 0) for (const name of ["line24", "line25a", "line25c"]) optional.add(name);
  if (lines.line25a === 0) optional.add("line25c");
  return [...PART_I, ...BEFORE_LINE_10, ...AFTER_LINE_10, ...PART_II, ...PART_III]
    .filter(([name]) => name in lines && !optional.has(name))
    .filter(([, suffix]) => !hasField(fields, field(suffix)))
    .map(([name]) => name);
}

function readLines(fields: Fields): Lines {
  const read = (list: ReadonlyArray<[string, string]>): Lines =>
    Object.fromEntries(list.map(([name, suffix]) => [name, num(fields, field(suffix))]));
  const shown = (suffix: string): boolean => hasField(fields, field(suffix));
  const partI = shown(PART_I[2][1]);
  const decimal = str(fields, field(RATIO_DECIMAL));
  const distributions = partI && (shown(BEFORE_LINE_10[3][1]) || shown(BEFORE_LINE_10[4][1]));
  return {
    ...(partI ? { ...read(PART_I), line14: num(fields, field(LINE_14)) } : {}),
    ...(distributions
      ? {
          ...read(BEFORE_LINE_10),
          places: decimal.length,
          line10: num(fields, field(RATIO_WHOLE)) * 10 ** decimal.length + Number(decimal),
          ...read(AFTER_LINE_10),
        }
      : {}),
    ...(shown(PART_II[0][1]) ? read(PART_II) : {}),
    ...(shown(PART_III[0][1]) ? read(PART_III) : {}),
  };
}

function snapshotOf(lines: Lines): unknown {
  const pick = (list: ReadonlyArray<[string, string]>): unknown[] =>
    list.map(([name]) => big(lines[name]));
  const distributions =
    "line7" in lines
      ? ira.DistributionLines.create_DistributionLines(
          ...pick(BEFORE_LINE_10),
          ira.Decimal.create_Decimal(big(lines.line10), big(lines.places)),
          ...pick(AFTER_LINE_10),
        )
      : ira.DistributionLines.create_NoDistributionLines();
  return ira.ReturnSnapshot.create_ReturnSnapshot(
    "line3" in lines
      ? ira.PartI.create_PartI(...pick(PART_I), distributions, big(lines.line14))
      : ira.PartI.create_NoPartI(),
    "line16" in lines ? ira.PartII.create_PartII(...pick(PART_II)) : ira.PartII.create_NoPartII(),
    "line19" in lines
      ? ira.PartIII.create_PartIII(...pick(PART_III))
      : ira.PartIII.create_NoPartIII(),
  );
}

/* === Violations === */

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

const textOf = (found: Violation[]): string =>
  found.map(({ clause, law, engine }) => `${clause}: law ${law}, return ${engine}`).join("; ");

const violationsOf = (found: { length: number; [index: number]: any }): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    return {
      clause: each.dtor_clause.toVerbatimString(false),
      law: each.dtor_expected.toNumber(),
      engine: each.dtor_actual.toNumber(),
    };
  });

const checkPerson = (input: FactsInput, lines: Lines): Violation[] =>
  violationsOf(checks.Check__IRC__408(factsOf(input), snapshotOf(lines)));

interface Person {
  owner: Owner;
  input: FactsInput;
  lines: Lines;
}

function checkLine4b(people: Person[], otherIncome: number, line4b: number): Violation[] {
  const all = people.map(({ input, lines }) =>
    ira.Person.create_Person(factsOf(input), big(lines.places ?? 3)),
  );
  const people4b = dafny._dafny.Seq.of(...all);
  return violationsOf(checks.Check__IRC__408__Line4b(people4b, big(otherIncome), big(line4b)));
}

/* === Readers of a scenario and of its figured return === */

const factValue = (scenario: Scenario, key: string): unknown =>
  scenario.facts.find((fact) => fact.key === key)?.value;

function factAmount(scenario: Scenario, key: string): number | undefined {
  const value = factValue(scenario, key);
  return typeof value === "number" ? value : undefined;
}

const filedOn = (result: Evaluated, formId: string): boolean => {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
};

const fieldsOf = (form: EvaluatedForm | undefined): Fields =>
  Object.fromEntries(
    (form?.fields ?? []).flatMap((each) =>
      each.result?.ok ? [[each.fieldId, each.result.value]] : [],
    ),
  );

function line(result: Evaluated, formId: string, suffix: string): number {
  assertCatalogFieldId(`${formId}.${suffix}`);
  if (formId !== "form-1040" && !filedOn(result, formId)) return 0;
  return num(fieldsOf(result.forms.get(formId)), `${formId}.${suffix}`);
}

/* The reason the engine gives for a line it does not figure; undefined when it gives none. */
function engineGap(form: EvaluatedForm | undefined, fieldIds: string[]): string | undefined {
  for (const { fieldId, result } of form?.fields ?? []) {
    if (!fieldIds.includes(fieldId) || result === undefined || result.ok) continue;
    const gap = result as { unsupported?: boolean; behindGap?: unknown; reason?: string };
    if (gap.unsupported === true || gap.behindGap !== undefined) return gap.reason ?? "no reason";
  }
  return undefined;
}

interface Filer {
  owner: Owner;
}

/* Each person's Form 8606. The first copy is on the return; the others are made as renderCopies does. */
function formsOf(result: Evaluated): Map<Owner, EvaluatedForm> {
  const info = result.ctx.filingInfo as { form8606Filers?: Filer[] };
  const first = result.forms.get(FORM);
  if (first === undefined || !filedOn(result, FORM)) return new Map();
  const spec = getFormSpec(FORM);
  const shared = {
    fieldResults: new Map(
      [...result.forms].flatMap(([formId, form]) =>
        formId === FORM ? [] : form.fields.map((each) => [each.fieldId, each.result] as const),
      ),
    ),
    formMustFiles: new Map([...result.forms].map(([formId, form]) => [formId, form.mustFile])),
    settling: true,
  };
  return new Map(
    (info.form8606Filers ?? []).map(({ owner }, index) => {
      if (index === 0) return [owner, first];
      const filingInfo = spec.copies?.select(result.ctx.filingInfo, index);
      const copy = evaluateForm(FORM, { ...result.ctx, filingInfo }, result.catalog, shared);
      return [owner, copy];
    }),
  );
}

/* === Facts === */

interface Payment {
  owner: Owner;
  box1: number;
  box2a?: number;
  codes: string;
  ira: boolean;
}

function paymentsOf(scenario: Scenario): Payment[] {
  return scenario.facts
    .filter(({ key }) => isRetirementDistributionFactKey(key))
    .map(({ value }) => {
      const row = value as {
        owner?: Owner;
        box1: number;
        box2a?: number;
        box7: string;
        box7IraSepSimple: boolean;
      };
      return {
        owner: row.owner ?? "taxpayer",
        box1: row.box1,
        box2a: row.box2a,
        codes: row.box7,
        ira: row.box7IraSepSimple,
      };
    });
}

/* Form 1099-R box 7: codes J, Q and T are Roth IRAs. The others are IRAs when the box is checked. */
const isRoth = ({ codes }: Payment): boolean => /[JQT]/.test(codes);
const isTraditional = (payment: Payment): boolean => payment.ira && !isRoth(payment);

const total = (payments: Payment[], pattern: RegExp): number =>
  payments
    .filter(({ codes }) => pattern.test(codes))
    .reduce((sum, { box1 }) => sum + cents(box1), 0);

type Answers = Record<string, number | undefined>;

const answersOf = (scenario: Scenario, kind: "traditional" | "roth", owner: Owner): Answers =>
  (factValue(scenario, `retirement.${kind}_ira.${owner}`) as Answers | undefined) ?? {};

const STATUSES: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

const statusOf = (scenario: Scenario): string =>
  STATUSES[
    String(
      scenario.decisions.find(({ decisionKey }) => decisionKey === "decisions.scope.filing_status")
        ?.decision,
    )
  ] ?? "Single";

interface W2 {
  owner?: Owner;
  box1?: number;
  box12?: Array<{ code: string; amount: number }>;
}

const wagesOf = (scenario: Scenario, owner: Owner): number =>
  scenario.facts
    .filter(({ key }) => isW2FactKey(key))
    .map(({ value }) => value as W2)
    .filter((w2) => (w2.owner ?? "taxpayer") === owner)
    .reduce((sum, w2) => sum + Math.round(w2.box1 ?? 0), 0);

/* 50 or older at the end of the year: § 219(b)(5)(B). */
function isAge50(scenario: Scenario, owner: Owner): boolean {
  const born = factValue(scenario, owner === "spouse" ? SPOUSE_KEYS.dob : "identity.dob");
  const year = /\d{4}/.exec(String(born ?? ""))?.[0];
  return year !== undefined && TAX_YEAR - Number(year) >= 50;
}

/* § 219(b)(3): the deduction for a § 501(c)(18) plan, Form W-2 box 12 code H, in dollars. */
function planDeduction(scenario: Scenario, owner: Owner): number {
  const withCodeH = scenario.facts
    .filter(({ key }) => isW2FactKey(key))
    .map(({ value }) => value as W2)
    .filter((w2) => (w2.owner ?? "taxpayer") === owner)
    .map((w2) => ({ w2, paidIn: (w2.box12 ?? []).filter(({ code }) => code === "H") }))
    .filter(({ paidIn }) => paidIn.length > 0);
  const paidIn = withCodeH.flatMap((each) => each.paidIn.map(({ amount }) => amount));
  const add = (amounts: number[]): number => amounts.reduce((sum, amount) => sum + amount, 0);
  const inCents = section219.Clause__219__b__3__PlanDeduction(
    big(cents(add(paidIn))),
    big(cents(add(withCodeH.map(({ w2 }) => w2.box1 ?? 0)))),
  );
  return Math.round(inCents.toNumber() / 100);
}

/*
 * What § 219 allows without § 219(g), by the clauses of IRC_062_Adjustments. Contributions to a § 501(c)(18) plan
 * use up a part of it (219B1-PLAN-CONTRIBUTIONS).
 */
function allowableWithoutPhaseOut(scenario: Scenario, result: Evaluated, owner: Owner): number {
  const own = answersOf(scenario, "traditional", owner);
  const other: Owner = owner === "taxpayer" ? "spouse" : "taxpayer";
  const others = answersOf(scenario, "traditional", other);
  const otherPay =
    line(result, "schedule-1", "0.line.2a") +
    line(result, "schedule-se", "0.line.3") -
    line(result, "schedule-1", "1.line.15") -
    line(result, "schedule-1", "1.line.16");
  const pay = wagesOf(scenario, owner) + (owner === "taxpayer" ? Math.max(0, otherPay) : 0);
  const contributed = own.contributions ?? own.nondeductibleContributions ?? 0;
  const status = dafny.TaxCore.FilingStatus[`create_${statusOf(scenario)}`]();
  const compensation = section219.Clause__219__c__CompLimit(
    status,
    big(pay),
    big(wagesOf(scenario, other)),
    big((others.contributions ?? 0) + planDeduction(scenario, other)),
    big(others.nondeductibleContributions ?? 0),
    big(0),
  );
  const limit = section219.Clause__219__b__5__DeductibleAmount(isAge50(scenario, owner));
  const maximum = section219.Clause__219__b__1__Maximum(limit, compensation).toNumber();
  return Math.min(contributed, Math.max(0, maximum - planDeduction(scenario, owner)));
}

function contributionFacts(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const own = answersOf(scenario, "traditional", owner);
  const contributors = OWNERS.filter(
    (each) => (answersOf(scenario, "traditional", each).contributions ?? 0) > 0,
  );
  const deducts = contributors.length === 1 && contributors[0] === owner;
  const stated = own.nondeductibleContributions !== undefined || own.contributions === undefined;
  return {
    designation: stated
      ? ira.Designation.create_StatedNondeductible(big(cents(own.nondeductibleContributions)))
      : ira.Designation.create_ContributionsLessDeduction(big(cents(own.contributions))),
    allowableWithoutPhaseOut: allowableWithoutPhaseOut(scenario, result, owner),
    deductionTaken: deducts ? line(result, "schedule-1", "1.line.20") : 0,
    contributedAfterYearEnd: cents(own.contributionsMadeIn2026),
    basisFromEarlierYears: cents(own.basisPriorYears),
    earlierWorksheetBasis: cents(own.earlierWorksheetBasis),
  };
}

const disasterForms = (scenario: Scenario): Array<{ owner?: Owner }> =>
  scenario.facts
    .filter(({ key }) => key.startsWith("retirement.qualified_disaster."))
    .map(({ value }) => value as { owner?: Owner });

function disasterFacts(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const own = disasterForms(scenario).some((form) => (form.owner ?? "taxpayer") === owner);
  const amount = (suffix: string): number => (own ? line(result, "form-8915-f", suffix) : 0);
  return {
    disasterFromTraditional: amount("1.line.3_traditional_ira_distributions_col_b"),
    disasterFromRoth: amount("1.line.4_roth_ira_distributions_col_b"),
  };
}

function factsInput(scenario: Scenario, result: Evaluated, owner: Owner): FactsInput {
  const own = answersOf(scenario, "traditional", owner);
  const roth = answersOf(scenario, "roth", owner);
  const payments = paymentsOf(scenario).filter((payment) => payment.owner === owner);
  const traditional = payments.filter(isTraditional);
  const fromRoth = payments.filter(isRoth);
  const hsaKey = owner === "spouse" ? "hsa.spouse." : "hsa.";
  const since2020 = factValue(
    scenario,
    `retirement.roth_ira.${owner}.contribution_for_2020_or_earlier`,
  );
  return {
    ...contributionFacts(scenario, result, owner),
    ...disasterFacts(scenario, result, owner),
    distributedFromTraditional: total(traditional, /./),
    returnedContributions: total(traditional, /[8P]/),
    recharacterized: total(traditional, /[NR]/),
    inherited: total(traditional, /^4|4$/),
    rolledOver: cents(own.rolledOver),
    paidToCharity: cents(factAmount(scenario, `federal_return.qcd.${owner}`)),
    paidToHealthSavings: cents(factAmount(scenario, `${hsaKey}qualified_funding_distribution`)),
    convertedToRoth: cents(own.convertedToRoth),
    yearEndValue: cents(own.yearEndValue),
    repaidIn2025: cents(own.repaymentsIn2025),
    repayable: cents(own.repayableDistributions),
    repaidToIra: cents(own.repaymentsOfRepayableDistributions),
    distributedFromRoth: total(fromRoth, /./),
    qualifiedByPayer: total(fromRoth, /Q/),
    afterAge59DeathOrDisability: total(fromRoth, /T/),
    fiveYearPeriodOver: since2020 === true,
    rothNotOnLine19: cents(roth.notOnLine19),
    firstHomeCosts: cents(roth.firstTimeHomebuyerExpenses),
    firstHomeInEarlierYears: cents(roth.priorFirstTimeHomebuyerDistributions),
    rothContributions: cents(roth.contributionBasis),
    earlierRothWorksheetBasis: cents(roth.earlierWorksheetBasis),
    rothConversionsBefore2025: cents(roth.conversionAndRolloverBasis),
    rothRepaid: cents(roth.repaymentsOfRepayableDistributions),
  };
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { scenarios: 0, noIra: 0, forms: 0, noForm: 0, line4b: 0 };
const passing = new Map<string, Person>();

/* === Known differences between the engine and the law === */

interface KnownDifference {
  why: string;
  /* Each line that differs: what the law gives, and what the engine gives. */
  lines: Record<string, [law: number, engine: number]>;
  /* For a form that should not be there: the lines the engine writes on it. */
  form?: Lines;
}

const ZERO_FORM: Lines = { line1: 0, line2: 0, line3: 0, line14: 0 };
const NO_FORM_NEEDED =
  "§ 408(o)(4)(A) and Part I of the form: only for nondeductible contributions. All of this contribution is deducted, so the form is not needed. No tax changes (8606/resolveInfo.ts worksheetLine1)";

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "aeron (taxpayer)": {
    why: "408D-PRIOR-15C-BASIS: the $400 from last year's worksheet belongs on line 2, and the engine puts it on line 14 (decision 8606-1). 72T2H-REPAYMENT-ORDER (OPEN, for a tax professional): the $2,000 repaid takes its share of the income, and the engine takes it off the income first, as the Line 15c Worksheet does",
    lines: {
      "8606 line 2": [18_400, 18_000],
      "8606 line 3": [26_400, 26_000],
      "8606 line 5": [23_400, 23_000],
      "8606 line 10": [12_513, 12_299],
      "8606 line 11": [2_503, 2_460],
      "8606 line 12": [2_127, 2_091],
      "8606 line 13": [4_630, 4_551],
      "8606 line 14": [22_020, 21_849],
      "8606 line 15a": [14_873, 14_909],
      "8606 line 15c": [13_123, 12_909],
      "8606 line 17": [2_503, 2_460],
      "8606 line 18": [17_497, 17_540],
    },
  },
  "aeron (Form 1040 line 4b)": {
    why: "the two rules of aeron's Form 8606",
    lines: { "1040 line 4b": [30_670, 30_499] },
  },
  "bera (taxpayer)": { why: NO_FORM_NEEDED, lines: { "8606 Part I": [0, 1] }, form: ZERO_FORM },
  "malenarin (taxpayer)": {
    why: NO_FORM_NEEDED,
    lines: { "8606 Part I": [0, 1] },
    form: ZERO_FORM,
  },
  "case charity (taxpayer)": {
    why: "Pub. 590-B, the example of Amy: $25,000 of a $30,000 IRA with $10,000 of basis goes to a charity. $20,000 is a qualified charitable distribution and $5,000 is basis, so she files Form 8606. The engine leaves the whole code Y payment off line 7 and files no form (8606/resolveInfo.ts)",
    lines: { "8606 Part I": [1, 0] },
  },
  "case charity (Form 1040 line 4b)": {
    why: "Pub. 590-B: Amy enters -0-. With her qualified charitable distribution stated as $20,000, as the publication counts it, the engine taxes the $5,000 of basis",
    lines: { "1040 line 4b": [0, 5_000] },
  },
  "case repaid without basis (Form 1040 line 4b)": {
    why: "§ 72(t)(2)(H)(v)(IV): of $5,000 for a birth, $3,000 is repaid and treated as rolled over. The engine reads the repayment on Form 8606 only, and a person without basis files none",
    lines: { "1040 line 4b": [2_000, 5_000] },
  },
  "case above the limit (taxpayer)": {
    why: "408O2-LINE1-LIMIT: $9,000 contributed where $8,000 is allowed and deducted. The engine writes the $1,000 excess on lines 1 and 14 as basis (schedule-1/iraDeduction.ts nondeductibleLeftover)",
    lines: { "8606 Part I": [0, 1] },
    form: { line1: 1_000, line2: 0, line3: 1_000, line14: 1_000 },
  },
  "case plan (taxpayer)": {
    why: "219B1-PLAN-CONTRIBUTIONS: $1,000 to a § 501(c)(18) plan leaves $7,000 of the $8,000, so $7,000 can be nondeductible. The engine writes $8,000 on line 1",
    lines: {
      "8606 line 1": [7_000, 8_000],
      "8606 line 3": [7_000, 8_000],
      "8606 line 14": [7_000, 8_000],
    },
  },
  "case line 14 below 0 (taxpayer)": {
    why: "408O4-LINE14-FLOOR: 0.30000 of $295,352 rounds to $1 more than the $88,605 of basis (8606/lines.ts partIFigures)",
    lines: { "8606 line 14": [0, -1] },
  },
  "case rounding (taxpayer)": {
    why: "0.61205 of $14,199 is $8,690.498, under 50 cents. The engine rounds to $8,690.50 first and then up (money.ts roundDollars)",
    lines: {
      "8606 line 11": [8_690, 8_691],
      "8606 line 13": [10_063, 10_064],
      "8606 line 14": [4_172, 4_171],
      "8606 line 17": [8_690, 8_691],
      "8606 line 18": [5_509, 5_508],
    },
  },
  "case rounding (Form 1040 line 4b)": {
    why: "the same dollar, from line 18",
    lines: { "1040 line 4b": [6_380, 6_379] },
  },
  "case health savings (taxpayer)": {
    why: "408D9E-HSA-BASIS: a $5,000 IRA with $3,000 of basis and a $4,300 transfer. $2,300 of basis leaves, so the person files Form 8606. The engine leaves the whole transfer off line 7 and files no form (8606/resolveInfo.ts); its line 4b is a gap",
    lines: { "8606 Part I": [1, 0] },
  },
};
const met = new Set<string>();
/* True while the made cases run: what is right there does not count as a passed return. */
const made = { running: false };

function settleKnown(name: string, known: KnownDifference, found: Violation[], form: Lines): void {
  met.add(name);
  console.log(`KNOWN DIFFERENCE ${name}: ${textOf(found)}. ${known.why}.`);
  const isListed = ({ clause, law, engine }: Violation): boolean =>
    known.lines[clause]?.[0] === law && known.lines[clause]?.[1] === engine;
  const others = found.filter((each) => !isListed(each));
  const gone = Object.keys(known.lines).filter(
    (clause) => !found.some((each) => each.clause === clause),
  );
  const changed = Object.entries(known.form ?? {}).filter(
    ([line, amount]) => form[line] !== amount,
  );
  if (others.length > 0) tracker.recordFail(`${name}: not a known difference: ${textOf(others)}`);
  if (gone.length > 0)
    tracker.recordFail(`${name}: the difference is gone, remove it: ${gone.join(", ")}`);
  if (changed.length > 0)
    tracker.recordFail(`${name}: the engine's form changed: ${JSON.stringify(form)}`);
}

function record(name: string, violations: Violation[], form: Lines = {}): boolean {
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, violations, form);
  else if (violations.length > 0) tracker.recordFail(`${name}: ${textOf(violations)}`);
  else if (!made.running) tracker.recordPass();
  return known === undefined && violations.length === 0;
}

const amountOf = (input: FactsInput, name: string): number => Number(input[name]);

/* Which rules the checked persons reach. A rule with 0 is checked by the theorems and tests only. */
const RULES: ReadonlyArray<[rule: string, reached: (person: Person) => boolean]> = [
  ["line 1 above 0", ({ lines }) => lines.line1 > 0],
  [
    "line 1 exactly at the yearly limit; none is above it (408O2-LINE1-LIMIT)",
    ({ input, lines }) =>
      amountOf(input, "allowableWithoutPhaseOut") > 0 &&
      lines.line1 > 0 &&
      lines.line1 >= amountOf(input, "allowableWithoutPhaseOut"),
  ],
  ["line 4: paid after year end", ({ lines }) => lines.line4 > 0],
  ["408D-PRIOR-15C-BASIS", ({ input }) => amountOf(input, "earlierWorksheetBasis") > 0],
  ["line 6: repaid in 2025", ({ input }) => amountOf(input, "repaidIn2025") > 0],
  ["line 10 below 1.000", ({ lines }) => lines.line10 > 0 && lines.line10 < 10 ** lines.places],
  ["line 10 held at 1.000", ({ lines }) => lines.places > 0 && lines.line10 === 10 ** lines.places],
  ["408O4-LINE14-FLOOR: line 13 above line 3", ({ lines }) => lines.line13 > lines.line3],
  ["line 15b: disaster share", ({ lines }) => lines.line15b > 0],
  ["72T2H-REPAYMENT-ORDER", ({ input }) => amountOf(input, "repaidToIra") > 0],
  [
    "408D2C-WORKSHEET-1-1: line 1 from the worksheet, with a distribution",
    ({ input, lines }) => "contributed" in Object(input.designation) && lines.line7 >= 0,
  ],
  ["line 17 without Part I", ({ lines }) => "line16" in lines && !("line3" in lines)],
  ["charity: a payment is left off line 7", ({ input }) => amountOf(input, "paidToCharity") > 0],
  ["charity: the $108,000 limit", ({ input }) => amountOf(input, "paidToCharity") > cents(108_000)],
  ["inherited IRA left off line 7", ({ input }) => amountOf(input, "inherited") > 0],
  ["health savings transfer", ({ input }) => amountOf(input, "paidToHealthSavings") > 0],
  ["line 19: nonqualified Roth distribution", ({ lines }) => lines.line19 > 0],
  ["line 20: first home", ({ lines }) => lines.line20 > 0],
  ["line 24: conversions", ({ lines }) => lines.line23 > 0],
  ["line 25c: Roth earnings", ({ lines }) => lines.line25a > 0],
];
const reached = new Map<string, number>(RULES.map(([rule]) => [rule, 0]));

function countRules(person: Person): void {
  for (const [rule, isReached] of RULES)
    if (isReached(person)) reached.set(rule, (reached.get(rule) ?? 0) + 1);
}

const hasIraFact = (scenario: Scenario, owner: Owner): boolean =>
  paymentsOf(scenario).some(
    (payment) => payment.owner === owner && (isRoth(payment) || isTraditional(payment)),
  ) ||
  factValue(scenario, `retirement.traditional_ira.${owner}`) !== undefined ||
  factValue(scenario, `retirement.roth_ira.${owner}`) !== undefined;

/* One person's form, or undefined when it cannot be checked. */
function sweepPerson(
  scenario: Scenario,
  result: Evaluated,
  owner: Owner,
  form: EvaluatedForm | undefined,
): Person | undefined {
  const label = `${scenario.name} (${owner})`;
  const fields = fieldsOf(form);
  const lines = readLines(fields);
  const blank = blankLines(fields, lines);
  const nothing = form !== undefined && Object.keys(lines).length === 0;
  if (blank.length > 0 || nothing) {
    const gap = engineGap(
      form,
      (form?.fields ?? []).map(({ fieldId }) => fieldId),
    );
    if (gap === undefined) tracker.recordFail(`${label}: blank: ${blank.join(", ") || "all"}`);
    else leftOut.push(`${label}: engine gap: ${gap.slice(0, 160)}`);
    return undefined;
  }
  const person = { owner, input: factsInput(scenario, result, owner), lines };
  if (!checks.ValidFacts(factsOf(person.input))) {
    tracker.recordFail(`${label}: the facts are not valid (ValidFacts)`);
    return undefined;
  }
  counts[form === undefined ? "noForm" : "forms"] += 1;
  countRules(person);
  if (record(label, checkPerson(person.input, lines), lines))
    passing.set(`${scenario.name}/${owner}`, person);
  return person;
}

/* The taxable part (box 2a) of the payments that no Form 8606 has: inherited, and returned this year. */
const taxedByBox2a = (scenario: Scenario): number =>
  paymentsOf(scenario)
    .filter((payment) => isTraditional(payment) && /[48]/.test(payment.codes))
    .reduce((sum, { box1, box2a }) => sum + (box2a ?? box1), 0);

function sweepLine4b(scenario: Scenario, result: Evaluated, people: Person[]): void {
  const label = `${scenario.name} (Form 1040 line 4b)`;
  const form = result.forms.get("form-1040");
  const fields = fieldsOf(form);
  if (!hasField(fields, "form-1040.line.4a")) return;
  if (!hasField(fields, "form-1040.line.4b")) {
    const gap = engineGap(form, ["form-1040.line.4b"]);
    if (gap === undefined) tracker.recordFail(`${label}: blank with no reason`);
    else leftOut.push(`${label}: engine gap: ${gap.slice(0, 160)}`);
    return;
  }
  const spread = line(result, "form-8915-f", "2.line.26_amount_subject_to_tax");
  const other = Math.round(taxedByBox2a(scenario)) + spread;
  counts.line4b += 1;
  record(label, checkLine4b(people, other, num(fields, "form-1040.line.4b")));
}

async function sweepScenario(scenario: Scenario): Promise<void> {
  const formIds = [...new Set([...scenario.forms.map(({ formId }) => formId), FORM])];
  const result = (await evaluateScenarioForms(scenario, formIds)) as Evaluated;
  const forms = formsOf(result);
  const owners = OWNERS.filter((owner) => hasIraFact(scenario, owner));
  const extra = [...forms.keys()].filter((owner) => !owners.includes(owner));
  if (extra.length > 0 || (owners.length === 0 && filedOn(result, FORM)))
    tracker.recordFail(`${scenario.name}: Form 8606 files for a person with no IRA fact`);
  if (owners.length === 0) {
    counts.noIra += 1;
    return;
  }
  const people = owners.map((owner) => sweepPerson(scenario, result, owner, forms.get(owner)));
  const checked = people.filter((person) => person !== undefined);
  if (checked.length === people.length) sweepLine4b(scenario, result, checked);
  else leftOut.push(`${scenario.name} (Form 1040 line 4b): a person's form was left out`);
}

/* === Made cases, through the engine === */

interface MadeCase {
  name: string;
  base: string;
  facts: Record<string, unknown>;
}

const payment = (box1: number, box7: string): unknown => ({
  payerName: "Made Case Trust",
  owner: "taxpayer",
  box1,
  box2a: box1,
  box7,
  box7IraSepSimple: true,
});
const PAYMENT_KEY = "payer.made-case.distributions.first";
const ANSWERS_KEY = "retirement.traditional_ira.taxpayer";

/* Each takes the place of all the IRA facts of a scenario. */
const MADE_CASES: MadeCase[] = [
  {
    name: "case charity",
    base: "tcb-us-003",
    facts: {
      [PAYMENT_KEY]: payment(25_000, "7Y"),
      [ANSWERS_KEY]: { basisPriorYears: 10_000, yearEndValue: 5_000 },
      "federal_return.qcd.taxpayer": 20_000,
    },
  },
  {
    name: "case repaid without basis",
    base: "tcb-us-003",
    facts: {
      [PAYMENT_KEY]: payment(5_000, "7"),
      [ANSWERS_KEY]: {
        basisPriorYears: 0,
        yearEndValue: 50_000,
        repaymentsIn2025: 3_000,
        repayableDistributions: 5_000,
        repaymentsOfRepayableDistributions: 3_000,
      },
    },
  },
  {
    name: "case above the limit",
    base: "malenarin",
    facts: { [ANSWERS_KEY]: { contributions: 9_000 } },
  },
  {
    name: "case plan",
    base: "malenarin",
    facts: {
      [ANSWERS_KEY]: { contributions: 8_000 },
      "employer.made-case": {
        owner: "taxpayer",
        employerName: "Made Case Employer",
        box1: 200_000,
        box2: 0,
        box12: [{ code: "H", amount: 1_000 }],
        box13: { retirementPlan: true },
      },
    },
  },
  {
    name: "case line 14 below 0",
    base: "tcb-us-003",
    facts: {
      [PAYMENT_KEY]: payment(295_352, "7"),
      [ANSWERS_KEY]: { basisPriorYears: 88_605, yearEndValue: 0 },
    },
  },
  {
    name: "case rounding",
    base: "tcb-us-003",
    facts: {
      [PAYMENT_KEY]: payment(16_443, "7"),
      [ANSWERS_KEY]: { basisPriorYears: 14_235, yearEndValue: 6_815, convertedToRoth: 14_199 },
    },
  },
  {
    name: "case health savings",
    base: "tcb-us-003",
    facts: {
      [PAYMENT_KEY]: payment(4_300, "7"),
      [ANSWERS_KEY]: { basisPriorYears: 3_000, yearEndValue: 700 },
      "hsa.qualified_funding_distribution": 4_300,
    },
  },
];

function madeScenario({ name, base, facts }: MadeCase, scenarios: Scenario[]): Scenario {
  const from = scenarios.find((scenario) => scenario.name === base);
  if (from === undefined) throw new Error(`No scenario ${base}`);
  const kept = from.facts.filter(
    ({ key, value }) =>
      !key.startsWith("retirement.traditional_ira.") &&
      !(
        isRetirementDistributionFactKey(key) &&
        (value as { box7IraSepSimple: boolean }).box7IraSepSimple
      ),
  );
  const added = Object.entries(facts).map(([key, value]) => ({
    ...from.facts[0],
    id: key,
    category: isW2FactKey(key) ? "wages" : "retirement",
    key,
    value,
  }));
  return { ...from, name, facts: [...kept, ...added] };
}

async function runMadeCases(scenarios: Scenario[]): Promise<void> {
  made.running = true;
  for (const each of MADE_CASES) await sweepScenario(madeScenario(each, scenarios));
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
}

/* === Negative tests === */

const clauseOf = (name: string): string =>
  name === "places" ? "8606 line 10 places" : `8606 line ${name.slice("line".length)}`;

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause}`,
  );
}

function expectAccepted(name: string, found: Violation[]): void {
  tracker.recordNeg(found.length === 0, `${name}: ${textOf(found)}`);
}

/* Every line of a right form, changed by $1,000 and by $1. */
function changeEachLine(name: string, { input, lines }: Person): void {
  for (const line of Object.keys(lines).filter((each) => each !== "places")) {
    for (const change of [1000, 1]) {
      const wrong = { ...lines, [line]: lines[line] + change };
      expectClause(`${name} ${line} + ${change}`, checkPerson(input, wrong), clauseOf(line));
    }
  }
}

function changeOnPassingReturns(): void {
  const backdoor = passing.get("tcb-us-003/spouse");
  const disaster = passing.get("sorilea/taxpayer");
  const roth = passing.get("gabrelle/taxpayer");
  if (backdoor === undefined || disaster === undefined || roth === undefined) {
    tracker.recordNeg(false, "a sample return for the negative tests did not pass");
    return;
  }
  changeEachLine("tcb-us-003", backdoor);
  changeEachLine("sorilea", disaster);
  changeEachLine("gabrelle", roth);
  const ignored = { ...backdoor.input, yearEndValue: 0 };
  expectClause("year-end value input", checkPerson(ignored, backdoor.lines), "8606 line 6");
  const noDisaster = { ...disaster.input, disasterFromTraditional: 0 };
  expectClause("disaster input", checkPerson(noDisaster, disaster.lines), "8606 line 15b");
  const noBasis = { ...roth.input, rothContributions: 0 };
  expectClause("Roth basis input", checkPerson(noBasis, roth.lines), "8606 line 22");
  const { line16, line17, line18, ...noPartII } = backdoor.lines;
  expectClause("no Part II", checkPerson(backdoor.input, noPartII), "8606 Part II");
  const taxable = line16 - line17 === line18 ? line18 + backdoor.lines.line15c : 0;
  const wrong4b = checkLine4b([backdoor], 0, taxable + 1);
  expectClause("line 4b + 1", wrong4b, "1040 line 4b");
  expectAccepted("line 4b", checkLine4b([backdoor], 0, taxable));
}

const NOBODY: FactsInput = {
  ...Object.fromEntries(FACT_FIELDS.map((name) => [name, 0])),
  designation: ira.Designation.create_StatedNondeductible(big(0)),
  fiveYearPeriodOver: false,
};

/* Part I and II of a made-up person with old basis, from the ratio the person writes. */
function madeUpLines(at: Record<string, number>): Lines {
  const { basis, yearEnd, paid, converted, line10, places } = at;
  const share = (amount: number): number => Math.round((amount * line10) / 10 ** places);
  const line11 = share(converted);
  const line12 = share(paid);
  const partI = {
    ...{ line1: 0, line2: basis, line3: basis, line14: basis - line11 - line12 },
    ...{ line4: 0, line5: basis, line6: yearEnd, line7: paid, line8: converted },
    ...{ line9: yearEnd + paid + converted, places, line10, line11, line12 },
    ...{ line13: line11 + line12, line15a: paid - line12, line15b: 0, line15c: paid - line12 },
  };
  const partII = { line16: converted, line17: line11, line18: converted - line11 };
  return converted > 0 ? { ...partI, ...partII } : partI;
}

/* Line 10: "rounded to at least 3 places". The filer picks the places; the rounding is exact. */
function ratioTests(): void {
  const exact = { basis: 50_000, yearEnd: 500_000, paid: 0, converted: 500_000 };
  const input = {
    ...NOBODY,
    basisFromEarlierYears: cents(50_000),
    yearEndValue: cents(500_000),
    distributedFromTraditional: cents(500_000),
    convertedToRoth: cents(500_000),
  };
  const right = madeUpLines({ ...exact, line10: 50, places: 3 });
  expectAccepted("0.050 of $500,000", checkPerson(input, right));
  for (const line11 of [24_750, 25_250])
    expectClause(`line 11 of ${line11}`, checkPerson(input, { ...right, line11 }), "8606 line 11");
  const band = madeUpLines({ ...exact, line10: 505, places: 4 });
  expectClause("0.0505 for 0.05", checkPerson(input, band), "8606 line 10");

  const thirds = { basis: 7_000, yearEnd: 100_000, paid: 0, converted: 10_000 };
  const other = {
    ...input,
    basisFromEarlierYears: cents(7_000),
    yearEndValue: cents(100_000),
    distributedFromTraditional: cents(10_000),
    convertedToRoth: cents(10_000),
  };
  const written = [
    { line10: 64, places: 3 },
    { line10: 636, places: 4 },
    { line10: 6364, places: 5 },
    { line10: 63_636, places: 6 },
  ];
  for (const ratio of written)
    expectAccepted(
      `${ratio.places} places`,
      checkPerson(other, madeUpLines({ ...thirds, ...ratio })),
    );
  const cut = madeUpLines({ ...thirds, line10: 63, places: 3 });
  expectClause("cut, not rounded", checkPerson(other, cut), "8606 line 10");
  const two = madeUpLines({ ...thirds, line10: 6, places: 2 });
  expectClause("2 places", checkPerson(other, two), "8606 line 10 places");
}

/* $20,000 paid out, $10,000 of it for a disaster, ratio 0.2: $8,000 on line 15b, not $10,000. */
function disasterTest(): void {
  const input = {
    ...NOBODY,
    basisFromEarlierYears: cents(20_000),
    yearEndValue: cents(80_000),
    distributedFromTraditional: cents(20_000),
    disasterFromTraditional: 10_000,
  };
  const amounts = { basis: 20_000, yearEnd: 80_000, paid: 20_000, converted: 0 };
  const lines = madeUpLines({ ...amounts, line10: 200, places: 3 });
  const right = { ...lines, line15b: 8_000, line15c: 8_000 };
  expectAccepted("disaster share", checkPerson(input, right));
  const smaller = { ...lines, line15b: 10_000, line15c: 6_000 };
  expectClause("disaster minimum", checkPerson(input, smaller), "8606 line 15b");
}

/* Lines 24 to 25c, which no scenario reaches: $17,000 out, $5,000 contributed, $4,000 converted. */
function rothEarningsTest(): void {
  const input = {
    ...NOBODY,
    distributedFromRoth: cents(17_000),
    rothContributions: cents(5_000),
    rothConversionsBefore2025: cents(4_000),
    disasterFromRoth: 5_100,
    rothRepaid: cents(1_000),
  };
  const lines = {
    ...{ line19: 17_000, line20: 0, line21: 17_000, line22: 5_000, line23: 12_000 },
    ...{ line24: 4_000, line25a: 8_000, line25b: 2_400, line25c: 4_600 },
  };
  expectAccepted("Roth earnings", checkPerson(input, lines));
  changeEachLine("Roth earnings", { owner: "taxpayer", input, lines });
  const home = { ...input, firstHomeCosts: cents(12_000), firstHomeInEarlierYears: cents(3_000) };
  expectClause(
    "5-year period open",
    checkPerson(home, { ...lines, line20: 7_000 }),
    "8606 line 20",
  );
}

/* A form with Part I that the module must accept, and the same form with one line of the engine's. */
function repaymentTests(): void {
  // Example 1 of the Line 15c Worksheet with $20,000 of basis, in an account of $100,000.
  const example = {
    ...NOBODY,
    basisFromEarlierYears: cents(20_000),
    distributedFromTraditional: cents(12_500),
    repayable: cents(5_000),
  };
  const amounts = { basis: 20_000, yearEnd: 87_500, paid: 12_500, converted: 0 };
  const lines = madeUpLines({ ...amounts, line10: 200, places: 3 });
  const toIra = {
    ...example,
    yearEndValue: cents(90_500),
    repaidIn2025: cents(3_000),
    repaidToIra: cents(3_000),
  };
  const share = { ...lines, line15c: 7_600, line14: 18_100 };
  expectAccepted("repaid to an IRA", checkPerson(toIra, share));
  const worksheet = checkPerson(toIra, { ...lines, line15c: 7_000, line14: 17_500 });
  expectClause("repaid to an IRA, income first", worksheet, "8606 line 15c");
  expectClause("repaid to an IRA, basis lost", worksheet, "8606 line 14");
  const rolled = { ...example, yearEndValue: cents(90_500), rolledOver: cents(3_000) };
  const less = madeUpLines({ ...amounts, yearEnd: 90_500, paid: 9_500, line10: 200, places: 3 });
  expectAccepted("the same, rolled over", checkPerson(rolled, less));
  tracker.recordNeg(
    less.line15c === share.line15c && less.line14 === share.line14,
    "rolled over and repaid give different tax or basis",
  );

  /*
   * $10,000 paid out for two adoptions, $2,000 of it basis. All of it goes to a 401(k), which § 72(t)(2)(H)(v)(II)
   * does not allow: nothing is repaid, $8,000 is income, and the $2,000 of basis is used.
   */
  const adoptions = {
    ...example,
    distributedFromTraditional: cents(10_000),
    yearEndValue: cents(90_000),
    repayable: cents(10_000),
  };
  const none = madeUpLines({
    ...{ basis: 20_000, yearEnd: 90_000, paid: 10_000, converted: 0 },
    ...{ line10: 200, places: 3 },
  });
  expectAccepted("not repaid", checkPerson(adoptions, { ...none, line15c: 8_000, line14: 18_000 }));
  const phantom = checkPerson(adoptions, { ...none, line15c: 0, line14: 20_000 });
  expectClause("repaid to a 401(k), no income", phantom, "8606 line 15c");
  expectClause("repaid to a 401(k), basis comes back", phantom, "8606 line 14");

  // All repaid in 2025: "you do not need to file", and a person may still file.
  const all = {
    ...example,
    distributedFromTraditional: cents(5_000),
    yearEndValue: cents(100_000),
    repaidIn2025: cents(5_000),
    repaidToIra: cents(5_000),
  };
  const whole = { basis: 20_000, yearEnd: 95_000, paid: 5_000, converted: 0 };
  const filed = madeUpLines({ ...whole, line10: 200, places: 3 });
  expectAccepted("all repaid, no form", checkPerson(all, {}));
  expectAccepted("all repaid, form", checkPerson(all, { ...filed, line15c: 0, line14: 20_000 }));
}

/* Facts that cannot be true: each is on a form that agrees with it line by line. */
function invalidFactTests(): void {
  // A Roth IRA paid $17,000, all of it regular contributions, and $18,000 is repaid.
  const roth = {
    ...NOBODY,
    distributedFromRoth: cents(17_000),
    rothContributions: cents(17_000),
    rothRepaid: cents(18_000),
  };
  const rothLines = {
    ...{ line19: 17_000, line20: 0, line21: 17_000, line22: 17_000, line23: 0 },
    ...{ line24: 0, line25a: 0, line25b: 0, line25c: 0 },
  };
  expectClause("Roth: more repaid than paid out", checkPerson(roth, rothLines), "facts");
  const enough = { ...roth, rothRepaid: cents(17_000) };
  expectAccepted("Roth: all repaid", checkPerson(enough, rothLines));
  // $5,000 was paid out, and the facts say that $6,000 of it may be repaid.
  const more = {
    ...NOBODY,
    distributedFromTraditional: cents(5_000),
    yearEndValue: cents(50_000),
    repayable: cents(6_000),
  };
  expectClause("more may be repaid than was paid out", checkPerson(more, {}), "facts");
  const line4b = checks.Check__IRC__408__Line4b(
    dafny._dafny.Seq.of(ira.Person.create_Person(factsOf(more), big(3))),
    big(0),
    big(5_000),
  );
  tracker.recordNeg(line4b.length === 1, "line 4b on facts that are not valid");
}

/* What the form must show in the made cases where the engine files none. */
function basisThatLeavesTests(): void {
  const amy = {
    ...NOBODY,
    basisFromEarlierYears: cents(10_000),
    yearEndValue: cents(5_000),
    distributedFromTraditional: cents(25_000),
    paidToCharity: cents(25_000),
  };
  const kept = { basis: 10_000, yearEnd: 5_000, paid: 5_000, converted: 0 };
  const amyLines = madeUpLines({ ...kept, line10: 1000, places: 3 });
  expectAccepted("charity takes income first", checkPerson(amy, amyLines));
  const savings = {
    ...NOBODY,
    basisFromEarlierYears: cents(3_000),
    yearEndValue: cents(700),
    distributedFromTraditional: cents(4_300),
    paidToHealthSavings: cents(4_300),
  };
  const left = { basis: 3_000, yearEnd: 700, paid: 2_300, converted: 0 };
  const savingsLines = madeUpLines({ ...left, line10: 1000, places: 3 });
  expectAccepted("health savings takes income first", checkPerson(savings, savingsLines));
  expectClause("basis of $3,000 for $700", checkPerson(savings, {}), "8606 Part I");
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  changeOnPassingReturns();
  ratioTests();
  disasterTest();
  rothEarningsTest();
  repaymentTests();
  invalidFactTests();
  basisThatLeavesTests();
  console.log(`2025 scenarios: ${counts.scenarios}`);
  console.log(`With no IRA fact, and no Form 8606: ${counts.noIra}`);
  console.log(`Persons with a Form 8606, every line checked: ${counts.forms}`);
  console.log(`Persons with an IRA fact and rightly no form: ${counts.noForm}`);
  console.log(`Returns with Form 1040 line 4b checked: ${counts.line4b}`);
  console.log("Checked persons that reach each rule:");
  for (const [rule, count] of reached) console.log(`  ${String(count).padStart(4)}  ${rule}`);
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  await runMadeCases(scenarios);
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-408");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
