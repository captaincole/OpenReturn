/*
 * IRC §§ 62(a)(2)(D), 219 and 221: checks Schedule 1 lines 11 (educator expenses), 20 (the IRA
 * deduction), 21 (student loan interest) and 24f (section 501(c)(18) plans) of each 2025 scenario with
 * the module IRC_062_Adjustments compiled to JavaScript.
 *
 *   npx tsx formal/dafny/irs/sweeps/sweep062.ts
 *
 * Where each field of `Facts` comes from:
 *   - Scenario facts and decisions: filingStatus, livedApartAllYear, claimedAsDependent, each person's
 *     educatorExpenses, attained50 (the date of birth), activeParticipant (Form W-2 box 13, or an own plan),
 *     traditionalContributions, designatedNondeductible, rothContributions, earlierExcess,
 *     planContributions, payFromPlanEmployer, wages, deferredPay, wagesExcludedFromIncome, combatPay,
 *     ownPlanDeduction, studentLoanInterest, samoaIncome and puertoRicoIncome.
 *   - Engine amounts, because another section computes them. No module checks them, except where one is
 *     named:
 *       totalIncome: Form 1040 line 9 (§ 61).
 *       otherAdjustments: Schedule 1 lines 12 to 19a, 23 and 25, less line 24f (§ 62(a)).
 *       alimonyUnderOldAgreement: Schedule 1 line 2a (the former § 71).
 *       businessProfit, scheduleSEEarnings, selfEmploymentTaxDeduction: each person's Schedule SE lines 3,
 *       6 and 13 (§§ 1402 and 164(f)).
 *       earlierExcessTakenOut: Form 5329 lines 11 and 12 (IRC_072t_4973_RetirementPenalties).
 *       savingsBondInterestExcluded: Form 8815 line 14 (§ 135).
 *       adoptionBenefitsExcluded: Form 8839 line 30 (§ 137).
 *       foreignEarnedIncome, foreignHousingDeduction: Schedule 1 lines 8d and 24j (IRC_911_ForeignEarnedIncome).
 *       Line 8d is after the denied deductions, so deductionsDenied is 0 here. The engine reports a gap on
 *       lines 20 and 21 of every return with Form 2555, so no checked line depends on it.
 *   - Constants, because the engine asks no question: graduateStudyPay and interestPaidFromTuitionProgram
 *     are 0. The spouse of a separate filer has no plan at work; when that answer would change line 20, the
 *     engine reports a gap, and the run requires it.
 *
 * What is checked (`ReturnSnapshot`) comes from the engine's lines. A line that the engine reports as a gap is
 * not checked, and the run lists it. Few scenarios reach a limit, so the run also figures made-up returns
 * through the engine, and compares the engine's own functions with the module at every income of each range.
 *
 * Known differences between the engine and the law are listed in KNOWN_DIFFERENCES. Each run prints them with
 * both amounts. They do not count as passed. An amount that changes, a difference that goes away, and any
 * other difference fail.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import factsMod, { type W2FactValue } from "../../../../engine/src/facts/index.js";
import adjustmentsMod from "../../../../engine/src/federal/schedule-1/adjustments.js";
import coreMod from "../../../../engine/src/federal/schedule-1/adjustmentsCore.js";
import iraMod from "../../../../engine/src/federal/schedule-1/iraDeduction.js";
import loanMod from "../../../../engine/src/federal/schedule-1/studentLoanInterest.js";
import moneyMod from "../../../../engine/src/money.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId, SweepTracker } from "../../scripts/sweepHelpers.js";
import { puertoRicoIncome, samoaIncome } from "./excludedIncome.js";

const {
  isW2FactKey,
  readSaversCreditFact,
  readTaxFavoredAccountsFact,
  readTraditionalIraFact,
  studentLoanInterestForms,
  ADJUSTMENT_KEYS,
  EDUCATOR_EXPENSE_KEYS,
  OTHER_INCOME_KEYS,
  SPOUSE_KEYS,
  STUDENT_LOAN_KEYS,
} = factsMod as typeof import("../../../../engine/src/facts/index.js");
const { educatorExpensesAfterExclusion } =
  adjustmentsMod as typeof import("../../../../engine/src/federal/schedule-1/adjustments.js");
const { iraDeduction } =
  iraMod as typeof import("../../../../engine/src/federal/schedule-1/iraDeduction.js");
const { studentLoanInterestDeduction } =
  loanMod as typeof import("../../../../engine/src/federal/schedule-1/studentLoanInterest.js");
const { studentLoanInterestWholeDollars } =
  coreMod as typeof import("../../../../engine/src/federal/schedule-1/adjustmentsCore.js");
const { roundDollars } = moneyMod as typeof import("../../../../engine/src/money.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
type FactRow = Scenario["facts"][number];
type Owner = "taxpayer" | "spouse";

const TAX_YEAR = 2025;

/*
 * A scenario can leave a form out of its list. The run adds the forms that this check reads, so that a line
 * is blank only when the return does not have it.
 */
const FORMS_READ = ["schedule-1", "schedule-se", "form-5329", "form-8815", "form-8839"];
const evaluate = (scenario: Scenario): Promise<Evaluated> =>
  evaluateScenarioForms(scenario, [
    ...new Set([...scenario.forms.map((form) => form.formId), "form-1040", ...FORMS_READ]),
  ]);

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const { M, T, BigNumber } = vm.runInNewContext(
  `${readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8")}
  ;({ M: IRC__062__Adjustments, T: TaxCore, BigNumber })`,
  { require: createRequire(resolve(here, "../../../package.json")), console, process, Buffer },
);

function int(value: number): unknown {
  if (!Number.isInteger(value)) throw new Error(`${value} is not a whole number`);
  return new BigNumber(value);
}

function cents(dollars: number): unknown {
  const amount = Math.round(dollars * 100);
  if (Math.abs(amount - dollars * 100) > 1e-6)
    throw new Error(`${dollars} is not a whole number of cents`);
  return int(amount);
}

/* === Facts and lines, first as plain values in dollars, then as the module's datatypes === */

const PAY_IN_CENTS = [
  "wages",
  "deferredPay",
  "wagesExcludedFromIncome",
  "combatPay",
  "graduateStudyPay",
] as const;
const PAY_IN_DOLLARS = [
  "alimonyUnderOldAgreement",
  "businessProfit",
  "scheduleSEEarnings",
  "selfEmploymentTaxDeduction",
  "ownPlanDeduction",
] as const;
type Pay = Record<(typeof PAY_IN_CENTS)[number] | (typeof PAY_IN_DOLLARS)[number], number>;

const CONTRIBUTIONS = [
  "traditionalContributions",
  "designatedNondeductible",
  "rothContributions",
  "earlierExcess",
  "earlierExcessTakenOut",
  "planContributions",
  "payFromPlanEmployer",
] as const;
interface Person extends Pay, Record<(typeof CONTRIBUTIONS)[number], number> {
  educatorExpenses: number;
  attained50: boolean;
  activeParticipant: boolean;
}

type Status = "Single" | "MFJ" | "MFS" | "HOH" | "QSS";
interface Exclusion {
  excluded: number;
  denied: number;
}

interface ReturnFacts {
  taxYear: number;
  filingStatus: Status;
  livedApartAllYear: boolean;
  taxpayer: Person;
  /* Only on a joint return. */
  spouse?: Person;
  spouseActive: boolean;
  totalIncome: number;
  otherAdjustments: number;
  savingsBondInterestExcluded: number;
  adoptionBenefitsExcluded: number;
  foreignEarnedIncome: Exclusion;
  foreignHousingDeduction: number;
  samoaIncome: Exclusion;
  puertoRicoIncome: Exclusion;
  claimedAsDependent: boolean;
  studentLoanInterest: number;
  interestPaidFromTuitionProgram: number;
}

