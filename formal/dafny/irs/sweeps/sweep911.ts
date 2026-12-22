/*
 * Runs the § 911 module (Form 2555 and the tax of § 911(f)) on every 2025 scenario.
 *
 * What is checked:
 *   - each person with a Form 2555 fact: lines 19 to 50 of that person's Form 2555, or that no form
 *     files. A spouse's form is a second copy, which the engine makes when it prints; this script makes
 *     it the same way.
 *   - each return with such a person: Schedule 1 lines 8d and 24j, and Form 1040 line 16.
 *
 * What is not checked:
 *   - Form 2555 lines 1 to 18: they print the answers. The days and the tests they lead to are checked.
 *   - Schedule 1 lines 9 and 10, which add line 8d to other income, and line 14, the moving expense
 *     deduction of § 217, which is an input here.
 *   - Form 6251 line 7 (§ 911(f)(1)(B)): the engine reports a gap with Form 2555. The sweep fails when a
 *     return has an amount there. The module's rule is tested here on made amounts only.
 *
 * Answers that the sweep does not turn into facts. A person who has one is left out, with the reason:
 *   - `cubaTravelViolation` with yes: no answer splits the days, the pay or the housing by country.
 *   - `qualifyingPeriod`: another period than that of line 10 or 16.
 *   - `capitalMaterial` with yes: no answer states a reasonable allowance for the services, which
 *     § 911(d)(2)(B) starts from. The engine reports a gap on line 20 for such a person, and the sweep fails
 *     when it does not. The rule is tested here on hand figures only.
 * With two spouses in one household, 26 CFR 1.911-5(a)(3)(i) has a rule for joint housing that nothing
 * checks: when the spouse with the shorter period claims, only the expenses of that period count.
 *
 * Where each `Facts` field comes from:
 *   - Scenario facts: `foreign_earned_income.*`, and for line 16 the filing status decision.
 *   - Lines of a section with its own module: Schedule 1 line 15, half of the self-employment tax
 *     (IRC_1401_SelfEmployment); Form 1040 line 3a and Schedule D lines 18 and 19 (IRC_001h_CapitalGains;
 *     sweep001.ts checks them on the scenarios with a Form 2555 too).
 *   - Lines of a section with NO module, so nothing here proves them: Schedule 1 line 14, the moving
 *     expense deduction of § 217; for line 16, Form 1040 line 15, the gain (Schedule D lines 15 and 16, or
 *     Form 1040 line 7a) and the election (Form 4952 lines 4e and 4g); and the exchange rates of the engine's tables for amounts in a
 *     foreign currency.
 *   - Constants, because the engine has no input for them: no abode in the United States, no combat zone,
 *     no waiver (§ 911(d)(4)), no pay for 2024, no housing allowance of the United States, the general
 *     limit of § 911(c)(2)(A) for a place that Notice 2025-16 does not list, and not the limits of
 *     Notice 2026-25.
 *
 * Only two scenarios have a Form 2555. So this script also runs made cases through the engine: each
 * changes the facts of one of the two. Known differences between the engine and the law are listed in
 * KNOWN_DIFFERENCES. Each run prints them with both amounts. They do not count as passed. An amount that
 * changes, a difference that goes away, and any other difference fail.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import ratesMod from "../../../../engine/src/currency/rates.js";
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

const { dailyRate, isoDayOf, yearlyAverageRate } =
  ratesMod as typeof import("../../../../engine/src/currency/rates.js");
const { makeDividendFactKey, makeForeignEarnedIncomeFactKey, makeW2FactKey, SPOUSE_KEYS } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Answers = import("../../../../engine/src/facts/index.js").ForeignEarnedIncomeFactValue;
type ForeignAmount = import("../../../../engine/src/facts/index.js").ForeignAmount;
type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
/* The declared type of evaluateScenarioForms leaves out the context that it returns. */
type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>> & {
  ctx: Parameters<typeof evaluateForm>[1];
};
type EvaluatedForm = ReturnType<typeof evaluateForm>;
type Fields = Record<string, unknown>;
type Owner = "taxpayer" | "spouse";
/* A value of the compiled Dafny module. */
type Dafny = any;
/* The facts by the names of the Dafny fields. */
type FactsInput = Record<string, Dafny>;

const TAX_YEAR = 2025;
const OWNERS: Owner[] = ["taxpayer", "spouse"];
const FORM = "form-2555";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(
  `${bundle}\n;({ _dafny, BigNumber, TaxCore, IRC__001h__CapitalGains, IRC__055__AMT, IRC__911__ForeignEarnedIncome })`,
  {
    require: createRequire(resolve(here, "../../../package.json")),
    console,
    process,
    Buffer,
  },
);
const law = dafny.IRC__911__ForeignEarnedIncome;
const checks = law.__default;
const minimumTax = dafny.IRC__055__AMT;

const big = (value: number): Dafny => new dafny.BigNumber(Math.trunc(value));
const seqOf = (values: Dafny[]): Dafny => dafny._dafny.Seq.of(...values);
const text = (value: string): Dafny => dafny._dafny.Seq.UnicodeFromString(value);
const cents = (amount: number | undefined): Dafny => big(Math.round((amount ?? 0) * 100));
const toDafny = (value: unknown): Dafny => (typeof value === "number" ? big(value) : value);

const FACT_FIELDS = [
  ...["status", "taxHomes", "test", "electsPayExclusion", "payElectionRevoked"],
  ...["housingElectionRevoked", "pay", "ownBusiness", "partnership", "mealsAndLodging"],
  ...["payFor2024", "roomUnderLimitOf2024", "housing", "line46Of2024", "line48Of2024"],
  ...["movingExpenses", "otherRelatedDeductions"],
];
const factsOf = (input: FactsInput): Dafny =>
  law.Facts.create_Facts(...FACT_FIELDS.map((name) => toDafny(input[name])));

/* === Dates === */

const DAY_MS = 86_400_000;
const FIRST_DAY = Date.UTC(TAX_YEAR, 0, 1);
const LONG_AGO = Date.UTC(1900, 0, 1);
const FAR_OFF = Date.UTC(2100, 0, 1);

function dateOf(time: number): Dafny {
  const day = new Date(time);
  return law.Date.create_Date(
    big(day.getUTCFullYear()),
    big(day.getUTCMonth() + 1),
    big(day.getUTCDate()),
    big((time - FIRST_DAY) / DAY_MS),
  );
}

/* "MM/DD/YYYY". */
function timeOf(date: string): number {
  const [month, day, year] = date.split("/").map(Number);
  return Date.UTC(year, month - 1, day);
}

/* From one day through another, both counted. */
const period = (from: string, through: string): Dafny =>
  law.Period.create_Period(dateOf(timeOf(from)), dateOf(timeOf(through) + DAY_MS));
const ALWAYS = law.Period.create_Period(dateOf(LONG_AGO), dateOf(FAR_OFF));

/* === Facts from the person's answers === */

/* Dollars of an amount: dated parts at the rate of the day, the rest at the average of the year. */
function dollarsOf(amount: ForeignAmount | undefined): number {
  if (amount === undefined || typeof amount === "number") return amount ?? 0;
  const inDollars = (part: number, found: ReturnType<typeof yearlyAverageRate>): number => {
    if (!found.ok) throw new Error(found.gap);
    return Math.round((part / found.rate) * 100) / 100;
  };
  const dated =
    amount.date === undefined
      ? (amount.byDate ?? [])
      : [{ date: amount.date, amount: amount.amount }];
  const ofDates = dated.map((part) =>
    inDollars(part.amount, dailyRate(amount.currency, isoDayOf(part.date) ?? "")),
  );
  const rest = amount.amount - dated.reduce((sum, part) => sum + part.amount, 0);
  const ofRest =
    Math.abs(rest) < 0.005 ? 0 : inDollars(rest, yearlyAverageRate(amount.currency, TAX_YEAR));
  return ofDates.reduce((sum, part) => sum + part, ofRest);
}

/* Part IV: the printed line, the field, and the amount of the answers. */
const PAY_LINES: ReadonlyArray<
  [line: string, suffix: string, of: (answers: Answers) => ForeignAmount | undefined]
> = [
  ["19", "1.line.19_total_wages_salaries_bonuses", (of) => of.wages],
  ["21a", "1.line.21a_noncash_home_lodging", (of) => of.noncash?.lodging],
  ["21b", "1.line.21b_noncash_meals", (of) => of.noncash?.meals],
  ["21c", "1.line.21c_noncash_car", (of) => of.noncash?.car],
  ["21d", "1.line.21d_noncash_other_property", (of) => of.noncash?.other?.amount],
  ["22a", "1.line.22a_cost_of_living_differential", (of) => of.allowances?.costOfLiving],
  ["22b", "1.line.22b_family_allowance", (of) => of.allowances?.family],
  ["22c", "1.line.22c_education_allowance", (of) => of.allowances?.education],
  ["22d", "1.line.22d_home_leave_allowance", (of) => of.allowances?.homeLeave],
  ["22e", "1.line.22e_quarters_allowance", (of) => of.allowances?.quarters],
  ["22f", "1.line.22f_other_purpose_allowance", (of) => of.allowances?.other?.amount],
  ["23", "1.line.23_other_foreign_earned_income", (of) => of.otherIncome?.amount],
];

const kind = (name: string): Dafny => law.PayKind[`create_${name}`]();
const payLine = (line: string, amount: number, payKind = "ForServicesAbroad"): Dafny =>
  law.PayLine.create_PayLine(text(line), cents(amount), kind(payKind), line.startsWith("22"));

/* Which places are in the United States is an answer about geography, not a rule of § 911. */
const inUnitedStates = (place: string): boolean => /united states|\bU\.?S\.?A?\b/i.test(place);

const taxHome = (established: string, foreign = true, abodeInUnitedStates = false): Dafny =>
  law.TaxHome.create_TaxHome(dateOf(timeOf(established)), foreign, abodeInUnitedStates, false);

function statusOfPerson(answers: Answers): Dafny {
  if (inUnitedStates(answers.citizenship)) return law.Status.create_Citizen();
  return answers.treatyCountryNational
    ? law.Status.create_ResidentFromTreatyCountry()
    : law.Status.create_OtherResident();
}

function statementOf(residence: NonNullable<Answers["bonaFideResidence"]>): Dafny {
  if (!residence.nonresidentStatement) return law.Statement.create_NoStatement();
  if (!residence.foreignIncomeTaxRequired) return law.Statement.create_HeldNotTaxable();
  return residence.adverseNonresidentDetermination
    ? law.Statement.create_HeldTaxable()
    : law.Statement.create_NotDecided();
}

const stayOf = (days: Dafny, fullDays: number, foreign: boolean): Dafny =>
  law.Stay.create_Stay(days, big(fullDays), foreign, false);

/* The days of arrival and of departure are no full days, unless the person counts them. */
function stay(arrived: string, left: string, fullDays: number, foreign: boolean): Dafny {
  const [first, last] = [timeOf(arrived) + DAY_MS, timeOf(left)];
  const between = law.Period.create_Period(dateOf(first), dateOf(last));
  const counted = fullDays <= (last - first) / DAY_MS ? between : period(arrived, left);
  return stayOf(counted, fullDays, foreign);
}

