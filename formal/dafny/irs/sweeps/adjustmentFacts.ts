/*
 * The facts of IRC_062_Adjustments, read from a scenario and its figured return. sweep062.ts checks that module
 * with them. sweep072t.ts and sweep408.ts take from them the compensation and the income of § 219, which §§ 408A(c)
 * and 4973(b) read, so that one reader and one set of clauses give an amount to all three.
 *
 * sweep062.ts lists where each field comes from.
 */

import factsMod, { type W2FactValue } from "../../../../engine/src/facts/index.js";
import type { Scenario } from "../../../../engine/tests/types.js";
import type { evaluateScenarioForms } from "../../scripts/savedReturns.js";
import { assertCatalogFieldId } from "../../scripts/sweepHelpers.js";
import { puertoRicoIncome, samoaIncome } from "./excludedIncome.js";

const {
  isRetirementDistributionFactKey,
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

export type Evaluated = Awaited<ReturnType<typeof evaluateScenarioForms>>;
export type FactRow = Scenario["facts"][number];
export type Owner = "taxpayer" | "spouse";

const TAX_YEAR = 2025;
const OTHER_ADJUSTMENTS = ["12", "13", "14", "15", "16", "17", "18", "19a", "23", "25"];
export const PLAN_LINE = "schedule-1.1.line.24f";
export const TOTAL_INCOME = "form-1040.line.9";
export const TAXED_BENEFITS = "form-1040.line.6b";

export const PAY_IN_CENTS = [
  "wages",
  "statutoryEmployeeExpenses",
  "deferredPay",
  "wagesExcludedFromIncome",
  "combatPay",
  "graduateStudyPay",
] as const;
export const PAY_IN_DOLLARS = [
  "alimonyUnderOldAgreement",
  "businessProfit",
  "businessProfitExcluded",
  "scheduleSEEarnings",
  "selfEmploymentTaxDeduction",
  "ownPlanDeduction",
] as const;
export type Pay = Record<(typeof PAY_IN_CENTS)[number] | (typeof PAY_IN_DOLLARS)[number], number>;

export const CONTRIBUTIONS = [
  "traditionalContributions",
  "designatedNondeductible",
  "rothContributions",
  "earlierExcess",
  "earlierExcessTakenOut",
  "planContributions",
  "payFromPlanEmployer",
] as const;
export interface Person extends Pay, Record<(typeof CONTRIBUTIONS)[number], number> {
  educatorExpenses: number;
  attained50: boolean;
  activeParticipant: boolean;
}

export type Status = "Single" | "MFJ" | "MFS" | "HOH" | "QSS";
export interface Exclusion {
  excluded: number;
  denied: number;
}

export interface ReturnFacts {
  taxYear: number;
  filingStatus: Status;
  livedApartAllYear: boolean;
  taxpayer: Person;
  /* Only on a joint return. */
  spouse?: Person;
  spouseActive: boolean;
  marriedHeadOfHousehold: boolean;
  totalIncome: number;
  otherAdjustments: number;
  socialSecurityBenefits: number;
  benefitsInTotalIncome: number;
  taxExemptInterest: number;
  iraDistributionsInTotalIncome: number;
  iraDistributionsWithoutTheDeduction: number;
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

/* What the compiled bundle gives a sweep: the module, TaxCore and its number type. */
interface Compiled {
  M: any;
  T: any;
  BigNumber: new (value: number) => unknown;
}

/* The plain facts as the module's datatypes. */
export function adjustmentDatatypes({ M, T, BigNumber }: Compiled) {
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

  const compensationOf = (person: Person): unknown =>
    M.Compensation.create_Compensation(
      ...PAY_IN_CENTS.map((name) => cents(person[name])),
      ...PAY_IN_DOLLARS.map((name) => int(person[name])),
    );

  const personOf = (person: Person): unknown =>
    M.Person.create_Person(
      cents(person.educatorExpenses),
      person.attained50,
      person.activeParticipant,
      compensationOf(person),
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
      facts.marriedHeadOfHousehold,
      int(facts.totalIncome),
      int(facts.otherAdjustments),
      int(facts.socialSecurityBenefits),
      int(facts.benefitsInTotalIncome),
      int(facts.taxExemptInterest),
      int(facts.iraDistributionsInTotalIncome),
      int(facts.iraDistributionsWithoutTheDeduction),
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

  /* § 219(f)(1), by the module's clause, in cents. */
  const compensationInCents = (person: Person): number =>
    M.__default.Clause__219__f__1__Compensation(compensationOf(person)).toNumber();
  /* § 219(b)(3), by the module's clause, in cents. */
  const planDeductionInCents = (person: Person): number =>
    M.__default
      .Clause__219__b__3__PlanDeduction(
        cents(person.planContributions),
        cents(person.payFromPlanEmployer),
      )
      .toNumber();
  return { int, cents, factsOf, compensationInCents, planDeductionInCents };
}

export interface FieldResult {
  ok: boolean;
  value?: unknown;
  unsupported?: boolean;
  behindGap?: unknown;
  reason?: string;
}

export function readerOf(result: Evaluated) {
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
export type Reader = ReturnType<typeof readerOf>;

export const STATUSES: Record<string, Status> = {
  single: "Single",
  married_filing_jointly: "MFJ",
  married_filing_separately: "MFS",
  head_of_household: "HOH",
  qualifying_surviving_spouse: "QSS",
};

export const total = (amounts: number[]): number =>
  amounts.reduce((sum, amount) => sum + amount, 0);
/* A sum of cents without the noise of binary fractions. */
export const money = (amounts: number[]): number => Math.round(total(amounts) * 100) / 100;

export const w2sOf = (rows: FactRow[], owner: Owner): W2FactValue[] =>
  rows
    .filter((row) => row.category === "wages" && isW2FactKey(row.key))
    .map((row) => row.value as W2FactValue)
    .filter((w2) => (w2.owner ?? "taxpayer") === owner);

export const box12 = (w2s: W2FactValue[], code: string): number =>
  money(
    w2s
      .flatMap((w2) => w2.box12 ?? [])
      .filter((entry) => entry.code === code)
      .map((entry) => entry.amount),
  );

/* § 219(b)(5)(B): 50 before the close of the year. */
export function isFifty(dateOfBirth: unknown): boolean {
  const year = Number(/\d{4}/.exec(String(dateOfBirth ?? ""))?.[0]);
  return TAX_YEAR - year >= 50;
}

export type ByKey = ReadonlyMap<string, unknown>;
export const amountFact = (byKey: ByKey, key: string): number => {
  const value = byKey.get(key);
  return typeof value === "number" ? value : 0;
};

export function payOf(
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
    statutoryEmployeeExpenses: 0,
    deferredPay: Math.max(boxEleven, pensionInBox1),
    wagesExcludedFromIncome: first
      ? amountFact(byKey, OTHER_INCOME_KEYS.medicaidWaiverInW2Box1)
      : 0,
    combatPay: box12(w2s, "Q"),
    graduateStudyPay: 0,
    alimonyUnderOldAgreement: first ? reader.orZero("schedule-1.0.line.2a") : 0,
    businessProfit: Math.round(business?.line3 ?? 0),
    businessProfitExcluded: 0,
    scheduleSEEarnings: Math.round(business?.line6 ?? 0),
    selfEmploymentTaxDeduction: line13 ?? 0,
    ownPlanDeduction: first ? reader.orZero("schedule-1.1.line.16") : 0,
  };
}

export const TAKEN_OUT = [
  "form-5329.0.line.11_traditional_ira_distributions_in_income",
  "form-5329.0.line.12_traditional_ira_prior_excess_distributions",
];

export function personFrom(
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

export const NOTHING: Exclusion = { excluded: 0, denied: 0 };

/* Form 1099-R box 7 of an ordinary distribution from a traditional IRA. */
const ORDINARY_CODES = /^[127]$/;

interface RefiguredDistributions {
  /* Form 1040 line 4b with each contribution of the year as basis, and the part of it that was converted. */
  inIncome: number;
  converted: number;
}

/*
 * Pub. 590-B, Worksheet 1-1. Undefined when the facts do not settle it: two persons with IRAs, a payment with another
 * code, a rollover or a repayment, or no value at the end of the year.
 */
export function refiguredDistributions(rows: FactRow[]): RefiguredDistributions | undefined {
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const paid = rows
    .filter((row) => isRetirementDistributionFactKey(row.key))
    .map((row) => row.value as { box1: number; box7: string; box7IraSepSimple: boolean })
    .filter((row) => row.box7IraSepSimple);
  const holders = (["taxpayer", "spouse"] as const).flatMap(
    (owner) => readTraditionalIraFact(byKey, owner) ?? [],
  );
  const [holder] = holders;
  if (holders.length !== 1 || holder.yearEndValue === undefined) return undefined;
  const unusual = [holder.rolledOver, holder.repaymentsIn2025, holder.earlierWorksheetBasis];
  if (total(unusual.map((amount) => amount ?? 0)) > 0) return undefined;
  if (!paid.every((row) => ORDINARY_CODES.test(row.box7))) return undefined;
  const all = total(paid.map((row) => row.box1));
  const converted = holder.convertedToRoth ?? 0;
  if (all === 0 || converted > all) return undefined;
  const basis = (holder.basisPriorYears ?? 0) + (holder.contributions ?? 0);
  const share = Math.max(0, 1 - basis / (holder.yearEndValue + all));
  return { inIncome: Math.round(all * share), converted: Math.round(converted * share) };
}

export function readFacts(scenario: Scenario, result: Evaluated, reader: Reader): ReturnFacts {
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
    marriedHeadOfHousehold: false,
    totalIncome: orZero(TOTAL_INCOME),
    otherAdjustments: total(adjustments) - orZero(PLAN_LINE),
    socialSecurityBenefits: orZero("form-1040.line.6a"),
    benefitsInTotalIncome: orZero(TAXED_BENEFITS),
    taxExemptInterest: orZero("form-1040.line.2a"),
    iraDistributionsInTotalIncome: orZero("form-1040.line.4b"),
    iraDistributionsWithoutTheDeduction:
      refiguredDistributions(rows)?.inIncome ?? orZero("form-1040.line.4b"),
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

export const NOBODY: Person = {
  ...(Object.fromEntries(
    [...PAY_IN_CENTS, ...PAY_IN_DOLLARS, ...CONTRIBUTIONS].map((name) => [name, 0]),
  ) as Pay & Record<(typeof CONTRIBUTIONS)[number], number>),
  educatorExpenses: 0,
  attained50: false,
  activeParticipant: false,
};

/* A single person with nothing. */
export const NO_FACTS: ReturnFacts = {
  taxYear: TAX_YEAR,
  filingStatus: "Single",
  livedApartAllYear: false,
  taxpayer: NOBODY,
  spouseActive: false,
  marriedHeadOfHousehold: false,
  totalIncome: 0,
  otherAdjustments: 0,
  socialSecurityBenefits: 0,
  benefitsInTotalIncome: 0,
  taxExemptInterest: 0,
  iraDistributionsInTotalIncome: 0,
  iraDistributionsWithoutTheDeduction: 0,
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