const LINES = ["11", "20", "21", "24f"] as const;
type LineName = (typeof LINES)[number];
/* Undefined: the engine reports a gap, so there is no amount to check. */
type Lines = Record<LineName, number | undefined>;

const personOf = (person: Person): unknown =>
  M.Person.create_Person(
    cents(person.educatorExpenses),
    person.attained50,
    person.activeParticipant,
    M.Compensation.create_Compensation(
      ...PAY_IN_CENTS.map((name) => cents(person[name])),
      ...PAY_IN_DOLLARS.map((name) => int(person[name])),
    ),
    ...CONTRIBUTIONS.map((name) => cents(person[name])),
  );

const excludedOf = ({ excluded, denied }: Exclusion): unknown =>
  M.Excluded.create_Excluded(int(excluded), int(denied));

const factsOf = (facts: ReturnFacts): unknown =>
  M.Facts.create_Facts(
    int(facts.taxYear),
    T.FilingStatus[`create_${facts.filingStatus}`](),
    facts.livedApartAllYear,
    personOf(facts.taxpayer),
    facts.spouse === undefined
      ? M.Spouse.create_NotOnTheReturn(facts.spouseActive)
      : M.Spouse.create_OnTheReturn(personOf(facts.spouse)),
    int(facts.totalIncome),
    int(facts.otherAdjustments),
    int(facts.savingsBondInterestExcluded),
    int(facts.adoptionBenefitsExcluded),
    excludedOf(facts.foreignEarnedIncome),
    int(facts.foreignHousingDeduction),
    excludedOf(facts.samoaIncome),
    excludedOf(facts.puertoRicoIncome),
    facts.claimedAsDependent,
    cents(facts.studentLoanInterest),
    cents(facts.interestPaidFromTuitionProgram),
  );

const linesOf = (lines: Lines): unknown =>
  M.ReturnSnapshot.create_ReturnSnapshot(
    ...LINES.map((name) => {
      const amount = lines[name];
      return amount === undefined ? M.Line.create_NotFigured() : M.Line.create_Amount(int(amount));
    }),
  );

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

function check(facts: ReturnFacts, lines: Lines): Violation[] {
  const found = M.__default.Check__IRC__062(factsOf(facts), linesOf(lines));
  return Array.from({ length: found.length }, (_, index) => ({
    clause: found[index].dtor_clause.toVerbatimString(false),
    law: found[index].dtor_expected.toNumber(),
    engine: found[index].dtor_actual.toNumber(),
  }));
}

const textOf = (found: Violation[]): string =>
  found.map(({ clause, law, engine }) => `${clause}: law ${law}, return ${engine}`).join("; ");

/* The amounts of the law: what the module expects of a return with other amounts. */
function amountsOf(facts: ReturnFacts): Record<LineName, number> {
  const impossible = { "11": -1, "20": -1, "21": -1, "24f": -1 };
  const found = new Map(check(facts, impossible).map(({ clause, law }) => [clause, law]));
  return Object.fromEntries(
    LINES.map((name) => [name, found.get(clauseOf(name)) ?? Number.NaN]),
  ) as Record<LineName, number>;
}

const clauseOf = (line: LineName): string => `Schedule 1 line ${line}`;

/* === The engine's lines === */

interface FieldResult {
  ok: boolean;
  value?: unknown;
  unsupported?: boolean;
  behindGap?: unknown;
  reason?: string;
}

function readerOf(result: Evaluated) {
  const fields = new Map(
    [...result.forms.values()].flatMap((form) =>
      form.fields.map((field) => [field.fieldId, field.result as FieldResult | undefined] as const),
    ),
  );
  const amount = (id: string): number | undefined => {
    assertCatalogFieldId(id);
    const found = fields.get(id);
    return found?.ok && typeof found.value === "number" ? found.value : undefined;
  };
  const gap = (id: string): string | undefined => {
    const found = fields.get(id);
    if (found === undefined || found.ok) return undefined;
    if (found.unsupported !== true && found.behindGap === undefined) return undefined;
    return found.reason ?? "no reason";
  };
  const orZero = (id: string): number => amount(id) ?? 0;
  return { amount, gap, orZero };
}
type Reader = ReturnType<typeof readerOf>;

const LINE_IDS: Record<LineName, string> = {
  "11": "schedule-1.1.line.11",
  "20": "schedule-1.1.line.20",
  "21": "schedule-1.1.line.21",
  "24f": "schedule-1.1.line.24f",
};
const OTHER_ADJUSTMENTS = ["12", "13", "14", "15", "16", "17", "18", "19a", "23", "25"];
const TOTAL_INCOME = "form-1040.line.9";

/* A blank line is 0, and a line with a gap has no amount. */
const readLines = (reader: Reader): Lines =>
  Object.fromEntries(
    LINES.map((name) => {
      const id = LINE_IDS[name];
      return [name, reader.gap(id) === undefined ? reader.orZero(id) : undefined];
    }),
  ) as Lines;

/* === The facts of one return === */

const STATUSES: Record<string, Status> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

const total = (amounts: number[]): number => amounts.reduce((sum, amount) => sum + amount, 0);
/* A sum of cents without the noise of binary fractions. */
const money = (amounts: number[]): number => Math.round(total(amounts) * 100) / 100;

const w2sOf = (rows: FactRow[], owner: Owner): W2FactValue[] =>
  rows
    .filter((row) => row.category === "wages" && isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => (w2.owner ?? "taxpayer") === owner);

const box12 = (w2s: W2FactValue[], code: string): number =>
  money(
    w2s
      .flatMap((w2) => w2.box12 ?? [])
      .filter((entry) => entry.code === code)
      .map((entry) => entry.amount),
  );

/* § 219(b)(5)(B): 50 before the close of the year. */
function isFifty(dateOfBirth: unknown): boolean {
  const year = Number(/\d{4}/.exec(String(dateOfBirth ?? ""))?.[0]);
  return TAX_YEAR - year >= 50;
}

type ByKey = ReadonlyMap<string, unknown>;
const amountFact = (byKey: ByKey, key: string): number => {
  const value = byKey.get(key);
  return typeof value === "number" ? value : 0;
};

function payOf(
  rows: FactRow[],
  byKey: ByKey,
  result: Evaluated,
  reader: Reader,
  owner: Owner,
): Pay {
  const w2s = w2sOf(rows, owner);
  const first = owner === "taxpayer";
  const business = (result.filingInfo.scheduleSEPeople ?? []).find((one) => one.owner === owner);
  const line13 = business?.files === true ? business.lines["0.line.13"] : 0;
  if (line13 !== undefined && typeof line13 !== "number")
    throw new Error("Schedule SE line 13 is a gap");
  const boxEleven = money([...w2s.map((w2) => w2.box11 ?? 0), box12(w2s, "Z")]);
  const pensionInBox1 = first
    ? amountFact(byKey, OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1)
    : 0;
  return {
    wages: money(w2s.map((w2) => w2.box1)),
    deferredPay: Math.max(boxEleven, pensionInBox1),
    wagesExcludedFromIncome: first
      ? amountFact(byKey, OTHER_INCOME_KEYS.medicaidWaiverInW2Box1)
      : 0,
    combatPay: box12(w2s, "Q"),
    graduateStudyPay: 0,
    alimonyUnderOldAgreement: first ? reader.orZero("schedule-1.0.line.2a") : 0,
    businessProfit: Math.round(business?.line3 ?? 0),
    scheduleSEEarnings: Math.round(business?.line6 ?? 0),
    selfEmploymentTaxDeduction: line13 ?? 0,
    ownPlanDeduction: first ? reader.orZero("schedule-1.1.line.16") : 0,
  };
}