/*
 * A residence that "Continues" is taken through the last day of the tax year: no fact gives the day of
 * the return, and a residence that includes 2025 needs no later day.
 */
function testOf(answers: Answers): Dafny {
  const { bonaFideResidence: residence, physicalPresence: presence } = answers;
  if (residence !== undefined) {
    const known = period(residence.began, residence.ended ?? "12/31/2025");
    return law.Test.create_Residence(known, statementOf(residence), seqOf([]));
  }
  if (presence === undefined) throw new Error("the answers name no test");
  const days = (timeOf(presence.through) - timeOf(presence.from)) / DAY_MS + 1;
  const inOrder = [...(presence.stays ?? [])].sort(
    (one, two) => timeOf(one.arrived) - timeOf(two.arrived),
  );
  const stays = inOrder.map((each) =>
    stay(each.arrived, each.left, each.fullDays, !inUnitedStates(each.country)),
  );
  const whole = period(presence.from, presence.through);
  return law.Test.create_Presence(
    whole,
    seqOf(stays.length > 0 ? stays : [stayOf(whole, days, true)]),
  );
}

/* The allowance is not read here: a person with material capital is left out (`capitalGap`). */
function businessOf(answers: Answers["business"], halfOfTax: number): Dafny {
  if (answers === undefined) return law.Business.create_NoBusiness();
  return law.Business.create_Business(
    cents(dollarsOf(answers.grossIncome)),
    cents(dollarsOf(answers.expenses)),
    answers.capitalMaterial,
    big(0),
    big(halfOfTax),
  );
}

const GENERAL = law.PlaceLimit.create_GeneralLimit();
const adjusted = (fullYear: number, daily: number): Dafny =>
  law.PlaceLimit.create_AdjustedLimit(big(fullYear), cents(daily));
const place = (when: Dafny, limit: Dafny, next: Dafny = GENERAL, usesNext = false): Dafny =>
  law.Place.create_Place(when, limit, next, usesNext);
const expense = (amount: number, expenseKind = "HomeNearestToTheTaxHome"): Dafny =>
  law.HousingExpense.create_HousingExpense(
    cents(amount),
    law.ExpenseKind[`create_${expenseKind}`](),
  );
const NO_HOUSING = law.Housing.create_NoHousing();
const housingOf = (expenses: Dafny[], places: Dafny[], elects = true, allowance = 0): Dafny =>
  law.Housing.create_Housing(elects, seqOf(expenses), cents(allowance), seqOf(places));

/* The answers name one revocation and not which election it was. Each made case with one says it. */
function revocationOf(answers: Answers): Dafny {
  return answers.revocationYear === undefined
    ? law.Revocation.create_NeverRevoked()
    : law.Revocation.create_Revoked(
        big(answers.revocationYear),
        answers.revocationIrsConsent === true,
      );
}

function factsInput(answers: Answers, result: Evaluated): FactsInput {
  const halfOfTax = answers.allSelfEmploymentOnForm ? line(result, "schedule-1", "1.line.15") : 0;
  return {
    status: statusOfPerson(answers),
    taxHomes: seqOf(
      answers.taxHomes.map((home) => taxHome(home.established, !inUnitedStates(home.location))),
    ),
    test: testOf(answers),
    electsPayExclusion: answers.claimsIncomeExclusion !== false,
    payElectionRevoked: revocationOf(answers),
    housingElectionRevoked: law.Revocation.create_NeverRevoked(),
    pay: seqOf(PAY_LINES.map(([name, , of]) => payLine(name, dollarsOf(of(answers))))),
    ownBusiness: businessOf(answers.business, answers.business === undefined ? 0 : halfOfTax),
    partnership: businessOf(answers.partnership, answers.business === undefined ? halfOfTax : 0),
    mealsAndLodging: cents(dollarsOf(answers.excludableMealsAndLodging)),
    payFor2024: 0,
    roomUnderLimitOf2024: 0,
    housing:
      answers.housing === undefined
        ? NO_HOUSING
        : housingOf([expense(dollarsOf(answers.housing.expenses))], [place(ALWAYS, GENERAL)]),
    line46Of2024: cents(answers.priorYearHousing?.line46),
    line48Of2024: cents(answers.priorYearHousing?.line48),
    movingExpenses: answers.movingExpensesRelated ? line(result, "schedule-1", "1.line.14") : 0,
    otherRelatedDeductions: cents(answers.otherRelatedDeductions),
  };
}

/* === Form 2555 as a snapshot === */

const PART_IV_TOTALS: ReadonlyArray<[name: string, suffix: string]> = [
  ["20a", "1.line.20a_business_or_profession_income"],
  ["20b", "1.line.20b_partnership_income"],
  ["22g", "1.line.22g_total_allowances"],
  ["24", "1.line.24_total_before_excludable_meals_lodging"],
  ["25", "1.line.25_excludable_meals_lodging"],
  ["26", "1.line.26_foreign_earned_income"],
];
const LINE_27 = "2.line.27_amount_from_line_26";
const PART_VI: ReadonlyArray<[name: string, suffix: string]> = [
  ["28", "2.line.28_qualified_housing_expenses"],
  ["29b", "2.line.29b_housing_expenses_limit"],
  ["30", "2.line.30_smaller_of_line_28_or_29b"],
  ["31", "2.line.31_qualifying_period_days"],
  ["32", "2.line.32_base_housing_amount"],
  ["33", "2.line.33_housing_amount"],
];
const LINE_34 = "2.line.34_employer_provided_amounts";
const LINE_35 = "2.line.35_employer_provided_ratio";
const LINE_36 = "2.line.36_housing_exclusion";
const LINE_39 = "2.line.39_qualifying_days_ratio";
const PART_VII: ReadonlyArray<[name: string, suffix: string]> = [
  ["37", "2.line.37_maximum_foreign_earned_income_exclusion"],
  ["38", "2.line.38_qualifying_period_days"],
  ["40", "2.line.40_prorated_maximum_exclusion"],
  ["41", "2.line.41_income_less_housing_exclusion"],
  ["42", "2.line.42_foreign_earned_income_exclusion"],
];
const PART_VIII: ReadonlyArray<[name: string, suffix: string]> = [
  ["43", "2.line.43_total_exclusions"],
  ["44", "2.line.44_deductions_allocable_excluded_income"],
  ["45", "2.line.45_net_exclusion"],
];
const PART_IX: ReadonlyArray<[name: string, suffix: string]> = [
  ["46", "2.line.46_housing_amount_less_exclusion"],
  ["47", "2.line.47_income_less_total_exclusions"],
  ["48", "2.line.48_smaller_of_line_46_or_47"],
  ["49", "2.line.49_housing_deduction_carryover"],
  ["50", "2.line.50_housing_deduction"],
];

/* The lines of one Form 2555, by number; a part that is not there has no names. "35p" is the places. */
type Lines = Record<string, number>;

const field = (suffix: string): string => `${FORM}.${suffix}`;

/* A blank line is 0 only where the form may leave it blank. */
const MAY_BE_BLANK = new Set([
  ...["19", "21a", "21b", "21c", "21d", "22a", "22b", "22c", "22d", "22e", "22f", "23"],
  ...["20a", "20b", "22g", "25", "49"],
]);

function ratioOf(fields: Fields, stem: string, name: string): Lines {
  const decimal = str(fields, field(`${stem}_decimal`));
  const whole = num(fields, field(`${stem}_whole`));
  return {
    [name]: whole * 10 ** decimal.length + Number(decimal),
    [`${name}p`]: decimal.length,
  };
}

/* The lines, and the names of the lines that are blank where the form asks for a number. */
function readLines(fields: Fields): { lines: Lines; blank: string[] } {
  const blank: string[] = [];
  const shown = (suffix: string): boolean => hasField(fields, field(suffix));
  const read = (list: ReadonlyArray<readonly [string, string, ...unknown[]]>): Lines =>
    Object.fromEntries(
      list.map(([name, suffix]) => {
        if (!shown(suffix) && !MAY_BE_BLANK.has(name)) blank.push(name);
        return [name, num(fields, field(suffix))];
      }),
    );
  /* A part is there when any of its lines is. */
  const any = (list: ReadonlyArray<readonly [string, string]>, ...others: string[]): boolean =>
    [...list.map(([, suffix]) => suffix), ...others].some(shown);
  const ratio = (stem: string): string[] => [`${stem}_whole`, `${stem}_decimal`];
  const partVI = any(PART_VI, LINE_34, LINE_36, ...ratio(LINE_35)) ? read(PART_VI) : {};
  /* "If the result is zero or less, don't complete the rest of this part": then line 36 is 0. */
  if ("33" in partVI) Object.assign(partVI, { 36: num(fields, field(LINE_36)) });
  if (partVI["33"] > 0 && !shown(LINE_36)) blank.push("36");
  const lines = {
    ...read(PAY_LINES),
    ...read(PART_IV_TOTALS),
    ...read([["27", LINE_27]]),
    ...partVI,
    ...(any([], LINE_34, ...ratio(LINE_35))
      ? { ...read([["34", LINE_34]]), ...ratioOf(fields, LINE_35, "35") }
      : {}),
    ...(any(PART_VII, ...ratio(LINE_39))
      ? { ...read(PART_VII), ...ratioOf(fields, LINE_39, "39") }
      : {}),
    ...(any(PART_VIII) ? read(PART_VIII) : {}),
    ...(any(PART_IX) ? read(PART_IX) : {}),
  };
  return { lines, blank };
}

const ALL_LINES: ReadonlyArray<readonly [string, string, ...unknown[]]> = [
  ...PAY_LINES,
  ...PART_IV_TOTALS,
  ...[["27", LINE_27] as const, ["34", LINE_34] as const, ["36", LINE_36] as const],
  ...PART_VI,
  ...PART_VII,
  ...PART_VIII,
  ...PART_IX,
];
function suffixOf(name: string): string {
  const found = ALL_LINES.find(([each]) => each === name);
  if (found === undefined) throw new Error(`no line ${name}`);
  return found[1];
}

const decimalOf = (lines: Lines, name: string): Dafny =>
  law.Decimal.create_Decimal(big(lines[name]), big(lines[`${name}p`]));

function snapshotOf(lines: Lines | undefined): Dafny {
  if (lines === undefined) return law.ReturnSnapshot.create_NoForm();
  const pick = (...names: string[]): Dafny[] => names.map((name) => big(lines[name]));
  const partIV = law.PartIV.create_PartIV(
    seqOf(pick(...PAY_LINES.map(([name]) => name))),
    ...pick("20a", "20b", "22g", "24", "25", "26"),
  );
  const employer =
    "34" in lines
      ? law.EmployerLines.create_EmployerLines(...pick("34"), decimalOf(lines, "35"))
      : law.EmployerLines.create_NoEmployerLines();
  return law.ReturnSnapshot.create_Form2555(
    partIV,
    ...pick("27"),
    "28" in lines
      ? law.PartVI.create_PartVI(
          ...pick("28", "29b", "30", "31", "32", "33"),
          employer,
          ...pick("36"),
        )
      : law.PartVI.create_NoPartVI(),
    "37" in lines
      ? law.PartVII.create_PartVII(
          ...pick("37", "38"),
          decimalOf(lines, "39"),
          ...pick("40", "41", "42"),
        )
      : law.PartVII.create_NoPartVII(),
    "43" in lines
      ? law.PartVIII.create_PartVIII(...pick("43", "44", "45"))
      : law.PartVIII.create_NoPartVIII(),
    "46" in lines
      ? law.PartIX.create_PartIX(...pick("46", "47", "48", "49", "50"))
      : law.PartIX.create_NoPartIX(),
  );
}

/* === Violations === */

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

const textOf = (found: Violation[]): string =>
  found.map((each) => `${each.clause}: law ${each.law}, return ${each.engine}`).join("; ");

const violationsOf = (found: Dafny): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => ({
    clause: found[index].dtor_clause.toVerbatimString(false),
    law: found[index].dtor_expected.toNumber(),
    engine: found[index].dtor_actual.toNumber(),
  }));

interface Person {
  input: FactsInput;
  /* Undefined: the engine files no Form 2555 for the person. */
  lines: Lines | undefined;
}

const checkPerson = (input: FactsInput, lines: Lines | undefined): Violation[] =>
  violationsOf(checks.Check__IRC__911(factsOf(input), snapshotOf(lines)));

const peopleOf = (people: Person[]): Dafny =>
  seqOf(
    people.map(({ input, lines }) => law.Person.create_Person(factsOf(input), snapshotOf(lines))),
  );

const checkReturn = (
  people: Person[],
  line8d: number,
  line24j: number,
  household = "OneHousehold",
): Violation[] =>
  violationsOf(
    checks.Check__IRC__911__Return(
      peopleOf(people),
      law.Household[`create_${household}`](),
      big(line8d),
      big(line24j),
    ),
  );

/* === The tax of § 911(f) === */

const STATUSES: Record<string, string> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

interface TaxInput {
  status: string;
  taxableIncome: number;
  qualifiedDividends: number;
  netCapitalGain: number;
  /* Schedule D lines 18 and 19. */
  gainAt28?: number;
  gainAt25?: number;
  /* Form 4952 lines 4g and 4e. */
  elected?: number;
  gainFromInvestmentProperty?: number;
}

/* The facts of the § 1(h) module. Lines 18 and 19 are its results, so their losses are already in them. */
function taxedReturnOf(input: TaxInput): Dafny {
  const gains = dafny.IRC__001h__CapitalGains;
  const noBuildings = [seqOf([]), big(0), big(0), big(0)];
  const facts = gains.Facts.create_Facts(
    big(TAX_YEAR),
    dafny.TaxCore.FilingStatus[`create_${STATUSES[input.status]}`](),
    big(input.taxableIncome),
    big(input.qualifiedDividends * 100),
    big(input.netCapitalGain),
    big(input.elected ?? 0),
    big(input.gainFromInvestmentProperty ?? 0),
    big(input.gainAt28 ?? 0),
    seqOf([]),
    big(0),
    big(0),
    gains.DepreciatedRealProperty.create_DepreciatedRealProperty(
      ...noBuildings,
      big(input.gainAt25 ?? 0),
    ),
  );
  return law.TaxedReturn.create_TaxedReturn(facts, big(0));
}

function checkTax(input: TaxInput, line45: number, line50: number, line16: number): Violation[] {
  const taxed = taxedReturnOf(input);
  const amounts = [big(line45), big(line50), big(line16)];
  return violationsOf(checks.Check__IRC__911__f__RegularTax(taxed, ...amounts));
}

/* === Readers of a figured return === */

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
function engineGap(form: EvaluatedForm | undefined, fieldIds?: string[]): string | undefined {
  for (const { fieldId, result } of form?.fields ?? []) {
    if (fieldIds !== undefined && !fieldIds.includes(fieldId)) continue;
    if (result === undefined || result.ok) continue;
    const gap = result as { unsupported?: boolean; behindGap?: unknown; reason?: string };
    if (gap.unsupported === true || gap.behindGap !== undefined) return gap.reason ?? "no reason";
  }
  return undefined;
}

interface Filer {
  owner: Owner;
}

/* Each person's Form 2555. The first copy is on the return; the others are made as renderCopies does. */
function formsOf(result: Evaluated): Map<Owner, EvaluatedForm> {
  const info = result.ctx.filingInfo as { form2555Filers?: Filer[] };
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
    (info.form2555Filers ?? []).map(({ owner }, index) => {
      if (index === 0) return [owner, first];
      const filingInfo = spec.copies?.select(result.ctx.filingInfo, index);
      const copy = evaluateForm(FORM, { ...result.ctx, filingInfo }, result.catalog, shared);
      return [owner, copy];
    }),
  );
}

const answersOf = (scenario: Scenario, owner: Owner): Answers | undefined =>
  scenario.facts.find(({ key }) => key === makeForeignEarnedIncomeFactKey(owner))?.value as
    Answers | undefined;

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { scenarios: 0, noFact: 0, forms: 0, noForm: 0, returns: 0, taxes: 0 };
const passing = new Map<string, Person>();
const romanda: { person?: Person } = {};
/* The fields of each form that was checked. */
const printed = new Map<string, Fields>();

interface KnownDifference {
  why: string;
  /* Each line that differs: what the law gives, and what the engine gives. */
  lines: Record<string, [law: number, engine: number]>;
}

const THREE_PLACES =
  "911-RATIO-PLACES: 130,000 × 306/365 is $108,986, as in 26 CFR 1.911-3(f), example 2, and on the IRS page on figuring the exclusion. The engine multiplies by 0.838 (decision A28). Line 44 moves with it, and also takes the exact share (911-LINE44-SHARE-PLACES; the engine's is 0.7263, decision A29)";

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "romanda (taxpayer)": {
    why: THREE_PLACES,
    lines: {
      "2555 line 40": [108_986, 108_940],
      "2555 line 42": [108_986, 108_940],
      "2555 line 43": [108_986, 108_940],
      "2555 line 44": [21_205, 21_197],
      "2555 line 45": [87_781, 87_743],
      "2555 line 47": [41_014, 41_060],
    },
  },
  "romanda (return)": {
    why: "the same: her exclusion is $38 more by the law",
    lines: { "Schedule 1 line 8d": [87_781, 87_743] },
  },
  "case employee and business (taxpayer)": {
    why: "911-LINE44-HOUSING-SHARE: 26 CFR 1.911-6(a) takes back $40,000 × 130,000/200,000 of the business expenses, the share of line 42. The engine takes the share of line 43 (decision A30), which holds $9,100 of housing that the employer paid for",
    lines: { "2555 line 44": [26_000, 27_820], "2555 line 45": [113_100, 111_280] },
  },
  "case employee and business (return)": {
    why: "the same $1,820",
    lines: { "Schedule 1 line 8d": [113_100, 111_280] },
  },
  "case housing above income (taxpayer)": {
    why: "911-LINE36-CAP: housing cost $18,200, pay $5,000, self-employment $5,000. 26 CFR 1.911-4(d)(1) excludes $9,100 as housing. The engine follows the form: line 36 stops at line 34. No tax of 2025 changes. 911-PART-IX-CONDITIONS: $9,100 goes to 2026, and no line of the engine's form holds it",
    lines: {
      "2555 line 36": [9_100, 5_000],
      "2555 line 41": [900, 5_000],
      "2555 line 42": [900, 5_000],
      "2555 Part IX": [1, 0],
    },
  },
  "case carryover only (taxpayer)": {
    why: "911-PART-IX-CONDITIONS: no housing cost amount for 2025, and $2,500 left from 2024. § 911(c)(4)(C) allows the $2,500 up to the limitation of $30,000. The engine follows the form, which says to leave out Part IX, and the $2,500 is lost",
    lines: { "2555 Part IX": [1, 0] },
  },
  "case carryover only (return)": {
    why: "the same",
    lines: { "Schedule 1 line 24j": [2_500, 0] },
  },
  "case all excluded (taxpayer)": {
    why: "911-PART-IX-CONDITIONS: all $15,000 of the income is excluded, so $18,200 of housing goes to 2026 (26 CFR 1.911-4(f), example 6). The engine follows the form and leaves out Part IX, so the next year has no line 46 to start from. No tax of 2025 changes",
    lines: { "2555 Part IX": [1, 0] },
  },
  "case ratio of line 36 (taxpayer)": {
    why: "911-RATIO-PLACES: two thirds of $18,200 is $12,133 (26 CFR 1.911-4(d)(3)). The engine multiplies by 0.667",
    lines: {
      "2555 line 36": [12_133, 12_139],
      "2555 line 41": [137_867, 137_861],
      "2555 line 43": [142_133, 142_139],
      "2555 line 45": [142_133, 142_139],
      "2555 line 46": [6_067, 6_061],
      "2555 line 47": [7_867, 7_861],
      "2555 line 48": [6_067, 6_061],
      "2555 line 50": [6_067, 6_061],
    },
  },
  "case ratio of line 36 (return)": {
    why: "the same $6, from the exclusion to the deduction",
    lines: { "Schedule 1 line 8d": [142_133, 142_139], "Schedule 1 line 24j": [6_067, 6_061] },
  },
  "case residence since June (taxpayer)": {
    why: "§ 911(d)(1)(A): a residence since June 1, 2025 includes an entire taxable year only when 2026 is over. The engine takes a residence that goes on as one that includes an entire year, and asks for no date (dates.ts coversWholeYear). This is an error on a return filed before 2027. The person can wait with Form 2350, or claim on an amended return; then the engine's form is right, but for the three places of line 39",
    lines: { "Form 2555": [0, 1] },
  },
  "case residence since June (return)": {
    why: "the same: an error only on a return filed before the residence covers an entire taxable year",
    lines: { "Schedule 1 line 8d": [0, 86_850] },
  },
  "case revoked, with a housing deduction (taxpayer)": {
    why: "26 CFR 1.911-7(a)(3): the housing deduction needs no election, so a revoked election for pay does not bar it. The engine files no form after a revocation (qualifies.ts revocationCheck)",
    lines: { "Form 2555": [1, 0] },
  },
  "case revoked, with a housing deduction (return)": {
    why: "the same",
    lines: { "Schedule 1 line 24j": [17_757, 0] },
  },
  "case 329 full days (taxpayer)": {
    why: "26 CFR 1.911-2(d)(2): 110 full days, and 219 of the second stay's 393 are in the period: 329. The engine counts every full day that is stated for a stay when the tax home is abroad throughout it, also days after the period: 110 + 393 = 503 (dates.ts fullDaysAbroadWithTaxHome)",
    lines: { "Form 2555": [0, 1] },
  },
  "case 329 full days (return)": {
    why: "the same",
    lines: { "Schedule 1 line 8d": [0, 87_743], "Schedule 1 line 24j": [0, 17_757] },
  },
  "case one stay twice (taxpayer)": {
    why: "a stay of 180 days is entered twice. A day counts once, so the module takes no such facts (ValidFacts). The engine adds 180 + 180 = 360 and files the form",
    lines: { "facts that cannot be": [0, 1] },
  },
  "case rounding of line 36 (taxpayer)": {
    why: "$10,069 × 71,000/200,000 is $3,574.495, under 50 cents. The engine rounds to $3,574.50 first and then up (money.ts roundDollars)",
    lines: {
      "2555 line 36": [3_574, 3_575],
      "2555 line 41": [196_426, 196_425],
      "2555 line 43": [133_574, 133_575],
      "2555 line 45": [133_574, 133_575],
      "2555 line 46": [6_495, 6_494],
      "2555 line 47": [66_426, 66_425],
      "2555 line 48": [6_495, 6_494],
      "2555 line 50": [6_495, 6_494],
    },
  },
  "case rounding of line 36 (return)": {
    why: "the same dollar",
    lines: { "Schedule 1 line 8d": [133_574, 133_575], "Schedule 1 line 24j": [6_495, 6_494] },
  },
};
/* What a return may do and the engine never asks. It is no difference: the engine's return is right. */
const NEVER_ASKED =
  "Notice 2026-25, section 4: a person may use the limits for 2026 on housing in 2025, and the default is the limit for 2025. bair's home is in Manchester, which the 2026 table lists under all cities other than some: $44,200. His housing exclusion is $18,200 by the default, as the engine has it, and $18,726 with the choice";