const TAKEN_OUT = [
  "form-5329.0.line.11_traditional_ira_distributions_in_income",
  "form-5329.0.line.12_traditional_ira_prior_excess_distributions",
];

function personFrom(
  rows: FactRow[],
  byKey: ByKey,
  result: Evaluated,
  reader: Reader,
  owner: Owner,
): Person {
  const w2s = w2sOf(rows, owner);
  const ira = readTraditionalIraFact(byKey, owner) ?? {};
  const accounts = readTaxFavoredAccountsFact(byKey, owner) ?? {};
  const withCodeH = w2s.filter((w2) => (w2.box12 ?? []).some((entry) => entry.code === "H"));
  const ownPlan =
    owner === "taxpayer" && amountFact(byKey, ADJUSTMENT_KEYS.selfEmployedPlanDeduction) > 0;
  const earlierExcess = accounts.traditionalIraPriorExcess ?? 0;
  if (owner === "spouse" && earlierExcess > 0)
    throw new Error("The spouse's Form 5329 is not read here");
  return {
    ...payOf(rows, byKey, result, reader, owner),
    educatorExpenses: amountFact(byKey, EDUCATOR_EXPENSE_KEYS[owner]),
    attained50: isFifty(byKey.get(owner === "taxpayer" ? "identity.dob" : SPOUSE_KEYS.dob)),
    activeParticipant: ownPlan || w2s.some((w2) => w2.box13?.retirementPlan === true),
    /* With no `contributions` the fact states only the nondeductible part. */
    traditionalContributions: ira.contributions ?? ira.nondeductibleContributions ?? 0,
    designatedNondeductible: ira.nondeductibleContributions ?? 0,
    rothContributions:
      accounts.rothIraContributions ??
      readSaversCreditFact(byKey, owner)?.rothIraContributions ??
      0,
    earlierExcess,
    earlierExcessTakenOut: earlierExcess > 0 ? total(TAKEN_OUT.map(reader.orZero)) : 0,
    planContributions: box12(withCodeH, "H"),
    payFromPlanEmployer: money(withCodeH.map((w2) => w2.box1)),
  };
}

const NOTHING: Exclusion = { excluded: 0, denied: 0 };

function readFacts(scenario: Scenario, result: Evaluated, reader: Reader): ReturnFacts {
  const rows = scenario.facts;
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const status = STATUSES[result.filingInfo.filingStatus ?? ""];
  if (status === undefined) throw new Error("The filing status is not known");
  const { orZero } = reader;
  const adjustments = OTHER_ADJUSTMENTS.map((line) => orZero(`schedule-1.1.line.${line}`));
  const person = (owner: Owner) => personFrom(rows, byKey, result, reader, owner);
  return {
    taxYear: scenario.taxYear,
    filingStatus: status,
    livedApartAllYear: byKey.get(SPOUSE_KEYS.livedApartAllYear) === true,
    taxpayer: person("taxpayer"),
    spouse: status === "MFJ" ? person("spouse") : undefined,
    spouseActive: false,
    totalIncome: orZero(TOTAL_INCOME),
    otherAdjustments: total(adjustments) - orZero(LINE_IDS["24f"]),
    savingsBondInterestExcluded: orZero("form-8815.0.line.14_excludable_bond_interest"),
    adoptionBenefitsExcluded: orZero("form-8839.1.line.30_total_excluded_benefits"),
    foreignEarnedIncome: { excluded: Math.abs(orZero("schedule-1.0.line.8d")), denied: 0 },
    foreignHousingDeduction: orZero("schedule-1.1.line.24j"),
    samoaIncome: samoaIncome(rows) ?? NOTHING,
    puertoRicoIncome: puertoRicoIncome(rows) ?? NOTHING,
    claimedAsDependent: byKey.get(STUDENT_LOAN_KEYS.claimedAsDependent) === true,
    studentLoanInterest: money(studentLoanInterestForms(rows).map((form) => form.box1)),
    interestPaidFromTuitionProgram: 0,
  };
}

/* === Which rules a return reaches === */

const people = ({ taxpayer, spouse }: ReturnFacts): Person[] =>
  spouse === undefined ? [taxpayer] : [taxpayer, spouse];
const contributes = (facts: ReturnFacts, more: (person: Person) => boolean): boolean =>
  people(facts).some((person) => person.traditionalContributions > 0 && more(person));

type Reached = (facts: ReturnFacts, lines: Lines, law: Record<LineName, number>) => boolean;
const RULES: ReadonlyArray<[rule: string, reached: Reached]> = [
  ["62(a)(2)(D): educator expenses", (_facts, _lines, law) => law["11"] > 0],
  [
    "62(a)(2)(D): the $300 binds",
    (facts) => people(facts).some((person) => person.educatorExpenses > 300),
  ],
  [
    "62(d)(2): with excluded savings bond interest",
    (facts, _lines, law) => law["11"] > 0 && facts.savingsBondInterestExcluded > 0,
  ],
  ["219(a): an IRA deduction", (_facts, _lines, law) => law["20"] > 0],
  [
    "219(b)(5): the dollar limit is reached",
    (facts) =>
      contributes(
        facts,
        (person) => person.traditionalContributions >= (person.attained50 ? 8000 : 7000),
      ),
  ],
  ["219(b)(5)(B): 50 or older", (facts) => contributes(facts, (person) => person.attained50)],
  [
    "219(b)(1)(B): the compensation binds",
    (facts, lines) =>
      lines["20"] !== undefined &&
      contributes(
        facts,
        (person) => person.wages + person.businessProfit < person.traditionalContributions,
      ),
  ],
  ["219(f)(1): a business", (facts) => contributes(facts, (person) => person.businessProfit > 0)],
  [
    "219F1-OLD-ALIMONY",
    (facts) => contributes(facts, (person) => person.alimonyUnderOldAgreement > 0),
  ],
  [
    "219(f)(6): an excess of an earlier year",
    (facts) => contributes(facts, (person) => person.earlierExcess > 0),
  ],
  [
    "219(g): a person with a plan at work",
    (facts) => contributes(facts, (person) => person.activeParticipant),
  ],
  [
    "219(g)(2): income inside the range",
    (facts, lines, law) =>
      contributes(facts, (person) => person.activeParticipant && !person.attained50) &&
      lines["20"] !== undefined &&
      law["20"] > 0 &&
      law["20"] < 7000 &&
      facts.totalIncome > 79_000,
  ],
  [
    "219(g)(4): separate returns, apart all year",
    (facts) =>
      facts.filingStatus === "MFS" &&
      facts.livedApartAllYear &&
      contributes(facts, (person) => person.activeParticipant),
  ],
  [
    "219G-SURVIVING-SPOUSE",
    (facts) =>
      facts.filingStatus === "QSS" && contributes(facts, (person) => person.activeParticipant),
  ],
  ["219(b)(3): a section 501(c)(18) plan", (_facts, _lines, law) => law["24f"] > 0],
  ["221(a): student loan interest", (_facts, _lines, law) => law["21"] > 0],
  ["221(b)(1): the $2,500 binds", (facts) => facts.studentLoanInterest > 2500],
  [
    "221(b)(2): income inside the range",
    (facts, _lines, law) =>
      law["21"] > 0 && law["21"] < Math.floor(Math.min(2500, facts.studentLoanInterest)),
  ],
  [
    "221(b)(2)(C): excluded income is added back",
    (facts, _lines, law) =>
      law["21"] > 0 && facts.samoaIncome.excluded + facts.puertoRicoIncome.excluded > 0,
  ],
];
const reached = new Map<string, string[]>(RULES.map(([rule]) => [rule, []]));

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { scenarios: 0, returns: 0, lines: 0, amounts: 0 };
interface Checked {
  facts: ReturnFacts;
  lines: Lines;
}
const passing = new Map<string, Checked>();