const met = new Set<string>();
/* True while the made cases run: what is right there does not count as a passed return. */
const made = { running: false, passed: 0 };

function settleKnown(name: string, known: KnownDifference, found: Violation[]): void {
  met.add(name);
  console.log(`KNOWN DIFFERENCE ${name}: ${textOf(found)}. ${known.why}.`);
  const isListed = (each: Violation): boolean =>
    known.lines[each.clause]?.[0] === each.law && known.lines[each.clause]?.[1] === each.engine;
  const others = found.filter((each) => !isListed(each));
  const gone = Object.keys(known.lines).filter(
    (clause) => !found.some((each) => each.clause === clause),
  );
  if (others.length > 0) tracker.recordFail(`${name}: not a known difference: ${textOf(others)}`);
  if (gone.length > 0)
    tracker.recordFail(`${name}: the difference is gone, remove it: ${gone.join(", ")}`);
}

function record(name: string, violations: Violation[]): boolean {
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, violations);
  else if (violations.length > 0) tracker.recordFail(`${name}: ${textOf(violations)}`);
  else if (made.running) made.passed += 1;
  else tracker.recordPass();
  return known === undefined && violations.length === 0;
}

/* Which limits and rules bind on the checked persons. A rule with 0 is reached by made cases only. */
const RULES: ReadonlyArray<[rule: string, reached: (lines: Lines) => boolean]> = [
  [
    "residence or presence for a part of the year (line 31 or 38 under 365)",
    (form) => (form["38"] ?? form["31"]) < 365,
  ],
  ["(b)(2)(A): the limit of line 40 binds on line 42", (form) => form["40"] < form["41"]],
  ["(a)(1): the income of line 41 binds on line 42", (form) => form["41"] <= form["40"]],
  ["(c)(2): the limit of line 29b binds on line 30", (form) => form["29b"] < form["28"]],
  ["(c)(1)(B): the base amount leaves no housing cost amount", (form) => form["33"] === 0],
  [
    "(c)(4)(A): all from the employer (line 35 is 1.000)",
    (form) => form["35"] === 10 ** form["35p"],
  ],
  [
    "(c)(4)(A): a part from the employer",
    (form) => form["35"] > 0 && form["35"] < 10 ** form["35p"],
  ],
  ["911-LINE36-CAP: line 36 is line 34", (form) => form["36"] > 0 && form["36"] === form["34"]],
  ["(c)(4)(A): a housing deduction (line 48)", (form) => form["48"] > 0],
  ["(c)(4)(B): the limitation of line 47 binds on line 48", (form) => form["47"] < form["46"]],
  [
    "(c)(4)(C): the carryover from 2024 is used in full",
    (form) => form["49"] > 0 && form["49"] < form["47"] - form["48"],
  ],
  [
    "(c)(4)(C)(ii): the limitation binds on the carryover",
    (form) => form["49"] > 0 && form["49"] === form["47"] - form["48"],
  ],
  ["(d)(2): income of a business", (form) => form["20a"] + form["20b"] > 0],
  ["(d)(2)(B): the 30 percent (the engine reports a gap)", () => false],
  ["(d)(6): line 44 above 0", (form) => form["44"] > 0],
  ["§ 119: line 25 above 0", (form) => form["25"] > 0],
];
const reached = new Map(RULES.map(([rule]) => [rule, { scenarios: 0, made: 0 }]));

function countRules(lines: Lines): void {
  for (const [rule, isReached] of RULES) {
    const count = reached.get(rule);
    if (count !== undefined && isReached(lines)) count[made.running ? "made" : "scenarios"] += 1;
  }
}

/*
 * § 911(d)(2)(B) needs a reasonable allowance, and no answer states one. The reason to leave the person
 * out; undefined with no material capital. The engine must report a gap there and not an amount.
 */
function capitalGap(
  label: string,
  { business: own, partnership }: Answers,
  form: EvaluatedForm | undefined,
): string | undefined {
  const lines = [own?.capitalMaterial && "20a", partnership?.capitalMaterial && "20b"];
  const wanted = lines.filter((each): each is string => typeof each === "string");
  if (wanted.length === 0) return undefined;
  const gaps = wanted.map((each) => engineGap(form, [field(suffixOf(each))]));
  if (gaps.includes(undefined))
    tracker.recordFail(`${label}: capital is material, and the engine reports no gap on line 20`);
  return `capital is material, and no answer states a reasonable allowance: engine gap: ${gaps[0]?.slice(0, 100)}`;
}

/* One person's form, or undefined when it cannot be checked. */
function sweepPerson(
  scenario: Scenario,
  result: Evaluated,
  owner: Owner,
  form: EvaluatedForm | undefined,
): Person | undefined {
  const label = `${scenario.name} (${owner})`;
  const answers = answersOf(scenario, owner);
  if (answers === undefined) throw new Error(`${label}: no answers`);
  const notRead = answers.cubaTravelViolation
    ? "time in Cuba against the travel rules: no answer splits the days, the pay or the housing"
    : answers.qualifyingPeriod
      ? "the answers name another qualifying period"
      : capitalGap(label, answers, form);
  if (notRead) {
    leftOut.push(`${label}: ${notRead}`);
    return undefined;
  }
  const input = factsInput(answers, result);
  if (!checks.ValidFacts(factsOf(input))) {
    /* Facts that cannot be: the engine must not file a form on them. */
    const filed = { clause: "facts that cannot be", law: 0, engine: form === undefined ? 0 : 1 };
    record(label, [filed]);
    return undefined;
  }
  const fields = fieldsOf(form);
  const { lines, blank } = readLines(fields);
  if (form !== undefined && blank.length > 0) {
    const gaps = blank.map((name) => engineGap(form, [field(suffixOf(name))]));
    if (gaps.includes(undefined)) tracker.recordFail(`${label}: blank: ${blank.join(", ")}`);
    else leftOut.push(`${label}: engine gap: ${gaps[0]?.slice(0, 160)}`);
    return undefined;
  }
  if (form !== undefined) printed.set(label, fields);
  const person = { input, lines: form === undefined ? undefined : lines };
  if (!made.running) counts[form === undefined ? "noForm" : "forms"] += 1;
  if (person.lines !== undefined) countRules(person.lines);
  if (scenario.name === "romanda") romanda.person = person;
  if (record(label, checkPerson(input, person.lines))) passing.set(scenario.name, person);
  return person;
}

function taxInputOf(scenario: Scenario, result: Evaluated): TaxInput {
  const status = scenario.decisions.find(
    ({ decisionKey }) => decisionKey === "decisions.scope.filing_status",
  );
  const gains = [
    line(result, "schedule-d", "0.line.15_net_long_term_gain_loss"),
    line(result, "schedule-d", "1.line.16_combined_gain_loss"),
  ];
  return {
    status: String(status?.decision),
    taxableIncome: line(result, "form-1040", "line.15"),
    qualifiedDividends: line(result, "form-1040", "line.3a"),
    netCapitalGain: filedOn(result, "schedule-d")
      ? Math.max(0, Math.min(...gains))
      : line(result, "form-1040", "line.7a"),
    gainAt28: line(result, "schedule-d", "1.line.18_rate_gain_worksheet_amount"),
    gainAt25: line(result, "schedule-d", "1.line.19_unrecaptured_sec1250_gain"),
    elected: line(result, "form-4952", "0.line.4g_elected_investment_income"),
    gainFromInvestmentProperty: line(
      result,
      "form-4952",
      "0.line.4e_smaller_net_gain_or_capital_gain",
    ),
  };
}

const HOUSEHOLDS = {
  same_household: "OneHousehold",
  apart_beyond_commuting: "ApartBeyondCommuting",
  apart_within_commuting: "ApartWithinCommuting",
};
const householdOf = (scenario: Scenario): string =>
  HOUSEHOLDS[answersOf(scenario, "taxpayer")?.housing?.householdWithSpouse ?? "same_household"];

function sweepReturn(scenario: Scenario, result: Evaluated, people: Person[]): void {
  const label = `${scenario.name} (return)`;
  const schedule1 = result.forms.get("schedule-1");
  const gap = engineGap(schedule1, ["schedule-1.0.line.8d", "schedule-1.1.line.24j"]);
  if (gap !== undefined && filedOn(result, FORM)) {
    leftOut.push(`${label}: engine gap: ${gap.slice(0, 160)}`);
    return;
  }
  const line8d = line(result, "schedule-1", "0.line.8d");
  const line24j = line(result, "schedule-1", "1.line.24j");
  if (!made.running) counts.returns += 1;
  record(label, checkReturn(people, line8d, line24j, householdOf(scenario)));
  if (filedOn(result, FORM) && filedOn(result, "form-6251")) {
    const line7 = fieldsOf(result.forms.get("form-6251"));
    if (hasField(line7, "form-6251.0.line.7_tax_on_line_6"))
      tracker.recordFail(`${label}: Form 6251 line 7 has an amount: compare it`);
  }

  const form1040 = result.forms.get("form-1040");
  if (!hasField(fieldsOf(form1040), "form-1040.line.16")) {
    const why = engineGap(form1040, [
      "form-1040.line.13a",
      "form-1040.line.15",
      "form-1040.line.16",
    ]);
    if (why === undefined)
      tracker.recordFail(`${label}: Form 1040 line 16 is blank with no reason`);
    else leftOut.push(`${scenario.name} (Form 1040 line 16): engine gap: ${why.slice(0, 200)}`);
    return;
  }
  if (!made.running) counts.taxes += 1;
  const line16 = line(result, "form-1040", "line.16");
  const input = taxInputOf(scenario, result);
  const tax = checkTax(input, line8d, line24j, line16);
  record(`${scenario.name} (Form 1040 line 16)`, tax);
}

/* The forms that line 16 reads when a made case adds gains or an election to a scenario without them. */
const investmentForms = ({ facts }: Scenario): string[] => [
  ...(facts.some(({ value }) => (value as { box2b?: number } | null)?.box2b) ? ["schedule-d"] : []),
  ...(facts.some(({ key }) => key.startsWith("investment_interest.")) ? ["form-4952"] : []),
];

async function sweepScenario(scenario: Scenario): Promise<void> {
  const needed = [FORM, "schedule-1", "form-1040", ...investmentForms(scenario)];
  const formIds = [...new Set([...scenario.forms.map(({ formId }) => formId), ...needed])];
  const owners = OWNERS.filter((owner) => answersOf(scenario, owner) !== undefined);
  const result = (await evaluateScenarioForms(scenario, formIds)) as Evaluated;
  const forms = formsOf(result);
  if (filedOn(result, FORM) && [...forms.keys()].some((owner) => !owners.includes(owner)))
    tracker.recordFail(`${scenario.name}: Form 2555 files for a person with no answers`);
  if (owners.length === 0) {
    if (filedOn(result, FORM)) tracker.recordFail(`${scenario.name}: Form 2555 files with no fact`);
    counts.noFact += 1;
    return;
  }
  const people = owners.map((owner) => sweepPerson(scenario, result, owner, forms.get(owner)));
  const checked = people.filter((person) => person !== undefined);
  if (checked.length === people.length) sweepReturn(scenario, result, checked);
  else leftOut.push(`${scenario.name} (return): a person's form was left out`);
}

/* === Made cases, through the engine === */

interface MadeCase {
  name: string;
  base: string;
  /* Changes to the taxpayer's answers. */
  answers: Record<string, unknown>;
  /* The spouse's answers, for a joint return. */
  spouse?: Record<string, unknown>;
  /* Changes to other facts, by key. */
  facts?: Record<string, Record<string, unknown>>;
  /* Identity facts that the base does not have. */
  added?: Record<string, string>;
  /* Investment interest facts that the base does not have. */
  other?: Record<string, number>;
}

const NO_OTHER_PAY = {
  noncash: undefined,
  allowances: undefined,
  otherIncome: undefined,
  excludableMealsAndLodging: undefined,
};
const RESIDENCE = {
  livingQuarters: ["rented_house"],
  nonresidentStatement: false,
  foreignIncomeTaxRequired: true,
  contractTerms: "None",
  visaType: "Work visa",
  visaLimitedStay: false,
};
const business = (grossIncome: number, expenses: number): Record<string, unknown> => ({
  business: { grossIncome, expenses, capitalMaterial: false },
  allSelfEmploymentOnForm: true,
});
const PRIOR = { priorYearHousing: { line46: 12_000, line48: 9_500 } };
const W2 = makeW2FactKey("brightwater-freight");
const DIVIDENDS = makeDividendFactKey("harborview-index");

const MADE_CASES: MadeCase[] = [
  {
    name: "case employee and business",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 100_000, ...business(100_000, 40_000) },
  },
  {
    name: "case material capital",
    base: "bair",
    answers: {
      ...{ ...NO_OTHER_PAY, wages: undefined, allSelfEmploymentOnForm: true },
      business: { grossIncome: 250_000, expenses: 50_000, capitalMaterial: true },
    },
  },
  {
    name: "case housing above income",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 5_000, ...business(5_000, 0) },
  },
  {
    name: "case carryover only",
    base: "bair",
    answers: {
      ...{ ...NO_OTHER_PAY, wages: undefined, ...business(160_000, 20_000), ...PRIOR },
      housing: { expenses: 10_000 },
    },
  },
  {
    name: "case all excluded",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: undefined, ...business(15_000, 2_000) },
  },
  {
    name: "case limitation on the carryover",
    base: "bair",
    answers: {
      ...{ ...NO_OTHER_PAY, wages: undefined, ...business(160_000, 20_000) },
      priorYearHousing: { line46: 20_000, line48: 0 },
    },
  },
  {
    name: "case limitation on the deduction",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: undefined, ...business(140_000, 0) },
  },
  {
    name: "case ratio of line 36",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 100_000, ...business(50_000, 0) },
  },
  {
    name: "case residence before the tax home",
    base: "bair",
    answers: {
      taxHomes: [
        { location: "Tampa, United States", established: "01/01/2010" },
        { location: "Manchester, United Kingdom", established: "02/01/2024" },
      ],
      bonaFideResidence: { ...RESIDENCE, began: "11/15/2023" },
    },
  },
  {
    name: "case residence since June",
    base: "bair",
    answers: {
      taxHomes: [{ location: "Manchester, United Kingdom", established: "06/01/2025" }],
      bonaFideResidence: { ...RESIDENCE, began: "06/01/2025" },
    },
  },
  {
    name: "case residence that ended",
    base: "bair",
    answers: {
      claimsIncomeExclusion: false,
      bonaFideResidence: { ...RESIDENCE, began: "03/01/2023", ended: "09/30/2025" },
    },
  },
  {
    name: "case fewer than 330 days",
    base: "romanda",
    answers: {
      physicalPresence: {
        from: "03/01/2025",
        through: "02/28/2026",
        principalCountry: "Portugal",
        stays: [
          { country: "Portugal", arrived: "03/01/2025", left: "07/30/2025", fullDays: 151 },
          { country: "Portugal", arrived: "10/01/2025", left: "02/28/2026", fullDays: 150 },
        ],
      },
    },
  },
  {
    name: "case revoked, with a housing deduction",
    base: "romanda",
    answers: {
      claimsIncomeExclusion: false,
      revocation: "Foreign earned income exclusion, 2022",
      revocationYear: 2022,
      revocationIrsConsent: false,
    },
  },
  {
    name: "case housing deduction with no exclusion",
    base: "romanda",
    answers: { claimsIncomeExclusion: false },
  },
  {
    name: "case low income",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 40_000, housing: undefined },
    facts: { [W2]: { box1: 100_000 } },
  },
  {
    name: "case gain above taxable income",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 120_000, housing: undefined },
    facts: { [W2]: { box1: 125_000 }, [DIVIDENDS]: { box1a: 90_000, box1b: 90_000 } },
  },
  /* $30,000 of net capital gain: $6,000 of collectibles and $9,000 from depreciated buildings. */
  {
    name: "case gain at 25 and 28 percent",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 130_000, housing: undefined },
    facts: {
      [W2]: { box1: 330_000 },
      [DIVIDENDS]: { box1a: 40_000, box1b: 10_000, box2a: 30_000, box2b: 9_000, box2d: 6_000 },
    },
  },
  /* The capital gain excess with these gains: the engine must report a gap. */
  {
    name: "case gain at 25 and 28 percent above taxable income",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 120_000, housing: undefined },
    facts: {
      [W2]: { box1: 125_000 },
      [DIVIDENDS]: { box1a: 10_000, box1b: 10_000, box2a: 60_000, box2b: 9_000, box2d: 6_000 },
    },
  },
  {
    name: "case investment income election",
    base: "bair",
    answers: { ...NO_OTHER_PAY, wages: 130_000, housing: undefined },
    facts: {
      [W2]: { box1: 330_000 },
      [DIVIDENDS]: { box1a: 40_000, box1b: 10_000, box2a: 30_000 },
    },
    other: {
      "investment_interest.expense_paid": 60_000,
      "investment_interest.elected_qualified_dividends_and_gain": 35_000,
      "investment_interest.investment_expenses": 0,
    },
  },
  {
    name: "case two spouses",
    base: "bair",
    answers: { housing: undefined },
    spouse: { ...NO_OTHER_PAY, wages: 45_000, housing: undefined },
    added: {
      [SPOUSE_KEYS.firstName]: "Mira",
      [SPOUSE_KEYS.lastName]: "Halloran",
      [SPOUSE_KEYS.ssn]: "400-00-2558",
      [SPOUSE_KEYS.dob]: "02/03/1960",
      [SPOUSE_KEYS.occupation]: "Teacher",
    },
  },
  /* 26 CFR 1.911-2(d)(3), example 2, with the dates of 2025 and one day less: 110 + 219 full days. */
  {
    name: "case 329 full days",
    base: "romanda",
    answers: {
      physicalPresence: {
        from: "03/01/2025",
        through: "02/28/2026",
        principalCountry: "Portugal",
        stays: [
          { country: "Portugal", arrived: "03/05/2025", left: "06/24/2025", fullDays: 110 },
          { country: "Portugal", arrived: "07/24/2025", left: "08/22/2026", fullDays: 393 },
        ],
      },
    },
  },
  {
    name: "case leap day",
    base: "romanda",
    answers: {
      claimsIncomeExclusion: false,
      taxHomes: [{ location: "Faro, Portugal", established: "02/01/2024" }],
      physicalPresence: { from: "02/29/2024", through: "02/28/2025", principalCountry: "Portugal" },
    },
  },
  {
    name: "case rounding of line 36",
    base: "bair",
    answers: {
      ...NO_OTHER_PAY,
      wages: 71_000,
      ...business(129_000, 0),
      housing: { expenses: 30_869 },
    },
  },
  /* The same 180 days of a stay, entered twice. */
  {
    name: "case one stay twice",
    base: "romanda",
    answers: {
      physicalPresence: {
        from: "03/01/2025",
        through: "02/28/2026",
        principalCountry: "Portugal",
        stays: [
          { country: "Portugal", arrived: "03/02/2025", left: "08/30/2025", fullDays: 180 },
          { country: "Portugal", arrived: "03/02/2025", left: "08/30/2025", fullDays: 180 },
        ],
      },
    },
  },
];

function madeScenario({ name, base, ...changes }: MadeCase, scenarios: Scenario[]): Scenario {
  const from = scenarios.find((scenario) => scenario.name === base);
  const own = from?.facts.find(({ key }) => key === makeForeignEarnedIncomeFactKey("taxpayer"));
  if (from === undefined || own === undefined) throw new Error(`No scenario ${base}`);
  const change = (key: string): Record<string, unknown> | undefined =>
    key === own.key ? changes.answers : changes.facts?.[key];
  for (const key of Object.keys(changes.facts ?? {}))
    if (!from.facts.some((fact) => fact.key === key)) throw new Error(`${base} has no fact ${key}`);
  const facts = from.facts.map((fact) => {
    const other = change(fact.key);
    return other === undefined
      ? fact
      : { ...fact, value: { ...(fact.value as Record<string, unknown>), ...other } };
  });
  const interest = Object.entries(changes.other ?? {}).map(([key, value]) => ({
    ...own,
    ...{ id: `f-${key}`, category: "investment_income", key, value },
  }));
  if (changes.spouse === undefined) return { ...from, name, facts: [...facts, ...interest] };
  const key = makeForeignEarnedIncomeFactKey("spouse");
  const value = { ...(own.value as Record<string, unknown>), ...changes.spouse };
  const decisions = from.decisions.map((each) =>
    each.decisionKey === "decisions.scope.filing_status"
      ? { ...each, decision: "married_filing_jointly" }
      : each,
  );
  const added = Object.entries(changes.added ?? {}).map(([addedKey, answer]) => ({
    ...own,
    id: `f-${addedKey}`,
    category: "identity",
    key: addedKey,
    value: answer,
  }));
  const spouse = { ...own, id: `f-${key}`, key, value };
  return { ...from, name, facts: [...facts, spouse, ...added], decisions };
}