const NOBODY: Person = {
  ...(Object.fromEntries(
    [...PAY_IN_CENTS, ...PAY_IN_DOLLARS, ...CONTRIBUTIONS].map((name) => [name, 0]),
  ) as Pay & Record<(typeof CONTRIBUTIONS)[number], number>),
  educatorExpenses: 0,
  attained50: false,
  activeParticipant: false,
};

/*
 * A line that needs an answer the run does not have must be a gap in the engine too: a blank total income,
 * and the plan of the spouse of a separate filer.
 */
function unknownInputs(facts: ReturnFacts, lines: Lines, reader: Reader): string[] {
  const { taxpayer } = facts;
  const ira = lines["20"] !== undefined && contributes(facts, () => true);
  const covered = people(facts).some((person) => person.activeParticipant);
  const loan = lines["21"] !== undefined && facts.studentLoanInterest > 0;
  const noIncome = reader.amount(TOTAL_INCOME) === undefined;
  const separate = facts.filingStatus === "MFS" && !facts.livedApartAllYear;
  return [
    ...(noIncome && ((ira && covered) || loan) ? ["Form 1040 line 9 is blank"] : []),
    ...(ira && separate && !taxpayer.activeParticipant
      ? ["the plan of a separate filer's spouse is not known, and line 20 has an amount"]
      : []),
  ];
}

interface KnownDifference {
  why: string;
  lines: Partial<Record<LineName, [law: number, engine: number]>>;
}
const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "Medicaid waiver": {
    why: "§ 219(b)(1)(B) counts the compensation includible in gross income. $2,500 of the $6,000 in box 1 is excluded (Schedule 1 line 8s), and the engine counts it (schedule-1/answers.ts iraCompensationOf)",
    lines: { "20": [3_500, 6_000] },
  },
  "a profit of 7500": {
    why: "219F1-SELF-EMPLOYMENT-EARNINGS: $7,500 less $530 of deductible tax. The engine starts from Schedule SE line 6, $6,926 (schedule-1/answerBindings.ts line20)",
    lines: { "20": [6_970, 6_396] },
  },
  "a profit of 8300 at 50": {
    why: "the same, $8,300 less $586",
    lines: { "20": [7_714, 7_079] },
  },
  "code H and an IRA": {
    why: "219B1-PLAN-CONTRIBUTIONS: $1,000 to a section 501(c)(18) plan leaves $6,000 of the $7,000. The engine does not lower the limit",
    lines: { "20": [6_000, 7_000] },
  },
  "code H inside the range": {
    why: "219G3A-WORKSHEET-1-1: the income is $84,000, before the deduction on line 24f, so the limit is $3,500; the engine takes $83,000 and $4,200. Then 219B1-PLAN-CONTRIBUTIONS takes off the $1,000",
    lines: { "20": [2_500, 4_200] },
  },
  "earlier excess, a Roth IRA and a plan": {
    why: "219F6-PHASED-OUT-LIMIT (OPEN): the limit is $3,500, and $1,000 and $2,000 were contributed, so $500 of the earlier excess counts. The engine takes the room of Form 5329 line 10, $4,000",
    lines: { "20": [1_500, 3_500] },
  },
  "loan, 85003": {
    why: "§ 6102(c): $2,499.50 goes to $2,500. The engine rounds the reduction of $0.50 to $1 first (schedule-1/adjustmentsCore.ts studentLoanInterestWholeDollars); with cents in the interest it rounds once, at the end",
    lines: { "21": [2_500, 2_499] },
  },
  "loan, 799.99": {
    why: "the exact amount is $798.4966, so $798. The engine rounds it to $798.50 first and then up (money.ts roundDollars)",
    lines: { "21": [798, 799] },
  },
  "loan and Puerto Rico": {
    why: "§ 221(b)(2)(C)(i): the $10,000 that § 933 excludes is added back, so the income is $90,000. The engine adds back American Samoa's income only (schedule-1/studentLoanInterest.ts line21); Pub. 970, Worksheet 4-1, line 7 has Puerto Rico's",
    lines: { "21": [1_667, 2_500] },
  },
};
const met = new Set<string>();

function settleKnown(name: string, known: KnownDifference, found: Violation[]): void {
  met.add(name);
  console.log(`KNOWN DIFFERENCE ${name}: ${textOf(found)}. ${known.why}.`);
  const expected = Object.entries(known.lines).map(
    ([line, [law, engine]]) => `${clauseOf(line as LineName)}: law ${law}, return ${engine}`,
  );
  if (
    expected.sort().join("; ") !==
    found
      .map((each) => textOf([each]))
      .sort()
      .join("; ")
  )
    tracker.recordFail(
      `${name}: the known difference is ${expected.join("; ")}, found ${textOf(found)}`,
    );
}

async function sweepScenario(scenario: Scenario, made = false): Promise<Checked | undefined> {
  const result = await evaluate(scenario);
  if (result.filingInfo.filingStatus === undefined) {
    leftOut.push(`${scenario.name}: the scenario states no filing status`);
    return undefined;
  }
  const reader = readerOf(result);
  const lines = readLines(reader);
  const facts = readFacts(scenario, result, reader);
  const { name } = scenario;
  if (!M.__default.ValidFacts(factsOf(facts)))
    tracker.recordFail(`${name}: the facts are not valid`);
  for (const problem of unknownInputs(facts, lines, reader))
    tracker.recordFail(`${name}: ${problem}`);
  const found = check(facts, lines);
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, found);
  else if (found.length > 0) tracker.recordFail(`${name}: ${textOf(found)}`);
  else if (!made) {
    tracker.recordPass();
    passing.set(name, { facts, lines });
  }
  if (!made) countReturn(name, facts, lines, reader);
  return { facts, lines };
}

function countReturn(name: string, facts: ReturnFacts, lines: Lines, reader: Reader): void {
  const law = amountsOf(facts);
  counts.returns += 1;
  for (const line of LINES) {
    const gap = reader.gap(LINE_IDS[line]);
    if (gap !== undefined) leftOut.push(`${name} line ${line}: engine gap: ${gap.slice(0, 160)}`);
    else counts.lines += 1;
    if ((lines[line] ?? 0) > 0) counts.amounts += 1;
  }
  for (const [rule, isReached] of RULES)
    if (isReached(facts, lines, law)) reached.get(rule)?.push(name);
}

/* === Made-up returns, through the engine === */

type NewFact = [category: string, key: string, value: unknown];
interface MadeReturn {
  name: string;
  status: string;
  facts: NewFact[];
  /* The scenario to start from: its identity facts, or with `keep` all of its facts. */
  base?: string;
  keep?: boolean;
}

const wages = (
  box1: number,
  more: Partial<W2FactValue> = {},
  owner: Owner = "taxpayer",
): NewFact => [
  "wages",
  `employer.made-up-${owner}`,
  {
    owner,
    employerName: "Made-up Employer",
    employerEin: "00-0000062",
    employerAddress: { line1: "1 Main Street", city: "Reno", state: "NV", zip: "89501" },
    box1,
    box2: 0,
    box3: box1,
    box4: 0,
    box5: box1,
    box6: 0,
    ...more,
  },
];
const covered = { box13: { retirementPlan: true } };
const gives = (contributions: number, more: Record<string, number> = {}): NewFact => [
  "retirement",
  "retirement.traditional_ira.taxpayer",
  { contributions, ...more },
];
const born = (year: number): NewFact => ["identity", "identity.dob", `06/15/${year}`];
const interest = (box1: number): NewFact[] => [
  ["education", "lender.made-up.student_loan_interest", { lenderName: "Made-up Lender", box1 }],
  ["education", STUDENT_LOAN_KEYS.claimedAsDependent, false],
];
const educator = (owner: Owner, amount: number): NewFact => [
  "other",
  EDUCATOR_EXPENSE_KEYS[owner],
  amount,
];
const livedApart = (value: boolean): NewFact => [
  "filing_status",
  SPOUSE_KEYS.livedApartAllYear,
  value,
];
const business = (grossReceipts: number): NewFact => [
  "self_employment",
  "business.made-up",
  {
    owner: "taxpayer",
    activity: "Consulting",
    code: "541990",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts,
  },
];
const alimony = (amount: number): NewFact[] => [
  ["other", OTHER_INCOME_KEYS.alimonyReceived, amount],
  ["other", OTHER_INCOME_KEYS.alimonyReceivedAgreementDate, "2016-05-04"],
  ["other", OTHER_INCOME_KEYS.alimonyReceivedAgreementExcludes, false],
];

/* The three expense rows of the scenario odessa, so that Form 8815 excludes about $300 of interest. */
const lowBondExpenses: NewFact[] = [
  ["odessa-unr", 2_500],
  ["rafael-tmcc", 0],
  ["rafael-qtp", 0],
].map(([row, qualifiedExpenses]) => [
  "education",
  `education.savings_bond_expense.${row}`,
  {
    studentName: "Odessa Lindqvist",
    institutionName: "University",
    institutionAddress: "Reno, NV",
    qualifiedExpenses,
  },
]);

const single = (name: string, ...facts: NewFact[]): MadeReturn => ({
  name,
  status: "single",
  facts,
});
const as = (status: string, name: string, ...facts: NewFact[]): MadeReturn => ({
  name,
  status,
  facts,
});
const JOINT = "married_filing_jointly";
const SEPARATE = "married_filing_separately";
const SURVIVOR = "qualifying_surviving_spouse";

const MADE_RETURNS: MadeReturn[] = [
  ...[79_000, 79_014, 79_015, 84_000, 88_700, 88_999, 89_000].map((pay) =>
    single(`covered, ${pay}`, wages(pay, covered), gives(7_000)),
  ),
  single("covered at 50, 84000", wages(84_000, covered), gives(8_000), born(1975)),
  as("head_of_household", "head of household, 84000", wages(84_000, covered), gives(7_000)),
  ...[126_000, 136_000, 146_000].map((pay) =>
    as(SURVIVOR, `surviving spouse, ${pay}`, wages(pay, covered), gives(7_000)),
  ),
  as(SEPARATE, "separate and apart, 84000", wages(84_000, covered), gives(7_000), livedApart(true)),
  ...[5_000, 9_999, 10_000].map((pay) =>
    as(
      SEPARATE,
      `separate and together, ${pay}`,
      wages(pay, covered),
      gives(7_000),
      livedApart(false),
    ),
  ),
  as(SEPARATE, "separate and together, no plan", wages(5_000), gives(7_000), livedApart(false)),
  single("wages of 3000", wages(3_000), gives(7_000)),
  single("combat pay", wages(1_000, { box12: [{ code: "Q", amount: 4_000 }] }), gives(7_000)),
  single("deferred pay", wages(6_000, { box11: 2_000 }), gives(7_000)),
  single(
    "Medicaid waiver",
    wages(6_000),
    ["other", OTHER_INCOME_KEYS.medicaidWaiverInW2Box1, 2_500],
    gives(7_000),
  ),
  single("old alimony", wages(1_000), ...alimony(5_000), gives(7_000)),
  single("a profit of 7500", business(7_500), gives(7_000)),
  single("a profit of 8300 at 50", business(8_300), gives(8_000), born(1970)),
  single(
    "code H and an IRA",
    wages(40_000, { ...covered, box12: [{ code: "H", amount: 1_000 }] }),
    gives(7_000),
  ),
  single(
    "code H over 25 percent",
    wages(20_000, { ...covered, box12: [{ code: "H", amount: 6_000 }] }),
  ),
  single(
    "code H inside the range",
    wages(84_000, { ...covered, box12: [{ code: "H", amount: 1_000 }] }),
    gives(7_000),
  ),
  single("earlier excess", wages(60_000), gives(1_000), [
    "retirement",
    "retirement.tax_favored_accounts.taxpayer",
    { traditionalIraPriorExcess: 5_000, traditionalIraYearEndValue: 20_000 },
  ]),
  single("earlier excess and a Roth IRA", wages(60_000), gives(1_000), [
    "retirement",
    "retirement.tax_favored_accounts.taxpayer",
    {
      traditionalIraPriorExcess: 5_000,
      traditionalIraYearEndValue: 20_000,
      rothIraContributions: 2_000,
    },
  ]),
  single("earlier excess, a Roth IRA and a plan", wages(84_000, covered), gives(1_000), [
    "retirement",
    "retirement.tax_favored_accounts.taxpayer",
    {
      traditionalIraPriorExcess: 5_000,
      traditionalIraYearEndValue: 20_000,
      rothIraContributions: 2_000,
    },
  ]),
  ...[85_000, 85_003, 92_500, 99_999, 100_000].map((pay) =>
    single(`loan, ${pay}`, wages(pay), ...interest(2_500)),
  ),
  single("loan, 799.99", wages(85_028), ...interest(799.99)),
  single("loan, 3000 of interest", wages(60_000), ...interest(3_000)),
  single("loan after an IRA deduction", wages(92_500), gives(5_000), ...interest(2_500)),
  as(SURVIVOR, "loan, surviving spouse", wages(92_500), ...interest(2_500)),
  ...[170_000, 185_000, 200_000].map((pay) =>
    as(JOINT, `loan, joint ${pay}`, wages(pay), ...interest(800)),
  ),
  as(SEPARATE, "loan, separate", wages(40_000), livedApart(true), ...interest(800)),
  single("loan, a dependent", wages(20_000), interest(800)[0], [
    "education",
    STUDENT_LOAN_KEYS.claimedAsDependent,
    true,
  ]),
  single("loan and Puerto Rico", wages(80_000), ...interest(2_500), [
    "foreign",
    "puerto_rico.residence",
    {
      excludedIncome: 10_000,
      excludedGrossIncome: 10_000,
      socialSecurityTaxWithheld: 0,
      medicareTaxWithheld: 0,
    },
  ]),
  as(JOINT, "two educators", wages(60_000), educator("taxpayer", 500), educator("spouse", 199.5)),
  as(JOINT, "joint IRA", wages(60_000), gives(7_000)),
  {
    ...as(
      JOINT,
      "two educators and savings bonds",
      educator("taxpayer", 500),
      educator("spouse", 300),
      ...lowBondExpenses,
    ),
    base: "odessa",
    keep: true,
  },
  {
    ...single("savings bonds and a covered IRA", wages(80_000, covered), gives(7_000)),
    base: "odessa",
    keep: true,
  },
];