async function runMadeCases(scenarios: Scenario[]): Promise<void> {
  made.running = true;
  for (const each of MADE_CASES) await sweepScenario(madeScenario(each, scenarios));
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
}

/* === Negative tests === */

const clauseOf = (name: string): string => `2555 line ${name}`;

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause}`,
  );
}

function expectAccepted(name: string, found: Violation[]): void {
  tracker.recordNeg(found.length === 0, `${name}: ${textOf(found)}`);
}

/* Every line of a right form, changed by $1,000 and by $1. More places with the same digits is a wrong ratio. */
function changeEachLine(name: string, { input, lines }: Person): void {
  for (const each of Object.keys(lines ?? {})) {
    for (const change of [1000, 1]) {
      const wrong = { ...lines, [each]: (lines?.[each] ?? 0) + (each.endsWith("p") ? 1 : change) };
      expectClause(
        `${name} line ${each} + ${change}`,
        checkPerson(input, wrong),
        clauseOf(each.replace("p", "")),
      );
    }
  }
}

/*
 * Every amount field of a printed form, changed by $1,000 or filled in where it is blank: the reading must
 * find a line that is missing, or the check another violation.
 */
function changeEachField(name: string, person: Person): void {
  const fields = printed.get(name);
  if (fields === undefined) return tracker.recordNeg(false, `${name}: no printed form`);
  const before = textOf(checkPerson(person.input, person.lines));
  for (const [each, suffix] of ALL_LINES) {
    const id = field(suffix);
    const { lines, blank } = readLines({ ...fields, [id]: num(fields, id) + 1000 });
    const caught = blank.length > 0 || textOf(checkPerson(person.input, lines)) !== before;
    tracker.recordNeg(caught, `${name}: $1,000 more on field ${each} passes`);
  }
}

const without = (lines: Lines | undefined, names: string[]): Lines =>
  Object.fromEntries(Object.entries(lines ?? {}).filter(([name]) => !names.includes(name)));

function changeOnPassingReturns(): void {
  const employee = passing.get("bair");
  const selfEmployed = passing.get("case limitation on the carryover");
  if (employee === undefined || selfEmployed === undefined) {
    tracker.recordNeg(false, "a sample return for the negative tests did not pass");
    return;
  }
  changeEachLine("bair", employee);
  changeEachLine("case limitation on the carryover", selfEmployed);
  changeEachField("bair (taxpayer)", employee);
  const { input, lines } = employee;
  const less = seqOf([payLine("19", 149_000)]);
  expectClause("one pay line", checkPerson({ ...input, pay: less }, lines), "2555 Part IV");
  const moved = {
    ...input,
    taxHomes: seqOf([taxHome("03/01/2023"), taxHome("12/01/2025", false)]),
  };
  expectClause("tax home back in December", checkPerson(moved, lines), "Form 2555");
  const noElection = { ...input, electsPayExclusion: false };
  expectClause("no election for pay", checkPerson(noElection, lines), "2555 Part VII");
  expectClause("no housing", checkPerson({ ...input, housing: NO_HOUSING }, lines), "2555 Part VI");
  expectClause("no form", checkPerson(input, undefined), "Form 2555");
  const noPartVII = without(lines, ["37", "38", "39", "39p", "40", "41", "42"]);
  expectClause("no Part VII", checkPerson(input, noPartVII), "2555 Part VII");
  const noPartIX = without(selfEmployed.lines, ["46", "47", "48", "49", "50"]);
  expectClause("no Part IX", checkPerson(selfEmployed.input, noPartIX), "2555 Part IX");
  const noExpenses = {
    ...selfEmployed.input,
    ownBusiness: law.Business.create_Business(cents(125_000), cents(0), false, cents(0), big(0)),
  };
  expectClause("no expenses", checkPerson(noExpenses, selfEmployed.lines), "2555 line 44");
  const people = [employee, employee];
  expectAccepted("two persons", checkReturn(people, 296_400, 0));
  expectClause("line 8d of one", checkReturn(people, 148_200, 0), "Schedule 1 line 8d");
  expectClause("line 24j", checkReturn(people, 296_400, 1), "Schedule 1 line 24j");
  const near = checkReturn(people, 296_400, 0, "ApartWithinCommuting");
  expectClause("both claim housing near each other", near, "2555 Part VI, both spouses");
}

/* === Worked examples and hand figures, on the module alone === */

const NOT_REVOKED = law.Revocation.create_NeverRevoked();
const revoked = (year: number, consent = false): Dafny =>
  law.Revocation.create_Revoked(big(year), consent);
const NO_BUSINESS = law.Business.create_NoBusiness();
const residence = (from: string, through: string, statement = "NoStatement", barred = []): Dafny =>
  law.Test.create_Residence(
    period(from, through),
    law.Statement[`create_${statement}`](),
    seqOf(barred),
  );

/* A citizen abroad since 2023 with $150,000 of wages and no housing. */
const EMPLOYEE: FactsInput = {
  status: law.Status.create_Citizen(),
  taxHomes: seqOf([taxHome("03/01/2023")]),
  test: residence("03/01/2023", "12/31/2025"),
  electsPayExclusion: true,
  payElectionRevoked: NOT_REVOKED,
  housingElectionRevoked: NOT_REVOKED,
  pay: seqOf([payLine("19", 150_000)]),
  ownBusiness: NO_BUSINESS,
  partnership: NO_BUSINESS,
  mealsAndLodging: 0,
  payFor2024: 0,
  roomUnderLimitOf2024: 0,
  housing: NO_HOUSING,
  line46Of2024: 0,
  line48Of2024: 0,
  movingExpenses: 0,
  otherRelatedDeductions: 0,
};

/* The lines that the module asks for, three places on lines 35 and 39; no line 26 means no form. */
function linesByLaw(input: FactsInput): Lines {
  const facts = factsOf(input);
  const form = checks.RequiredForm(facts, law.ReturnSnapshot.create_NoForm());
  if (!checks.ValidFacts(facts)) throw new Error("a hand test has facts that are not valid");
  if (form.is_NoForm) return {};
  const lines: Lines = {};
  const names = [...PART_IV_TOTALS, ...PART_VI, ...PART_VII, ...PART_VIII, ...PART_IX].map(
    ([name]) => name,
  );
  lines["27"] = form.dtor_line27.toNumber();
  for (const part of ["partIV", "partVI", "partVII", "partVIII", "partIX"]) {
    for (const name of [...names, "36"]) {
      const value = form[`dtor_${part}`][`dtor_line${name}`];
      if (value !== undefined) lines[name] = value.toNumber();
    }
  }
  return lines;
}

/* `needed`: hand figures by line. An empty record means that no form files. */
function expectLaw(name: string, input: FactsInput, needed: Lines): void {
  const found = linesByLaw(input);
  const wrong = Object.keys(needed).filter((each) => found[each] !== needed[each]);
  const right =
    Object.keys(needed).length === 0 ? Object.keys(found).length === 0 : wrong.length === 0;
  tracker.recordNeg(
    right,
    `${name}: wanted ${JSON.stringify(needed)}, got ${JSON.stringify(found)}`,
  );
}

function qualifyingTests(): void {
  const on = (change: FactsInput): FactsInput => ({ ...EMPLOYEE, ...change });
  const homes = (...each: Dafny[]): Dafny => seqOf(each);
  expectLaw("full year", EMPLOYEE, { 26: 150_000, 40: 130_000, 42: 130_000, 45: 130_000 });
  const treaty = law.Status.create_ResidentFromTreatyCountry();
  const other = law.Status.create_OtherResident();
  expectLaw("treaty national", on({ status: treaty }), { 42: 130_000 });
  expectLaw("other resident alien, residence test", on({ status: other }), {});
  for (const statement of ["HeldNotTaxable", "NotDecided"])
    expectLaw(statement, on({ test: residence("03/01/2023", "12/31/2025", statement) }), {});
  const taxable = residence("03/01/2023", "12/31/2025", "HeldTaxable");
  expectLaw("statement held wrong", on({ test: taxable }), { 42: 130_000 });
  const abode = taxHome("03/01/2023", true, true);
  expectLaw("abode in the United States", on({ taxHomes: homes(abode) }), {});
  const zone = law.TaxHome.create_TaxHome(dateOf(timeOf("03/01/2023")), true, true, true);
  expectLaw("combat zone", on({ taxHomes: homes(zone) }), { 42: 130_000 });

  /*
   * 26 CFR 1.911-3(d)(3): residence from November 1, 1982 to March 31, 1984 has 91 days in 1984. In
   * 2025, a year with no leap day: 90 days.
   */
  const ended = residence("11/01/2023", "03/31/2025");
  const left = on({ test: ended, taxHomes: homes(taxHome("11/01/2023")) });
  expectLaw("left in March", left, { 40: 32_055 });
  /*
   * Line 31 instructions: from August 14 it is 140 days. The IRS page on
   * figuring the exclusion (irs.gov/node/1480) has the same dates: "$49,863 (140/365 x $130,000)".
   */
  const arrived = residence("08/14/2025", "01/31/2027");
  const august = on({ test: arrived, taxHomes: homes(taxHome("08/14/2025")) });
  expectLaw("since August 14, with all of 2026", august, { 40: 49_863 });
  // The tax home goes back to the United States on July 1, and the residence goes on: not "throughout".
  const back = homes(taxHome("03/01/2023"), taxHome("07/01/2025", false));
  expectLaw("tax home back in July", on({ taxHomes: back }), {});
  const twice = homes(taxHome("03/01/2023"), taxHome("07/01/2024", false), taxHome("02/01/2025"));
  expectLaw("no part with an entire year", on({ taxHomes: twice }), {});
  // § 911(d)(8)(A)(iii): 30 days against the travel rules leave 335.
  const barred = [period("05/01/2025", "05/30/2025")] as never[];
  const cuba = on({ test: residence("03/01/2023", "12/31/2025", "NoStatement", barred) });
  expectLaw("30 barred days", cuba, { 40: 119_315 });

  // § 911(d)(4): present for 100 days, then war.
  const waiver = law.Test.create_Waiver(period("02/01/2025", "05/11/2025"));
  const fled = on({ test: waiver, taxHomes: homes(taxHome("02/01/2025")) });
  expectLaw("waiver", fled, { 40: 35_616 });
}

/* 26 CFR 1.911-2(d)(3), example 2: 110 + 220 full days in the period from March 2, 1982. */
function presenceTests(): void {
  const stays = seqOf([
    stay("03/06/1982", "06/25/1982", 110, true),
    stay("06/30/1982", "07/19/1982", 0, false),
    stay("07/24/1982", "08/22/1983", 393, true),
    stay("09/05/1983", "01/01/1984", 117, true),
  ]);
  const homes = seqOf([taxHome("03/05/1982")]);
  const daysIn = (from: string, through: string): number =>
    checks.Clause__911__d__1__B__FullDays(homes, period(from, through), stays).toNumber();
  const first = daysIn("03/02/1982", "03/01/1983");
  const second = daysIn("01/21/1983", "01/20/1984");
  tracker.recordNeg(first === 330 && second === 330, `regulation's example: ${first}, ${second}`);
  tracker.recordNeg(daysIn("03/01/1982", "02/28/1983") === 329, "one day earlier is not 329");

  const present = (from: string, through: string, fullDays: number, barred = false): FactsInput => {
    const whole = period(from, through);
    const one = law.Stay.create_Stay(whole, big(fullDays), true, barred);
    return {
      ...EMPLOYEE,
      status: law.Status.create_OtherResident(),
      taxHomes: seqOf([taxHome(from)]),
      test: law.Test.create_Presence(whole, seqOf([one])),
    };
  };
  // 306 days.
  expectLaw("330 days", present("03/01/2025", "02/28/2026", 330), { 40: 108_986 });
  expectLaw("329 days", present("03/01/2025", "02/28/2026", 329), {});
  expectLaw("against the travel rules", present("03/01/2025", "02/28/2026", 365, true), {});
  expectLaw("11 months", present("03/01/2025", "01/31/2026", 337), {});
  // From the leap day: 59 days of 2025.
  expectLaw("from February 29", present("02/29/2024", "02/28/2025", 366), { 40: 21_014 });
}

function electionTests(): void {
  const housing = housingOf([expense(40_000)], [place(ALWAYS, GENERAL)]);
  const base = { ...EMPLOYEE, housing };
  const pay = (each: Dafny): FactsInput => ({ ...base, payElectionRevoked: each });
  expectLaw("both elections", base, { 33: 18_200, 36: 18_200, 42: 130_000, 43: 148_200 });
  expectLaw("revoked for 2019", pay(revoked(2019)), { 43: 148_200 });
  const barredPay = { 36: 18_200, 43: 18_200, 45: 18_200 };
  for (const year of [2020, 2024, 2025])
    expectLaw(`revoked for ${year}`, pay(revoked(year)), barredPay);
  expectLaw("with consent", pay(revoked(2022, true)), { 43: 148_200 });
  const housingRevoked = { ...base, housingElectionRevoked: revoked(2022) };
  // Housing from the employer that is not excluded is no deduction.
  expectLaw("housing election revoked", housingRevoked, { 36: 0, 41: 150_000, 43: 130_000 });
}

function incomeTests(): void {
  const kinds: Array<[number, string]> = [
    [1_000, "PensionOrAnnuity"],
    [2_000, "PaidByTheUnitedStates"],
    [3_000, "FromNonexemptTrust"],
    [4_000, "ReceivedTooLate"],
    [5_000, "DistributionOfProfits"],
    [6_000, "EarnedInBarredCountry"],
    [7_000, "NotInThePeriodOrPlace"],
  ];
  const others = kinds.map(([amount, name]) => payLine("23", amount, name));
  const mixed = { ...EMPLOYEE, pay: seqOf([payLine("19", 90_000), ...others]) };
  expectLaw("kinds that do not count", mixed, { 24: 90_000, 26: 90_000, 42: 90_000 });

  const owner = (gross: number, costs: number, allowance: number, tax: number): FactsInput => ({
    ...EMPLOYEE,
    pay: seqOf([]),
    ownBusiness: law.Business.create_Business(
      cents(gross),
      cents(costs),
      true,
      cents(allowance),
      big(tax),
    ),
  });
  // 30 percent of ($200,000 − $14,130) is $55,761. The deductions: $64,130 × 55,761/250,000.
  const most = owner(250_000, 50_000, 100_000, 14_130);
  expectLaw("30 percent", most, { "20a": 55_761, 42: 55_761, 44: 14_304 });
  expectLaw("a lower allowance", owner(250_000, 50_000, 40_000, 14_130), { "20a": 40_000 });
  // Pub. 54, example 3: 30 percent of $54,147. Line 44 is $9,024 there, from 0.1333.
  expectLaw("Pub. 54, example 3", owner(121_842, 67_695, 20_000, 0), { "20a": 16_244, 44: 9_025 });
  // Pub. 54, example 4: a net loss. Line 45 is below 0.
  const loss = owner(146_000, 172_000, 77_000, 0);
  expectLaw("Pub. 54, example 4", loss, { "20a": 77_000, 44: 90_712, 45: -13_712 });

  /*
   * Both rules of § 911(d)(2)(B) use one amount of net profits, after half of the self-employment tax. By the
   * nonfarm optional method (Schedule SE, Part II) that half can be more than the profit: gross $10,000,
   * expenses $9,800, net earnings $6,667, tax $1,020, half $510. No net profits are left, so no limit.
   */
  const optional = owner(10_000, 9_800, 5_000, 510);
  expectLaw("no net profits after half of the tax", optional, { "20a": 5_000, 42: 5_000 });
  expectLaw("net profits of exactly 0", owner(10_000, 9_490, 5_000, 510), { "20a": 5_000 });
  // One dollar of net profits is left: 30 cents.
  expectLaw("net profits of $1", owner(10_000, 9_489, 5_000, 510), { "20a": 0 });
  // Facts that cannot be are a violation, not a pass: an allowance above the gross income.
  const impossible = owner(10_000, 9_800, 10_001, 510);
  expectClause("an allowance above gross", checkPerson(impossible, undefined), "2555 facts");

  // 26 CFR 1.911-3(f), example 2: $10,000 for last year, and $7,192 left under last year's limit.
  const late = { ...EMPLOYEE, payFor2024: 10_000, roomUnderLimitOf2024: 7_192 };
  expectLaw("pay for 2024", late, { 43: 130_000, 45: 137_192 });
  // The IRS page on figuring the exclusion: $20,000 for last year, and $6,500 left under $126,500.
  const bonus = { ...EMPLOYEE, payFor2024: 20_000, roomUnderLimitOf2024: 6_500 };
  expectLaw("bonus for 2024", bonus, { 45: 136_500 });
  // Home since December 31, 2024: no day of 2025 counts, and the pay for 2024 is still excluded.
  const home = {
    ...{ ...late, payFor2024: 10_000, roomUnderLimitOf2024: 26_500 },
    test: residence("03/01/2023", "12/30/2024"),
  };
  expectLaw("pay for 2024, home in 2025", home, { 24: 0, 26: 0, 27: 0, 43: 0, 44: 0, 45: 10_000 });
  tracker.recordNeg(!("40" in linesByLaw(home)), "home in 2025: Part VII is there");
  // § 911(a): only "at the election".
  expectLaw("pay for 2024, no election", { ...home, electsPayExclusion: false }, {});
  expectLaw("pay for 2024, revoked", { ...home, payElectionRevoked: revoked(2025) }, {});

  // The same page: a service business, $150,000, expenses $50,000, half of the tax $7,065.
  const service = {
    ...EMPLOYEE,
    pay: seqOf([]),
    ownBusiness: law.Business.create_Business(
      cents(150_000),
      cents(50_000),
      false,
      cents(0),
      big(7_065),
    ),
  };
  expectLaw("service business", service, { 42: 130_000, 44: 49_456, 45: 80_544 });

  // 26 CFR 1.911-6(b)(3): a moving expense takes the share of both exclusions, 148,200/150,000.
  const housing = housingOf([expense(40_000)], [place(ALWAYS, GENERAL)]);
  const more = seqOf([payLine("19", 200_000)]);
  const moved = { ...EMPLOYEE, pay: more, housing, movingExpenses: 10_000 };
  expectLaw("moving expenses", moved, { 43: 148_200, 44: 7_410 });
}

function housingTests(): void {
  const on = (housing: Dafny, change: FactsInput = {}): FactsInput => ({
    ...EMPLOYEE,
    ...change,
    housing,
  });
  const kinds: Array<[number, string]> = [
    [25_000, "HomeNearestToTheTaxHome"],
    [5_000, "SecondHomeForAdverseConditions"],
    [100, "AnotherHome"],
    [200, "InterestTaxesOrCooperative"],
    [300, "LavishOrExtravagant"],
    [400, "HomeInBarredCountry"],
  ];
  const all = kinds.map(([amount, name]) => expense(amount, name));
  expectLaw("kinds of expenses", on(housingOf(all, [place(ALWAYS, GENERAL)])), {
    28: 30_000,
    33: 9_200,
  });
  const allowance = housingOf([expense(40_000)], [place(ALWAYS, GENERAL)], true, 8_200);
  expectLaw("allowance of the United States", on(allowance), { 33: 10_000 });

  // Notice 2025-16: London $67,000. Notice 2026-25, section 4: $68,600 for 2025 too, if the person chooses.
  const london = (uses: boolean): Dafny =>
    housingOf(
      [expense(80_000)],
      [place(ALWAYS, adjusted(67_000, 183.56), adjusted(68_600, 187.95), uses)],
    );
  expectLaw("London", on(london(false)), { "29b": 67_000, 33: 46_200 });
  expectLaw("London, limit of 2026", on(london(true)), { "29b": 68_600, 33: 47_800 });
  // Manchester is in no row of the 2025 notice. In the notice for 2026 it is one of "All cities".
  const manchester = place(ALWAYS, GENERAL, adjusted(44_200, 121.1), true);
  const byDefault = place(ALWAYS, GENERAL, adjusted(44_200, 121.1), false);
  expectLaw("Manchester, default", on(housingOf([expense(39_526)], [byDefault])), {
    "29b": 39_000,
    33: 18_200,
  });
  expectLaw("Manchester, limit of 2026", on(housingOf([expense(39_526)], [manchester])), {
    "29b": 44_200,
    33: 18_726,
  });
  // 100 days in London and 265 elsewhere: $18,356 + $28,315.
  const places = [
    place(period("01/01/2025", "04/10/2025"), adjusted(67_000, 183.56)),
    place(period("04/11/2025", "12/31/2025"), GENERAL),
  ];
  expectLaw("two places", on(housingOf([expense(80_000)], places)), { "29b": 46_671, 33: 25_871 });

  // Pub. 54: housing $18,000, half of the income from self-employment. $9,000 and $9,000.
  const half = {
    pay: seqOf([payLine("19", 80_000)]),
    ownBusiness: law.Business.create_Business(cents(80_000), cents(0), false, cents(0), big(0)),
  };
  const shared = housingOf([expense(38_800)], [place(ALWAYS, GENERAL)]);
  expectLaw("half of the income", on(shared, half), {
    33: 18_000,
    36: 9_000,
    46: 9_000,
    48: 9_000,
  });
}