function madeScenario(
  { name, status, facts, base, keep }: MadeReturn,
  scenarios: Scenario[],
): Scenario {
  const named = (wanted: string): Scenario => {
    const found = scenarios.find((scenario) => scenario.name === wanted);
    if (found === undefined) throw new Error(`No scenario ${wanted}`);
    return found;
  };
  const from = named(base ?? "corwin");
  const married = status === JOINT || status === SEPARATE;
  const spouse = named("darlin").facts.filter(({ key }) => key.startsWith("identity.spouse."));
  const start = [
    ...from.facts.filter(({ key }) => keep || key.startsWith("identity.")),
    ...(married && !keep ? spouse : []),
  ].filter(({ key }) => married || !key.startsWith("identity.spouse."));
  const added = facts.map(([category, key, value]) => ({
    ...from.facts[0],
    id: key,
    category,
    key,
    value,
  }));
  const replaced = new Set(added.map(({ key }) => key));
  return {
    ...from,
    name,
    facts: [...start.filter(({ key }) => !replaced.has(key)), ...added] as Scenario["facts"],
    decisions: from.decisions.map((one) =>
      one.decisionKey === "decisions.scope.filing_status" ? { ...one, decision: status } : one,
    ),
    forms: from.forms.filter(({ formId }) => keep || formId === "form-1040"),
  };
}

/* The gap that the engine must report on a made-up return: no amount to check. */
const MADE_GAPS: Record<string, LineName[]> = {
  "separate and together, no plan": ["20"],
  "old alimony": ["20"],
  "joint IRA": ["20"],
  "savings bonds and a covered IRA": ["20"],
};

async function runMadeReturns(scenarios: Scenario[]): Promise<void> {
  console.log(`Made-up returns, figured by the engine (${MADE_RETURNS.length}):`);
  for (const each of MADE_RETURNS) {
    const checked = await sweepScenario(madeScenario(each, scenarios), true);
    if (checked === undefined) {
      tracker.recordFail(`${each.name}: not figured`);
      continue;
    }
    const { facts, lines } = checked;
    const gaps = LINES.filter((line) => lines[line] === undefined);
    if (gaps.join() !== (MADE_GAPS[each.name] ?? []).join())
      tracker.recordFail(`${each.name}: gaps on lines ${gaps.join() || "none"}`);
    const law = amountsOf(facts);
    const shown = LINES.filter((line) => law[line] > 0 || lines[line] !== 0).map(
      (line) => `line ${line} law ${law[line]}, engine ${lines[line] ?? "gap"}`,
    );
    console.log(`  ${each.name}: ${shown.join("; ") || "nothing"}`);
  }
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
}

/* === The engine's own functions, at every income of each range === */

const NO_FACTS: ReturnFacts = {
  taxYear: TAX_YEAR,
  filingStatus: "Single",
  livedApartAllYear: false,
  taxpayer: NOBODY,
  spouseActive: false,
  totalIncome: 0,
  otherAdjustments: 0,
  savingsBondInterestExcluded: 0,
  adoptionBenefitsExcluded: 0,
  foreignEarnedIncome: NOTHING,
  foreignHousingDeduction: 0,
  samoaIncome: NOTHING,
  puertoRicoIncome: NOTHING,
  claimedAsDependent: false,
  studentLoanInterest: 0,
  interestPaidFromTuitionProgram: 0,
};
const person = (more: Partial<Person>): Person => ({ ...NOBODY, ...more });
const facts = (more: Partial<ReturnFacts>): ReturnFacts => ({ ...NO_FACTS, ...more });

/* Each dollar near both ends, and each 17th dollar between them. */
const incomesOf = (start: number, range: number): number[] =>
  Array.from({ length: range + 41 }, (_, index) => start - 20 + index).filter(
    (income) =>
      income >= 0 &&
      (income < start + 20 || income > start + range - 20 || (income - start) % 17 === 0),
  );

const IRA_GRID: Array<[status: string, apart: boolean, start: number, range: number]> = [
  ["single", false, 79_000, 10_000],
  ["head_of_household", false, 79_000, 10_000],
  [SURVIVOR, false, 126_000, 20_000],
  [SEPARATE, true, 79_000, 10_000],
  [SEPARATE, false, 0, 10_000],
];

function iraGrid(): number {
  let compared = 0;
  for (const [status, apart, start, range] of IRA_GRID)
    for (const attained50 of [false, true])
      for (const totalIncome of incomesOf(start, range)) {
        const engine = iraDeduction({
          status,
          contributions: 9_000,
          coveredByPlan: true,
          age50OrOlder: attained50,
          livedApartAllYear: apart,
          totalIncome,
          otherAdjustments: 0,
          wagesAndAlimony: 50_000,
          selfEmploymentEarnings: 0,
        });
        const taxpayer = person({
          attained50,
          activeParticipant: true,
          wages: 50_000,
          traditionalContributions: 9_000,
        });
        const law = amountsOf(
          facts({
            filingStatus: STATUSES[status],
            livedApartAllYear: apart,
            taxpayer,
            totalIncome,
          }),
        )["20"];
        if (law !== engine)
          tracker.recordFail(`IRA, ${status}, income ${totalIncome}: law ${law}, engine ${engine}`);
        compared += 1;
      }
  return compared;
}

/*
 * The IRA Deduction Worksheet for a joint return, line by line from its text, because the engine does not
 * figure it: line 2 ($146,000, or $246,000 for the person with no plan), lines 5 and 6, and line 7 (35 or 40
 * percent, or 70 or 80 for the person with no plan; up to a multiple of $10; at least $200).
 */
function jointWorksheetLine7(
  own: boolean,
  other: boolean,
  attained50: boolean,
  line5: number,
): number {
  const most = attained50 ? 8_000 : 7_000;
  if (!own && !other) return most;
  const [line2, range] = own ? [146_000, 20_000] : [246_000, 10_000];
  if (line5 >= line2) return 0;
  if (line2 - line5 >= range) return most;
  const percent = (attained50 ? 80 : 70) / (own ? 2 : 1);
  return Math.max(200, Math.ceil(((line2 - line5) * percent) / 1_000) * 10);
}

function jointWorksheetGrid(): number {
  let compared = 0;
  const incomes = [...incomesOf(126_000, 20_000), ...incomesOf(236_000, 10_000)];
  for (const [one, two] of [
    [true, true],
    [true, false],
    [false, false],
  ])
    for (const totalIncome of incomes) {
      const couple = [one, two].map((activeParticipant, index) =>
        person({
          activeParticipant,
          attained50: index === 0,
          wages: 60_000,
          traditionalContributions: 8_000,
        }),
      );
      const law = amountsOf(
        facts({ filingStatus: "MFJ", taxpayer: couple[0], spouse: couple[1], totalIncome }),
      )["20"];
      const form =
        jointWorksheetLine7(one, two, true, totalIncome) +
        jointWorksheetLine7(two, one, false, totalIncome);
      if (law !== form)
        tracker.recordFail(
          `joint IRA, plans ${one}/${two}, income ${totalIncome}: law ${law}, worksheet ${form}`,
        );
      compared += 1;
    }
  return compared;
}