/*
 * Lines 35 and 39: "rounded to at least three places". The filer picks them; the rounding is exact.
 * Line 40 takes the fraction: 130,000 × 200/365.
 */
function placesTests(): void {
  const input = {
    ...EMPLOYEE,
    test: residence("01/01/2024", "07/19/2025"),
    taxHomes: seqOf([taxHome("01/01/2024")]),
  };
  const formWith = (digits: number, places: number): Lines => {
    const line40 = 71_233;
    const partIV = Object.fromEntries([...PAY_LINES, ...PART_IV_TOTALS].map(([name]) => [name, 0]));
    return {
      ...partIV,
      ...{ 19: 150_000, 24: 150_000, 26: 150_000, 27: 150_000 },
      ...{ 37: 130_000, 38: 200, 39: digits, "39p": places, 40: line40, 41: 150_000, 42: line40 },
      ...{ 43: line40, 44: 0, 45: line40 },
    };
  };
  const one = {
    ...input,
    pay: seqOf(PAY_LINES.map(([name]) => payLine(name, name === "19" ? 150_000 : 0))),
  };
  const written: Array<[number, number]> = [
    [548, 3],
    [5_479, 4],
    [54_795, 5],
    [547_945, 6],
  ];
  for (const [digits, places] of written)
    expectAccepted(`${places} places`, checkPerson(one, formWith(digits, places)));
  const byThreePlaces = { ...formWith(548, 3), 40: 71_240, 42: 71_240, 43: 71_240, 45: 71_240 };
  expectClause("line 40 by three places", checkPerson(one, byThreePlaces), "2555 line 40");
  expectClause("cut, not rounded", checkPerson(one, formWith(547, 3)), "2555 line 39");
  expectClause("2 places", checkPerson(one, formWith(55, 2)), "2555 line 39 places");
}

/* === The tax of § 911(f), by hand === */

/* The facts of the minimum tax module, all 0 but these. */
function minimumTaxFacts(change: Record<string, unknown>): Dafny {
  const create = minimumTax.Facts.create_Facts;
  const names = (/\(([^)]*)\)/.exec(String(create))?.[1] ?? "")
    .split(",")
    .map((each) => each.trim());
  const wells = minimumTax.Wells.create_Wells(
    ...Array.from({ length: minimumTax.Wells.create_Wells.length }, () => big(0)),
  );
  const flags = ["itemizes", "independentProducer", "claimsCreditWithoutForm1116"];
  const plain = (name: string): Dafny => {
    if (name.endsWith("Wells")) return wells;
    return flags.includes(name) ? false : big(0);
  };
  return create(...names.map((name) => (name in change ? toDafny(change[name]) : plain(name))));
}

function taxTests(): void {
  /*
   * Taxable income $25,000 and lines 45 and 50 of $108,986 and $15,257, single. The worksheet: the tax on
   * $149,243 less the tax on $124,243, all at 24 percent.
   */
  const single = { status: "single", qualifiedDividends: 0, netCapitalGain: 0 };
  const income = { ...single, taxableIncome: 25_000 };
  expectAccepted("line 16 by hand", checkTax(income, 108_986, 15_257, 6_000));
  expectClause("line 16 + 1", checkTax(income, 108_986, 15_257, 6_001), "1040 line 16");
  // The tax without § 911(f) would be $2,762.
  expectClause("no stacking", checkTax(income, 108_986, 15_257, 2_762), "1040 line 16");
  expectAccepted("no taxable income", checkTax({ ...single, taxableIncome: 0 }, 108_986, 0, 0));
  // The row 25,000 to 25,050 of the Tax Table.
  expectAccepted("nothing excluded", checkTax(income, 0, 0, 2_765));
  const below = checkTax({ ...single, taxableIncome: -1 }, 0, 0, 0);
  expectClause("taxable income below 0", below, "1040 line 16 facts");
  // $100,000 of gain on $90,000 of taxable income: $10,000 of excess. $90,000 at 15 percent.
  const gains = { ...single, taxableIncome: 90_000, netCapitalGain: 100_000 };
  expectAccepted("gain above taxable income", checkTax(gains, 130_000, 0, 13_500));
  /*
   * An election of all $40,000 of gain: the tax at the rates on $330,000, 35% less $30,452.75, less the tax
   * on $130,000, $24,047. At the gain rate it would be $53,000.
   */
  const elected = {
    ...{ ...single, taxableIncome: 200_000, netCapitalGain: 40_000 },
    ...{ elected: 40_000, gainFromInvestmentProperty: 40_000 },
  };
  expectAccepted("an election of all gain", checkTax(elected, 130_000, 0, 61_000));
  expectClause("no election", checkTax(elected, 130_000, 0, 53_000), "1040 line 16");
  /* $210,000 at the rates is $44,263. $20,000 of gold at 28% is $5,600, or of a building at 25% $5,000. */
  const gold = { ...single, taxableIncome: 100_000, netCapitalGain: 20_000 };
  expectAccepted("28 percent", checkTax({ ...gold, gainAt28: 20_000 }, 130_000, 0, 25_816));
  expectAccepted("25 percent", checkTax({ ...gold, gainAt25: 20_000 }, 130_000, 0, 25_216));
  expectClause(
    "15 percent",
    checkTax({ ...gold, gainAt28: 20_000 }, 130_000, 0, 23_216),
    "1040 line 16",
  );
  /*
   * $30,000 of gain on $10,000 of taxable income: $20,000 of excess, which takes all $10,000 at 28 percent and
   * $10,000 of the $15,000 at 25. $10,000 of gain is left: $5,000 at 25% and $5,000 at 15%.
   */
  const mixed = {
    ...{ ...single, taxableIncome: 10_000, netCapitalGain: 30_000 },
    ...{ gainAt28: 10_000, gainAt25: 15_000 },
  };
  expectAccepted("an excess with three rates", checkTax(mixed, 200_000, 0, 2_000));
  expectClause("no excess taken", checkTax(mixed, 200_000, 0, 2_500), "1040 line 16");
  /*
   * 1H-ROUND-ONCE. 32% of $216,002 less $22,937 is $46,183.64, and 24% of $126,001 less $7,153 is $23,087.24.
   * The difference is $23,096.40; in whole dollars line by line it is $23,097.
   */
  const uneven = { ...single, taxableIncome: 90_001 };
  expectAccepted("regular tax rounded once", checkTax(uneven, 126_001, 0, 23_096));
  expectAccepted("regular tax rounded by line", checkTax(uneven, 126_001, 0, 23_097));
  for (const wrong of [23_095, 23_098])
    expectClause(`regular tax ${wrong}`, checkTax(uneven, 126_001, 0, wrong), "1040 line 16");

  const status = dafny.TaxCore.FilingStatus.create_Single();
  const amt = (change: Record<string, unknown>, line45: number, line7: number): Violation[] =>
    violationsOf(
      checks.Check__IRC__911__f__MinimumTax(
        minimumTaxFacts({ filingStatus: status, ...change }),
        ...[line45, 0, 0, line7].map(big),
      ),
    );
  // Exemption $88,100. $100,000 above it: 26% of $230,000 less 26% of $130,000.
  const excess = { adjustedGrossIncome: 188_100, taxableIncome: 172_350 };
  expectAccepted("26 percent", amt(excess, 130_000, 26_000));
  // 28% of $248,200 less $4,782, less 26% of $148,200.
  expectAccepted("26 and 28 percent", amt(excess, 148_200, 26_182));
  expectClause("6251 line 7 + 1", amt(excess, 148_200, 26_183), "6251 line 7");
  /*
   * $50,001 above the exemption and $100,005 excluded: 26% of $150,006 is $39,001.56, and of $100,005
   * $26,001.30. The difference is $13,000.26; line by line it is $13,001.
   */
  const unevenAmt = { adjustedGrossIncome: 138_101, taxableIncome: 122_351 };
  expectAccepted("minimum tax rounded once", amt(unevenAmt, 100_005, 13_000));
  expectAccepted("minimum tax rounded by line", amt(unevenAmt, 100_005, 13_001));
  for (const wrong of [12_999, 13_002])
    expectClause(`minimum tax ${wrong}`, amt(unevenAmt, 100_005, wrong), "6251 line 7");
  /* The mixed gain above, with $10,000 above the exemption: again $5,000 at 25% and $5,000 at 15%. */
  const mixedAmt = {
    ...{ adjustedGrossIncome: 98_100, taxableIncome: 10_000, netCapitalGain: 30_000 },
    ...{ gainTaxedAt28Percent: 10_000, unrecaptured1250Gain: 15_000 },
  };
  expectAccepted("minimum tax, an excess with three rates", amt(mixedAmt, 200_000, 2_000));
  const belowZero = amt({ ...excess, qualifiedDividends: -1 }, 130_000, 26_000);
  expectClause("dividends below 0", belowZero, "6251 line 7 facts");
  /*
   * $30,000 of dividends, $20,000 above the exemption: $10,000 of excess. 26% of $130,000, and 15% of
   * $20,000, less 26% of $130,000.
   */
  const dividends = {
    adjustedGrossIncome: 108_100,
    taxableIncome: 25_000,
    qualifiedDividends: 30_000,
  };
  expectAccepted("dividends above the taxable excess", amt(dividends, 130_000, 3_000));
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  console.log(`2025 scenarios: ${counts.scenarios}`);
  console.log(`With no Form 2555 fact, and no Form 2555: ${counts.noFact}`);
  console.log(`Persons with a Form 2555, every line from 19 on checked: ${counts.forms}`);
  console.log(`Persons with a Form 2555 fact and no form: ${counts.noForm}`);
  console.log(`Returns with Schedule 1 lines 8d and 24j checked: ${counts.returns}`);
  console.log(`Returns with Form 1040 line 16 checked: ${counts.taxes}`);
  const ofScenarios = leftOut.length;
  await runMadeCases(scenarios);
  console.log(`Made cases: ${MADE_CASES.length}; checks of them that agree: ${made.passed}`);
  console.log("Forms that reach each rule (scenarios, made cases):");
  for (const [rule, count] of reached)
    console.log(
      `  ${String(count.scenarios).padStart(4)} ${String(count.made).padStart(4)}  ${rule}`,
    );
  console.log(
    `Left out (${ofScenarios} of scenarios, ${leftOut.length - ofScenarios} of made cases):`,
  );
  for (const each of leftOut) console.log(`  - ${each}`);
  changeOnPassingReturns();
  const { person } = romanda;
  if (person === undefined) tracker.recordNeg(false, "romanda was not checked");
  else changeEachField("romanda (taxpayer)", person);
  qualifyingTests();
  presenceTests();
  electionTests();
  incomeTests();
  housingTests();
  placesTests();
  taxTests();
  console.log(`NEVER ASKED: ${NEVER_ASKED}.`);
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-911");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