/* The engine subtracts a rounded reduction. The law rounds the deduction, so an exact 50 cents goes up. */
const isHalfDollar = (paid: number, over: number, range: number): boolean =>
  (Math.min(2_500, paid) * (range - over) * 2) % range === 0 &&
  ((Math.min(2_500, paid) * (range - over) * 2) / range) % 2 === 1;

function loanGrid(): { compared: number; halves: number } {
  const seen = { compared: 0, halves: 0 };
  for (const [status, start, range] of [
    ["single", 85_000, 15_000],
    [JOINT, 170_000, 30_000],
  ] as const)
    for (const paid of [1, 399, 800, 1_853, 2_499, 2_500, 3_000])
      for (const totalIncome of incomesOf(start, range)) {
        const spouse = status === JOINT ? NOBODY : undefined;
        const law = amountsOf(
          facts({ filingStatus: STATUSES[status], spouse, totalIncome, studentLoanInterest: paid }),
        )["21"];
        const engine = studentLoanInterestWholeDollars(status, false, paid, totalIncome);
        const over = Math.min(range, Math.max(0, totalIncome - start));
        const half = isHalfDollar(paid, over, range);
        if (law !== engine + (half ? 1 : 0))
          tracker.recordFail(
            `loan, ${status}, ${paid} at ${totalIncome}: law ${law}, engine ${engine}`,
          );
        seen.compared += 1;
        if (half) seen.halves += 1;
      }
  return seen;
}

/*
 * Interest with cents goes through another function of the engine. It rounds to a cent and then to a dollar,
 * so an amount that is less than half a cent under 50 cents goes up. The law rounds once.
 */
function loanCentsGrid(): { compared: number; twice: number } {
  const seen = { compared: 0, twice: 0 };
  for (const paid of [799.99, 1_234.56, 2_499.5])
    for (const totalIncome of incomesOf(85_000, 15_000)) {
      const input = { interestPaid: paid, totalIncome, otherAdjustments: 0, jointReturn: false };
      const engine = roundDollars(studentLoanInterestDeduction(input));
      const law = amountsOf(facts({ totalIncome, studentLoanInterest: paid }))["21"];
      const left = 15_000 - Math.min(15_000, Math.max(0, totalIncome - 85_000));
      const exact = (Math.round(paid * 100) * left) / 15_000;
      const twice = Math.round(exact) % 100 === 50 && exact < Math.round(exact);
      if (engine !== law + (twice ? 1 : 0))
        tracker.recordFail(`loan, ${paid} at ${totalIncome}: law ${law}, engine ${engine}`);
      seen.compared += 1;
      if (twice) seen.twice += 1;
    }
  return seen;
}

function educatorGrid(): number {
  const amounts = [0, 99.5, 250, 300, 300.01, 500, 1_200];
  let compared = 0;
  for (const paid of amounts)
    for (const spousePaid of [undefined, ...amounts])
      for (const excluded of [0, 1, 200, 450, 2_000]) {
        const engine = roundDollars(
          educatorExpensesAfterExclusion({ taxpayer: paid, spouse: spousePaid }, excluded),
        );
        const law = amountsOf(
          facts({
            filingStatus: spousePaid === undefined ? "Single" : "MFJ",
            taxpayer: person({ educatorExpenses: paid }),
            spouse: spousePaid === undefined ? undefined : person({ educatorExpenses: spousePaid }),
            savingsBondInterestExcluded: excluded,
          }),
        )["11"];
        if (law !== engine)
          tracker.recordFail(
            `educators ${paid}/${spousePaid}, ${excluded} excluded: law ${law}, engine ${engine}`,
          );
        compared += 1;
      }
  return compared;
}

/* === Rules that no return of the engine reaches: the module alone, on amounts worked out by hand === */

const joint = (
  one: Partial<Person>,
  two: Partial<Person>,
  more: Partial<ReturnFacts> = {},
): ReturnFacts =>
  facts({ filingStatus: "MFJ", taxpayer: person(one), spouse: person(two), ...more });
const saver = (pay: number, paidIn: number, more: Partial<Person> = {}): Partial<Person> => ({
  wages: pay,
  traditionalContributions: paidIn,
  ...more,
});

const BY_HAND: Array<[name: string, facts: ReturnFacts, line: LineName, law: number]> = [
  /* Pub. 590-A, Filing Status: both 53, $3,800 and $48,000. */
  [
    "the lower-paid spouse, joint",
    joint(saver(3_800, 8_000, { attained50: true }), saver(48_000, 8_000, { attained50: true })),
    "20",
    16_000,
  ],
  [
    "the lower-paid spouse, separate",
    facts({ filingStatus: "MFS", taxpayer: person(saver(3_800, 8_000, { attained50: true })) }),
    "20",
    3_800,
  ],
  /* Worksheet 1-2, Examples 1 and 2. Example 1 prints $6,825 for the first spouse; see the ledger. */
  [
    "Pub. 590-A Example 1",
    joint(saver(66_000, 7_000, { activeParticipant: true }), saver(51_500, 7_000), {
      totalIncome: 126_500,
    }),
    "20",
    13_830,
  ],
  [
    "Pub. 590-A Example 2",
    joint(saver(45_500, 7_000, { activeParticipant: true }), saver(0, 7_000), {
      totalIncome: 238_500,
    }),
    "20",
    5_250,
  ],
  /* § 219(c)(1)(B)(ii): $10,000 of pay, less the other's deduction, Roth IRA and nondeductible contributions. */
  ["spouse with no pay", joint(saver(10_000, 7_000), saver(0, 7_000)), "20", 10_000],
  [
    "spouse with no pay, Roth IRA",
    joint(saver(10_000, 5_000, { rothContributions: 2_000 }), saver(0, 7_000)),
    "20",
    8_000,
  ],
  [
    "spouse with no pay, nondeductible",
    joint(saver(10_000, 7_000, { designatedNondeductible: 7_000 }), saver(0, 7_000)),
    "20",
    3_000,
  ],
  /* 219C-WORKSHEET-LINE-10: line 10 is $15,000, and the worksheet would allow $8,000 and $7,000. */
  [
    "219C-WORKSHEET-LINE-10",
    joint(saver(7_500, 8_000, { attained50: true }), saver(7_500, 7_000)),
    "20",
    14_500,
  ],
  /* § 408(o)(2)(B)(ii): the choice not to deduct. */
  [
    "deducts less by choice",
    facts({ taxpayer: person(saver(50_000, 6_000, { designatedNondeductible: 2_500 })) }),
    "20",
    3_500,
  ],
  /* 219F1-OLD-ALIMONY: $1,000 of wages and $5,000 of alimony. */
  [
    "219F1-OLD-ALIMONY",
    facts({ taxpayer: person(saver(1_000, 7_000, { alimonyUnderOldAgreement: 5_000 })) }),
    "20",
    6_000,
  ],
  [
    "a business loss leaves the wages",
    facts({ taxpayer: person(saver(5_000, 7_000, { businessProfit: -9_000 })) }),
    "20",
    5_000,
  ],
  /* The spouse of a separate filer has a plan: § 219(g)(1), (3)(B)(iii) and (7). */
  [
    "separate, the spouse's plan",
    facts({
      filingStatus: "MFS",
      spouseActive: true,
      totalIncome: 5_000,
      taxpayer: person(saver(5_000, 7_000)),
    }),
    "20",
    3_500,
  ],
  [
    "separate and apart, the spouse's plan",
    facts({
      filingStatus: "MFS",
      spouseActive: true,
      livedApartAllYear: true,
      totalIncome: 5_000,
      taxpayer: person(saver(5_000, 7_000)),
    }),
    "20",
    5_000,
  ],
  /* § 219(g)(3)(A): $40,000 stays in income after $45,000 is excluded and $3,000 of deductions is denied. */
  [
    "219(g)(3)(A) with section 911",
    facts({
      totalIncome: 40_000,
      otherAdjustments: 2_000,
      foreignHousingDeduction: 2_000,
      foreignEarnedIncome: { excluded: 45_000, denied: 3_000 },
      taxpayer: person(saver(30_000, 7_000, { activeParticipant: true })),
    }),
    "20",
    4_900,
  ],
  [
    "219(g)(3)(A) with sections 135 and 137",
    facts({
      totalIncome: 80_000,
      savingsBondInterestExcluded: 1_000,
      adoptionBenefitsExcluded: 2_000,
      taxpayer: person(saver(80_000, 7_000, { activeParticipant: true })),
    }),
    "20",
    4_200,
  ],
  /* 219G3A-WORKSHEET-1-1: without § 135 the educator's $300 stays whole. By Worksheet 1-1: 82,300, so $4,690. */
  [
    "219G3A-WORKSHEET-1-1",
    facts({
      totalIncome: 81_300,
      savingsBondInterestExcluded: 1_000,
      taxpayer: person(saver(80_000, 7_000, { activeParticipant: true, educatorExpenses: 300 })),
    }),
    "20",
    4_900,
  ],
  /* § 221(b)(2)(C): 80,000 + 12,000 - 2,000 + 1,000 = 91,000. By the regulation 92,000: $1,333. */
  [
    "221-B2C-REGULATION",
    facts({
      totalIncome: 81_000,
      otherAdjustments: 1_000,
      foreignHousingDeduction: 1_000,
      studentLoanInterest: 2_500,
      foreignEarnedIncome: { excluded: 12_000, denied: 2_000 },
    }),
    "21",
    1_500,
  ],
  [
    "221(b)(2)(C) with section 933",
    facts({
      totalIncome: 80_000,
      studentLoanInterest: 2_500,
      puertoRicoIncome: { excluded: 12_000, denied: 2_000 },
    }),
    "21",
    1_667,
  ],
  /* § 221(e)(1): off the interest, before the $2,500. */
  [
    "221(e)(1)",
    facts({ studentLoanInterest: 3_000, interestPaidFromTuitionProgram: 400 }),
    "21",
    2_500,
  ],
  [
    "221(e)(1), under the maximum",
    facts({ studentLoanInterest: 3_000, interestPaidFromTuitionProgram: 600 }),
    "21",
    2_400,
  ],
];

function byHandTests(): void {
  for (const [name, amounts, line, law] of BY_HAND) {
    const found = amountsOf(amounts)[line];
    tracker.recordNeg(found === law, `${name}: line ${line} is ${found}, by hand ${law}`);
  }
}

/* === Negative tests === */

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause}`,
  );
}

function changeOnPassingReturns(): void {
  const wanted: Array<[name: string, lines: LineName[]]> = [
    ["annoura", ["20", "21"]],
    ["gabrelle", ["20"]],
    ["tcb-ca-007", ["11", "20", "24f"]],
    ["tcb-ca-002", ["11"]],
    ["berylla", ["21"]],
  ];
  for (const [name, changed] of wanted) {
    const passed = passing.get(name);
    if (passed === undefined) {
      tracker.recordNeg(false, `${name} did not pass, so the negative tests did not run on it`);
      continue;
    }
    for (const line of changed)
      for (const change of [1_000, 1, -1]) {
        const lines = { ...passed.lines, [line]: (passed.lines[line] ?? 0) + change };
        expectClause(
          `${name} line ${line} + ${change}`,
          check(passed.facts, lines),
          clauseOf(line),
        );
      }
  }
}

function breakOneInput(): void {
  const change = (
    name: string,
    line: LineName,
    more: (facts: ReturnFacts) => Partial<ReturnFacts>,
  ): void => {
    const passed = passing.get(name);
    if (passed === undefined) return tracker.recordNeg(false, `${name} did not pass`);
    const broken = { ...passed.facts, ...more(passed.facts) };
    expectClause(`${name}, one input changed`, check(broken, passed.lines), clauseOf(line));
  };
  change("annoura", "21", ({ totalIncome }) => ({ totalIncome: totalIncome + 30 }));
  change("annoura", "21", () => ({ claimedAsDependent: true }));
  change("annoura", "20", ({ taxpayer }) => ({
    taxpayer: { ...taxpayer, activeParticipant: true },
  }));
  change("annoura", "20", ({ taxpayer }) => ({ taxpayer: { ...taxpayer, wages: 6_999 } }));
  change("gabrelle", "20", ({ taxpayer }) => ({ taxpayer: { ...taxpayer, earlierExcess: 0 } }));
  change("gabrelle", "20", ({ taxpayer }) => ({ taxpayer: { ...taxpayer, rothContributions: 0 } }));
  change("tcb-ca-007", "20", () => ({ livedApartAllYear: false }));
  change("tcb-ca-007", "24f", ({ taxpayer }) => ({
    taxpayer: { ...taxpayer, planContributions: 0 },
  }));
  change("tcb-ca-002", "11", () => ({ savingsBondInterestExcluded: 101 }));
  change("berylla", "21", () => ({ samoaIncome: NOTHING }));
}

/* Facts that cannot be true, and a year with other amounts: a violation, also when each line is right. */
function invalidFactTests(): void {
  const zero: Lines = { "11": 0, "20": 0, "21": 0, "24f": 0 };
  expectClause("a return for 2024", check(facts({ taxYear: 2024 }), zero), "year");
  expectClause("joint with one person", check(facts({ filingStatus: "MFJ" }), zero), "facts");
  expectClause("single with a spouse", check(facts({ spouse: NOBODY }), zero), "facts");
  const tooMuch = person({ traditionalContributions: 1_000, designatedNondeductible: 1_001 });
  expectClause(
    "more nondeductible than contributed",
    check(facts({ taxpayer: tooMuch }), zero),
    "facts",
  );
  const denied = facts({ samoaIncome: { excluded: 1_000, denied: 1_001 } });
  expectClause("more denied than excluded", check(denied, zero), "facts");
  const earnings = facts({ studentLoanInterest: 100, interestPaidFromTuitionProgram: 101 });
  expectClause("more earnings than interest", check(earnings, zero), "facts");
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  console.log(`2025 scenarios: ${counts.scenarios}. Returns checked: ${counts.returns}`);
  console.log(`Lines checked: ${counts.lines}, of them ${counts.amounts} above 0`);
  console.log("Scenarios that reach each rule:");
  for (const [rule, names] of reached)
    console.log(
      `  ${String(names.length).padStart(4)}  ${rule}${names.length > 0 ? `: ${names.join(", ")}` : ""}`,
    );
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  await runMadeReturns(scenarios);
  const loans = loanGrid();
  const withCents = loanCentsGrid();
  console.log(
    `The engine's functions: ${iraGrid()} IRA deductions, ${loans.compared + withCents.compared} loan deductions, ${educatorGrid()} educator deductions`,
  );
  console.log(`  KNOWN DIFFERENCE of $1, as in "loan, 85003": ${loans.halves} loan deductions`);
  console.log(`  KNOWN DIFFERENCE of $1, as in "loan, 799.99": ${withCents.twice} loan deductions`);
  console.log(`The joint worksheet, from its text: ${jointWorksheetGrid()} returns`);
  byHandTests();
  changeOnPassingReturns();
  breakOneInput();
  invalidFactTests();
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-062");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
