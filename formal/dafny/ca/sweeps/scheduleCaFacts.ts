/*
 * Schedule CA (540) for sweep17072.ts: the facts of a return, as plain values, and the lines that the
 * engine printed. Schedule CA (540NR) prints the same columns under other field ids; the engine's own map
 * (fromScheduleCa.ts) gives them the ids of Schedule CA (540).
 *
 * Amounts from a document or an answer are in dollars and cents here. The module takes them in cents.
 */

import catalogFieldIdsMod from "../../../../engine/src/catalogFieldIds.js";
import fieldMapMod from "../../../../engine/src/state/ca/schedule-ca-540nr/fromScheduleCa.js";
import { num } from "../../scripts/sweepHelpers.js";
import {
  californiaStatus,
  dependentOfAnother,
  earnedIncome,
  factValue,
  federalAgi,
  files,
  line,
  linesOf,
  type Evaluated,
  type Fields,
  type Scenario,
} from "./californiaReturns.js";

const { isCatalogFieldId } =
  catalogFieldIdsMod as typeof import("../../../../engine/src/catalogFieldIds.js");
const { SCHEDULE_CA_FIELD_OF } =
  fieldMapMod as typeof import("../../../../engine/src/state/ca/schedule-ca-540nr/fromScheduleCa.js");

/* === The lines of the schedule === */

/* The field of each line, less "schedule-ca." and the name of the column. */
export const LINE_FIELDS = {
  A1a: "0.line.1a",
  A1b: "0.line.1b",
  A1c: "0.line.1c",
  A1d: "0.line.1d",
  A1e: "0.line.1e",
  A1f: "0.line.1f",
  A1g: "0.line.1g",
  A1h: "0.line.1h",
  A1i: "0.line.1i",
  A1z: "0.line.1z",
  A2b: "0.line.2b",
  A3b: "0.line.3b",
  A4b: "0.line.4b",
  A5b: "0.line.5b",
  A6b: "0.line.6b",
  A7a: "0.line.7a",
  B1: "0.line.b1",
  B2a: "0.line.b2a",
  B3: "0.line.b3",
  B4: "0.line.b4",
  B5: "0.line.b5",
  B6: "0.line.b6",
  B7: "0.line.b7",
  B8a: "1.line.b8a",
  B8b: "1.line.b8b",
  B8c: "1.line.b8c",
  B8d: "1.line.b8d",
  B8e: "1.line.b8e",
  B8f: "1.line.b8f",
  B8k: "1.line.b8k",
  B8n: "1.line.b8n",
  B8o: "1.line.b8o",
  B8p: "1.line.b8p",
  B8v: "1.line.b8v",
  B8z: "1.line.b8z",
  B9a: "2.line.b9a",
  B9b1: "2.line.b9b1",
  B9b2: "2.line.b9b2",
  B9b3: "2.line.b9b3",
  B10: "2.line.b10",
  C11: "2.line.c11",
  C12: "2.line.c12",
  C13: "2.line.c13",
  C14: "2.line.c14",
  C15: "2.line.c15",
  C17: "2.line.c17",
  C19a: "2.line.c19a",
  C20: "2.line.c20",
  C21: "2.line.c21",
  C24b: "3.line.c24b",
  C24d: "3.line.c24d",
  C24f: "3.line.c24f",
  C24g: "3.line.c24g",
  C24i: "3.line.c24i",
  C24j: "3.line.c24j",
  C24z: "3.line.c24z",
  C25: "3.line.c25",
  C26: "3.line.c26",
  C27: "3.line.c27",
  P4: "4.page2.medical_line4",
  P5a: "4.page2.taxes_5a",
  P5e: "4.page2.taxes_5e",
  P6: "4.page2.taxes_6",
  P7: "4.page2.taxes_7",
  P8a: "4.page2.interest_8a",
  P8b: "4.page2.interest_8b",
  P8c: "4.page2.interest_8c",
  P8e: "4.page2.interest_8e",
  P9: "4.page2.interest_9",
  P10: "4.page2.interest_10",
  P11: "5.page2.charity_11",
  P12: "5.page2.charity_12",
  P13: "5.page2.charity_13",
  P14: "5.page2.charity_14",
  P15: "5.page2.casualty_15",
  P16: "5.page2.other_deductions_16",
  P17: "5.page2.total_itemized_17",
} as const;
export type LineName = keyof typeof LINE_FIELDS;
export const LINE_NAMES = Object.keys(LINE_FIELDS) as LineName[];

export type Column = "subtractions" | "additions";
export type Columns = Record<Column, number>;
export type ColumnsByLine = Partial<Record<LineName, Columns>>;

/* The field of a column, or undefined when the form has no box there. */
export function columnField(name: LineName, column: Column): string | undefined {
  const fieldId = `schedule-ca.${LINE_FIELDS[name]}_${column}`;
  return isCatalogFieldId(fieldId) ? fieldId : undefined;
}

/* Lines with one amount, in the order of the Dafny snapshot. */
export const AMOUNT_FIELDS = {
  line10A: "schedule-ca.2.line.b10_federal",
  line26A: "schedule-ca.3.line.c26_federal",
  line27A: "schedule-ca.3.line.c27_federal",
  partIILine5eA: "schedule-ca.4.page2.taxes_5e_federal",
  partIILine17A: "schedule-ca.5.page2.total_itemized_17_federal",
  line18: "schedule-ca.5.page2.total_itemized_18_combined",
  line22: "schedule-ca.5.page2.job_expenses_22_total",
  line24: "schedule-ca.5.page2.job_expenses_24_threshold",
  line25: "schedule-ca.5.page2.job_expenses_25_net",
  line26: "schedule-ca.5.page2.total_itemized_26",
  line28: "schedule-ca.5.page2.total_itemized_28",
  line30: "schedule-ca.5.page2.total_itemized_30_standard_or_itemized",
} as const;
export type AmountName = keyof typeof AMOUNT_FIELDS;

export interface ScheduleLines {
  columns: ColumnsByLine;
  amounts: Record<AmountName, number>;
}

/* Which of the two schedules files. */
export const scheduleOf = (result: Evaluated): string | undefined =>
  ["schedule-ca", "schedule-ca-540nr"].find((formId) => files(result, formId));

/* The amounts of the schedule that files, under the field ids of Schedule CA (540). */
export function scheduleFields(result: Evaluated): Fields {
  if (files(result, "schedule-ca")) return linesOf(result, "schedule-ca");
  const prefix = "schedule-ca-540nr.";
  return Object.fromEntries(
    Object.entries(linesOf(result, "schedule-ca-540nr")).flatMap(([fieldId, value]) => {
      const field540 = SCHEDULE_CA_FIELD_OF.get(fieldId.slice(prefix.length));
      return field540 === undefined ? [] : [[`schedule-ca.${field540}`, value]];
    }),
  );
}

/* The box of the schedule that files, for a field id of Schedule CA (540). */
export function fieldOnSchedule(result: Evaluated, fieldId: string): string {
  if (files(result, "schedule-ca")) return fieldId;
  const wanted = fieldId.slice("schedule-ca.".length);
  const found = [...SCHEDULE_CA_FIELD_OF].find(([, field540]) => field540 === wanted);
  if (found === undefined) throw new Error(`Schedule CA (540NR) has no line for ${fieldId}`);
  return `schedule-ca-540nr.${found[0]}`;
}

export function linesOnSchedule(result: Evaluated): ScheduleLines {
  const fields = scheduleFields(result);
  const amount = (name: LineName, column: Column) => {
    const fieldId = columnField(name, column);
    return fieldId === undefined ? 0 : num(fields, fieldId);
  };
  return {
    columns: Object.fromEntries(
      LINE_NAMES.map((name) => [
        name,
        { subtractions: amount(name, "subtractions"), additions: amount(name, "additions") },
      ]),
    ),
    amounts: Object.fromEntries(
      Object.entries(AMOUNT_FIELDS).map(([name, fieldId]) => [name, num(fields, fieldId)]),
    ) as Record<AmountName, number>,
  };
}

/* === The facts of a return === */

const GIFT_KINDS = [
  "cash",
  "property",
  "capitalGain",
  "conservation",
  "cashToOthers",
  "propertyToOthers",
  "capitalGainToOthers",
] as const;
export type Gifts = Record<(typeof GIFT_KINDS)[number], number>;
export const NO_GIFTS = Object.fromEntries(GIFT_KINDS.map((kind) => [kind, 0])) as Gifts;

export interface Alimony {
  amount: number;
  agreement: number;
  /* The year of a change that expressly takes the new law. */
  changed?: number;
}

export interface Move {
  milesToNewWorkplace: number;
  milesToOldWorkplace: number;
  meetsTimeTest: boolean;
  householdGoods: number;
  travel: number;
  miles: number;
  paidByEmployer: number;
}

export interface BusinessParts {
  contractor: Columns;
  federalCredits: number;
  cannabisExpenses: number;
  californiaCredits: number;
  otherForms: Columns;
}

export interface LossCarryover {
  year: number;
  amount: number;
  disaster: boolean;
  freeOfSuspension: boolean;
}

/* Schedule A in the order of the module; undefined when Part II is not used. */
export const SCHEDULE_A_LINES = {
  medicalExpenses: "1_medical_dental_expenses",
  medicalDeduction: "4_net_medical_dental",
  incomeOrSalesTax: "5a_state_local_income_or_sales_tax",
  realEstateTax: "5b_real_estate_taxes",
  personalPropertyTax: "5c_personal_property_taxes",
  taxesWithinTheLimit: "5e_salt_cap",
  otherTaxes: "6_other_taxes_amount",
  mortgageInterest: "8e_total_mortgage_interest_points",
  investmentInterest: "9_investment_interest",
  cashGifts: "11_gifts_cash_check",
  otherGifts: "12_gifts_other_than_cash",
  giftCarryover: "13_gifts_carryover",
  casualtyLoss: "15_casualty_theft_loss",
  otherDeductions: "16_other_itemized_deductions_amount",
} as const;
export type ScheduleA = Record<keyof typeof SCHEDULE_A_LINES, number>;

/* The same lines in column A of Part II, for registered domestic partners: both returns, combined. */
const PARTNERS_SCHEDULE_A: Record<keyof ScheduleA, string> = {
  medicalExpenses: "4.page2.medical_dental_expenses",
  medicalDeduction: "4.page2.medical_line4_federal",
  incomeOrSalesTax: "4.page2.taxes_5a_federal",
  realEstateTax: "4.page2.taxes_5b_federal",
  personalPropertyTax: "4.page2.taxes_5c_federal",
  taxesWithinTheLimit: "4.page2.taxes_5e_federal",
  otherTaxes: "4.page2.taxes_6_federal",
  mortgageInterest: "4.page2.interest_8e_federal",
  investmentInterest: "4.page2.interest_9_federal",
  cashGifts: "5.page2.charity_11_federal",
  otherGifts: "5.page2.charity_12_federal",
  giftCarryover: "5.page2.charity_13_federal",
  casualtyLoss: "5.page2.casualty_15_federal",
  otherDeductions: "5.page2.other_deductions_16_federal",
};

/* The federal lines of Part I, in the order of the module. */
export interface FederalReturn {
  agi: number;
  adjustments: number;
  socialSecurity: number;
  capitalGainOrLoss: number;
  taxRefunds: number;
  unemployment: number;
  netOperatingLoss: number;
  foreignExclusion: number;
  possessionsExclusion: number;
  hsaIncome: number;
  hsaDistributions: number;
  subpartFIncome: number;
  globalIntangibleIncome: number;
  excessBusinessLoss: number;
  educatorExpenses: number;
  hsaDeduction: number;
  whistleblowerFees: number;
  foreignHousing: number;
  studentLoanInterest: number;
  businessIncome: number;
}

export interface ScheduleFacts {
  status: string;
  federal: FederalReturn;
  scheduleA: ScheduleA | undefined;
  sumOfPartnersAgi: number;
  militaryPayOutsideCalifornia: number;
  tribalMilitaryPay: number;
  tribalEarnings: number;
  contractor:
    | { grossIncome: number; selfEmploymentTaxDeduction: number; healthInsurance: number }
    | undefined;
  employerHsaPayments: number;
  hsaInterest: number;
  hsaDividends: number;
  moves: Move[];
  usInterest: number;
  savingsBondExclusion: number;
  tier2RailroadBenefits: number;
  militaryRetirement: [taxpayer: number, spouse: number];
  survivorAnnuity: [taxpayer: number, spouse: number];
  alimonyReceived: Alimony | undefined;
  alimonyPaid: Alimony | undefined;
  canceledHomeLoan: { excludedByFederalLaw: number; insolvency: number };
  employerStudentLoanPayments: number;
  msaRolledIntoHsa: number;
  federalReliefPayments: number;
  educationAccount: { distributed: number; earnings: number };
  studentLoanInterestPaid: number;
  section1231: { gain: number; lossesOfEarlierYears: number };
  business: BusinessParts;
  rentalsAndEntities: BusinessParts;
  trustsAndRemics: Columns;
  farm: BusinessParts;
  stated: ColumnsByLine;
  fromOtherForms: ColumnsByLine;
  partnerAmounts: ColumnsByLine;
  lossCarryovers: LossCarryover[];
  hsaPaidMedicalExpenses: number;
  hsaPaidButNotDeductible: number;
  homeLoans: { interest: number; toBuyOrImprove: number; otherDebt: number; valueOfHome: number };
  investmentInterest: number;
  gifts: Gifts;
  giftsWithHeritageCredit: Gifts;
  collegeAccess: { contribution: number; inFederalDeduction: number };
  conservationIsCapitalGain: boolean;
  employeeExpenses: number;
  taxPreparationFees: number;
  investmentFees: number;
  otherExpenses: number;
  otherItemizedAdjustment: number;
  itemizedAfterTheLimit: number;
  dependentOfAnother: boolean;
  earnedIncome: number;
  spouseItemizes: boolean;
}

const amountOf = (scenario: Scenario, key: string): number => {
  const value = factValue(scenario, key);
  return typeof value === "number" ? value : 0;
};

/* The value of each fact whose key starts with the prefix. */
const valuesOf = <T>(scenario: Scenario, prefix: string): T[] =>
  scenario.facts.filter(({ key }) => key.startsWith(prefix)).map(({ value }) => value as T);

const total = (amounts: number[]): number => amounts.reduce((sum, amount) => sum + amount, 0);
const sub = (amount: number): Columns => ({ subtractions: amount, additions: 0 });
const add = (amount: number): Columns => ({ subtractions: 0, additions: amount });
const signed = (amount: number): Columns => (amount < 0 ? sub(-amount) : add(amount));

/* A line added over each copy of a form: Form 8889 has one for each spouse. */
const overCopies = (result: Evaluated, formId: string, suffix: string): number => {
  num({}, `${formId}.0.${suffix}`);
  const lines = linesOf(result, formId);
  return total(
    Object.entries(lines)
      .filter(([fieldId]) => new RegExp(`^${formId}\\.\\d+\\.${suffix}$`).test(fieldId))
      .map(([, value]) => Number(value)),
  );
};

const isPartnersReturn = (result: Evaluated): boolean => files(result, "schedule-rdp");

/* Reads a federal line, by its form and its place in column A of Schedule CA. */
export type ReadLine = (formId: string, suffix: string, columnA?: string) => number;

/* The federal lines that form FTB 3805V, Part III, adds: Schedule 1 lines 3, 4 and 6, and Schedule E. */
export const federalBusinessIncome = (read: ReadLine): number =>
  total([
    read("schedule-1", "0.line.3", "0.line.b3_federal"),
    read("schedule-1", "0.line.4", "0.line.b4_federal"),
    read("schedule-1", "0.line.6", "0.line.b6_federal"),
    read("schedule-e", "0.line.26_total_income_or_loss"),
    read("schedule-e", "1.line.32_total_partnership_s_corp_income"),
    read("schedule-e", "1.line.40_net_farm_rental_income"),
  ]);

/* Form 4797 lines 7 and 8 in California amounts: Schedule D-1 when it files. */
function section1231Of(result: Evaluated) {
  const formId = files(result, "schedule-d-1") ? "schedule-d-1" : "form-4797";
  return {
    gain: line(result, formId, "0.line.7_net_section_1231_gain_loss"),
    lossesOfEarlierYears: Math.abs(
      line(result, formId, "0.line.8_nonrecaptured_section_1231_losses"),
    ),
  };
}

function federalOf(result: Evaluated): FederalReturn {
  const schedule = scheduleFields(result);
  const partners = isPartnersReturn(result);
  /* Of two partners, column A is Schedule RDP's column D: both returns, combined. */
  const read: ReadLine = (formId, suffix, columnA) =>
    partners && columnA !== undefined
      ? num(schedule, `schedule-ca.${columnA}`)
      : line(result, formId, suffix);
  const schedule1 = (suffix: string, columnA: string) => read("schedule-1", suffix, columnA);
  return {
    agi: federalAgi(result),
    adjustments: schedule1("1.line.26", "3.line.c26_federal"),
    socialSecurity: read("form-1040", "line.6b", "0.line.6b_federal"),
    capitalGainOrLoss: read("form-1040", "line.7a", "0.line.7a_federal"),
    taxRefunds: schedule1("0.line.1", "0.line.b1_federal"),
    unemployment: schedule1("0.line.7", "0.line.b7_federal"),
    netOperatingLoss: schedule1("0.line.8a", "1.line.b8a_federal"),
    foreignExclusion: schedule1("0.line.8d", "1.line.b8d_federal"),
    possessionsExclusion: line(result, "form-4563", "0.line.15_total_exclusion"),
    hsaIncome: schedule1("0.line.8f", "1.line.b8f_federal"),
    hsaDistributions: overCopies(result, "form-8889", "line.16_taxable_hsa_distributions"),
    subpartFIncome: schedule1("0.line.8n", "1.line.b8n_federal"),
    globalIntangibleIncome: schedule1("0.line.8o", "1.line.b8o_federal"),
    excessBusinessLoss: schedule1("0.line.8p", "1.line.b8p_federal"),
    educatorExpenses: schedule1("1.line.11", "2.line.c11_federal"),
    hsaDeduction: schedule1("1.line.13", "2.line.c13_federal"),
    whistleblowerFees: schedule1("1.line.24i", "3.line.c24i_federal"),
    foreignHousing: schedule1("1.line.24j", "3.line.c24j_federal"),
    studentLoanInterest: schedule1("1.line.21", "2.line.c21_federal"),
    businessIncome: federalBusinessIncome(read),
  };
}

function scheduleAOf(result: Evaluated): ScheduleA | undefined {
  const scheduleA = linesOf(result, "schedule-a");
  if (typeof scheduleA["schedule-a.0.line.17_total_itemized_deductions"] !== "number")
    return undefined;
  const partners = isPartnersReturn(result);
  const schedule = scheduleFields(result);
  return Object.fromEntries(
    Object.entries(SCHEDULE_A_LINES).map(([name, suffix]) => [
      name,
      partners
        ? num(schedule, `schedule-ca.${PARTNERS_SCHEDULE_A[name as keyof ScheduleA]}`)
        : num(scheduleA, `schedule-a.0.line.${suffix}`),
    ]),
  ) as ScheduleA;
}

/* === Parts of the facts === */

interface TribalMember {
  exemptIncome?: Array<{ type: string; amount: number }>;
}

/* The exempt income of tribal members, of the given types (form FTB 3504 line 4). */
export const tribalIncome = (scenario: Scenario, types: string[]): number =>
  total(
    valuesOf<TribalMember>(scenario, "ca_tribal_member.")
      .flatMap(({ exemptIncome }) => exemptIncome ?? [])
      .filter(({ type }) => types.includes(type))
      .map(({ amount }) => amount),
  );

interface WageStatement {
  box12?: Array<{ code: string; amount: number }>;
}

/*
 * Employer payments, less an excess that federal income holds already: Form 8889 line 9 above line 8 less
 * line 10 (irs-8889-inst-2025, Excess Employer Contributions).
 */
function employerHsaPayments(scenario: Scenario, result: Evaluated): number {
  const paid = total(
    valuesOf<WageStatement>(scenario, "employer.")
      .flatMap(({ box12 }) => box12 ?? [])
      .filter(({ code }) => code === "W")
      .map(({ amount }) => amount),
  );
  const form8889 = linesOf(result, "form-8889");
  const excess = [0, 1].map((copy) => {
    const read = (suffix: string) => Number(form8889[`form-8889.${copy}.line.${suffix}`] ?? 0);
    const limit = read("8_add_lines_6_and_7") - read("10_qualified_hsa_funding_distributions");
    return Math.max(0, read("9_employer_contributions") - Math.max(0, limit));
  });
  return paid - total(excess);
}

interface WorkMove {
  milesOldHomeToNewWorkplace: number;
  milesOldHomeToOldWorkplace?: number;
  meetsTimeTest?: boolean;
  closelyRelatedInTimeAndPlace?: boolean;
  householdGoods: number;
  travel: {
    fares?: number;
    lodging?: number;
    vehicleMiles?: number;
    gasAndOil?: number;
    parkingAndTolls?: number;
  };
  employerPaidNotInWages?: number;
}

const movesOf = (scenario: Scenario): Move[] =>
  valuesOf<WorkMove>(scenario, "ca_work_move.").map((move) => ({
    milesToNewWorkplace: move.milesOldHomeToNewWorkplace,
    milesToOldWorkplace: move.milesOldHomeToOldWorkplace ?? 0,
    meetsTimeTest: move.meetsTimeTest === true && move.closelyRelatedInTimeAndPlace === true,
    householdGoods: move.householdGoods,
    travel: total([
      move.travel.fares ?? 0,
      move.travel.lodging ?? 0,
      move.travel.gasAndOil ?? 0,
      move.travel.parkingAndTolls ?? 0,
    ]),
    miles: move.travel.vehicleMiles ?? 0,
    paidByEmployer: move.employerPaidNotInWages ?? 0,
  }));

/* 2025: the engine's answer says that an agreement was changed to the new law, not when. */
const YEAR_OF_A_CHANGE = 2025;

function alimonyOf(scenario: Scenario, kind: "received" | "paid"): Alimony | undefined {
  const root = kind === "received" ? "other_income.alimony_received" : "adjustments.alimony_paid";
  const amount = amountOf(scenario, root);
  const date = factValue(scenario, `${root}_agreement_date`);
  if (amount === 0 || typeof date !== "string") return undefined;
  const changed = factValue(scenario, `${root}_agreement_excludes`) === true;
  return {
    amount,
    agreement: Number(date.slice(0, 4)),
    ...(changed ? { changed: YEAR_OF_A_CHANGE } : {}),
  };
}

interface CanceledDebt {
  form1099CKey: string;
  kind: string;
  insolventBefore?: boolean;
}

/* The home loan that Form 982 line 1e excludes, and the insolvency that no other debt uses. */
function canceledHomeLoanOf(scenario: Scenario) {
  const debts = valuesOf<CanceledDebt>(scenario, "canceled_debt.");
  const canceled = (debt: CanceledDebt) =>
    (factValue(scenario, debt.form1099CKey) as { box2?: number } | undefined)?.box2 ?? 0;
  const home = debts.filter(({ kind }) => kind === "principal_residence");
  const others = debts.filter(
    (debt) => debt.insolventBefore === true && debt.kind !== "principal_residence",
  );
  const worksheet = factValue(scenario, "debt_relief.insolvency") as
    { totalLiabilities: number; totalAssetsValue: number } | undefined;
  const insolvent = home.some(({ insolventBefore }) => insolventBefore === true);
  const extent =
    worksheet === undefined
      ? 0
      : Math.max(0, worksheet.totalLiabilities - worksheet.totalAssetsValue);
  return {
    excludedByFederalLaw: total(home.map(canceled)),
    insolvency: insolvent ? Math.max(0, extent - total(others.map(canceled))) : 0,
  };
}

/* === Lines 3, 5 and 6 === */

/* What each federal credit takes off the deductions of the same costs, on the credit's own form. */
const FEDERAL_CREDITS: Array<[formId: string, suffix: string]> = [
  ["form-5884", "0.line.2_add_lines"],
  ["form-6765", "1.line.28_subtract_27_from_13_or_26"],
  ["form-8820", "0.line.2a_credit_amount_dollars"],
  ["form-8826", "0.line.8_total_disabled_access_credit_dollars"],
  ["form-8941", "0.line.12_smaller_of_9_or_11"],
];

/* The California credits of the business itself; line 3 of form FTB 3547 is a partnership's. */
const CALIFORNIA_CREDITS: Array<[formId: string, suffix: string]> = [
  ["form-3523", "0.line.17a_regular_credit"],
  ["form-3547", "0.line.2_current_year_credit"],
  ["form-3548", "0.line.4_current_year_credit"],
  ["form-3814", "0.part2.2_credit_at_15_percent"],
  ["form-3820", "0.line.6_credit_amount"],
  ["form-3831", "0.line.1_credit_from_worksheet_1"],
];

const creditTotal = (result: Evaluated, credits: Array<[string, string]>): number =>
  total(credits.map(([formId, suffix]) => line(result, formId, suffix)));

interface Business {
  subjectToSection280E?: boolean;
  expenses?: Record<string, number>;
  otherExpenses?: Array<{ amount: number }>;
}

/*
 * The expenses of each licensed business under IRC § 280E. A cannabis activity names the business; the
 * business says that § 280E applies, or claims the credit of form FTB 3820, which needs a cannabis license.
 */
function cannabisExpenses(scenario: Scenario): number {
  const withCredit = valuesOf<{ activityKey?: string }>(
    scenario,
    "ca_high_road_cannabis.business",
  ).map(({ activityKey }) => activityKey);
  const licensed = scenario.facts
    .filter(({ key }) => key.startsWith("ca_cannabis_activity."))
    .flatMap(({ key, value }) => {
      const { businessKey } = value as { businessKey?: string };
      const business = factValue(scenario, businessKey ?? "") as Business | undefined;
      return business?.subjectToSection280E === true || withCredit.includes(key) ? [business] : [];
    });
  return total(
    licensed.flatMap((business) => [
      ...Object.values(business?.expenses ?? {}),
      ...(business?.otherExpenses ?? []).map(({ amount }) => amount),
    ]),
  );
}

const NO_PARTS: BusinessParts = {
  contractor: sub(0),
  federalCredits: 0,
  cannabisExpenses: 0,
  californiaCredits: 0,
  otherForms: sub(0),
};

/* Schedule D-1 line 38 against Form 4797 line 35: recapture on a business's property. */
const recaptureDifference = (result: Evaluated): number =>
  files(result, "schedule-d-1")
    ? total(
        ["a", "b"].map(
          (column) =>
            line(result, "schedule-d-1", `1.line.38_recapture_amount_col_${column}`) -
            line(result, "form-4797", `1.line.35_recapture_amount_col_${column}`),
        ),
      )
    : 0;

/* Form FTB 3885A lines 8 and 14: California more is a subtraction, less is an addition. */
const depreciation = (result: Evaluated): Columns => ({
  subtractions:
    line(result, "form-3885a", "0.line.8a_california_more") +
    line(result, "form-3885a", "0.line.14a_california_more"),
  additions:
    line(result, "form-3885a", "0.line.8b_california_less") +
    line(result, "form-3885a", "0.line.14b_california_less"),
});

/*
 * Column (c) of the California Schedules K-1, as the owner states it, for the K-1s whose fact key has one of the
 * kinds. Form FTB 3801 holds it when that form files, and no fact divides the form's worksheet.
 */
function k1Adjustment(scenario: Scenario, result: Evaluated, kinds: string[]): number {
  if (files(result, "form-3801")) return 0;
  const entities = scenario.facts.flatMap(({ key }) => {
    const [, kind, id] = /^k1\.(\w+)\.([^.]+)$/.exec(key) ?? [];
    return kinds.includes(kind ?? "") ? [id] : [];
  });
  const holdings = entities.map(
    (id) =>
      factValue(scenario, `k1.holding.${id}`) as
        { californiaScheduleEAdjustment?: number } | undefined,
  );
  return Math.round(total(holdings.map((each) => each?.californiaScheduleEAdjustment ?? 0)));
}

const addColumns = (first: Columns, second: Columns): Columns => ({
  subtractions: first.subtractions + second.subtractions,
  additions: first.additions + second.additions,
});

function businessParts(scenario: Scenario, result: Evaluated) {
  const farmOnly = files(result, "schedule-f") && !files(result, "schedule-c");
  const credits = {
    federalCredits: creditTotal(result, FEDERAL_CREDITS),
    californiaCredits: creditTotal(result, CALIFORNIA_CREDITS),
  };
  const isEmployee =
    factValue(scenario, "ca_employee_classification.classified_as_employee") === true;
  const worksheet = line(
    result,
    "form-3801",
    "1.adjustment_worksheet.2e_schedule_e_california_adjustment",
  );
  const business: BusinessParts = {
    ...NO_PARTS,
    ...(farmOnly ? {} : credits),
    contractor: isEmployee
      ? {
          subtractions: Math.round(amountOf(scenario, "ca_employee_classification.net_profit")),
          additions: Math.round(amountOf(scenario, "ca_employee_classification.net_loss")),
        }
      : sub(0),
    cannabisExpenses: Math.round(cannabisExpenses(scenario)),
    otherForms: signed(recaptureDifference(result)),
  };
  const rentalsAndEntities: BusinessParts = {
    ...NO_PARTS,
    californiaCredits: line(result, "form-3547", "0.line.3_pass_through_credit_k1"),
    otherForms: files(result, "form-3801")
      ? signed(worksheet)
      : addColumns(
          depreciation(result),
          signed(
            k1Adjustment(scenario, result, ["partnership", "foreign_partnership", "s_corporation"]),
          ),
        ),
  };
  return {
    business,
    rentalsAndEntities,
    trustsAndRemics: signed(k1Adjustment(scenario, result, ["trust"])),
    farm: { ...NO_PARTS, ...(farmOnly ? credits : {}) },
  };
}

/* === Stated amounts, and amounts of other forms === */

const COLUMN_NAMES = { subtraction: "subtractions", addition: "additions" } as const;

/* "ca_540.schedule_ca.addition.p2_6" is Part II line 6, column C; "b8b" is Section B line 8b. */
function lineOfAnswer(name: string): LineName {
  const [, part, rest] = /^(p2_|b|c)?(.*)$/.exec(name) ?? [];
  const letter = part === "p2_" ? "P" : (part?.toUpperCase() ?? "A");
  const found = LINE_NAMES.find((each) => each === `${letter}${rest}`);
  if (found === undefined) throw new Error(`no line for the stated amount "${name}"`);
  return found;
}

function statedLines(scenario: Scenario): ColumnsByLine {
  const stated: ColumnsByLine = {};
  for (const { key, value } of scenario.facts) {
    const [, column, name] = /^ca_540\.schedule_ca\.(subtraction|addition)\.(\w+)$/.exec(key) ?? [];
    if (column === undefined || typeof value !== "number") continue;
    const lineName = lineOfAnswer(name);
    stated[lineName] = {
      ...(stated[lineName] ?? sub(0)),
      [COLUMN_NAMES[column as keyof typeof COLUMN_NAMES]]: Math.round(value),
    };
  }
  return stated;
}

interface PartnerAmounts {
  scheduleCa: Record<Column, Record<string, number>>;
}

function partnerLines(scenario: Scenario): ColumnsByLine {
  const [partner] = valuesOf<PartnerAmounts>(scenario, "ca_rdp.partner_california_amounts");
  const lines: ColumnsByLine = {};
  for (const column of ["subtractions", "additions"] as const) {
    for (const [name, amount] of Object.entries(partner?.scheduleCa[column] ?? {})) {
      const lineName = lineOfAnswer(name);
      if (lineName.startsWith("P"))
        throw new Error("a partner states a Part II difference: the sweep has no fact for it");
      lines[lineName] = { ...(lines[lineName] ?? sub(0)), [column]: Math.round(amount) };
    }
  }
  return lines;
}

/* A line as Schedule CA prints it. Used only where no other form or fact has the amount. */
function printedLine(result: Evaluated, name: LineName): Columns {
  return linesOnSchedule(result).columns[name] ?? sub(0);
}

const ZONE_LOSSES: Array<[formId: string, suffix: string]> = [
  ["form-3805z", "0.line.3b_ez_nol_deduction_current_year"],
  ["form-3807", "0.line.3b_nol_deduction_current_year"],
  ["form-3809", "0.line.3b_nol_deduction_current_year"],
];

/*
 * Form FTB 3461. Line 8p takes line 16, or line 17 when a loss of earlier years is on line 14b. Line 8z
 * takes the earlier loss, up to line 15 less the loss of this year (ca-3461-inst-2025, lines 15 to 17).
 */
function excessBusinessLoss(result: Evaluated) {
  const read = (suffix: string) => Math.abs(line(result, "form-3461", `0.line.${suffix}`));
  const earlier = read("14b_prior_year_excess_loss_carryover");
  const thisYear = line(result, "form-3461", "0.line.14a_business_income_or_loss");
  const room = thisYear < 0 ? read("15_threshold_amount") + thisYear : thisYear;
  return {
    adjustment:
      earlier > 0 ? read("17_excess_business_loss_adjustment") : read("16_excess_business_loss"),
    carryoverUsed: earlier > 0 ? Math.max(0, Math.min(earlier, room)) : 0,
  };
}

function linesOfOtherForms(scenario: Scenario, result: Evaluated): ColumnsByLine {
  const [scheduleD, page] = files(result, "schedule-d-540nr")
    ? ["schedule-d-540nr", 0]
    : ["schedule-d-ca", 3];
  const lumpSum =
    line(result, "schedule-g-1", "0.line.6_capital_gain_1099r_box_3") +
    line(result, "schedule-g-1", "0.line.8_ordinary_income_1099r_box_2a");
  const loss = excessBusinessLoss(result);
  const tribal = tribalIncome(scenario, ["per_capita"]);
  const known = tribal + loss.carryoverUsed;
  return {
    A5b: sub(lumpSum),
    A7a: {
      subtractions: line(result, scheduleD, `${page}.line.12a`),
      additions: line(result, scheduleD, `${page}.line.12b`),
    },
    B4: {
      subtractions: line(
        result,
        "schedule-d-1",
        "1.line.21a_federal_exceeds_california_difference",
      ),
      additions: line(result, "schedule-d-1", "1.line.21b_california_exceeds_federal_difference"),
    },
    B8p: add(loss.adjustment),
    B8z: known > 0 ? sub(known) : printedLine(result, "B8z"),
    B9b3: sub(total(ZONE_LOSSES.map(([formId, suffix]) => line(result, formId, suffix)))),
    C12: printedLine(result, "C12"),
  };
}

/* === Losses, home loans and gifts === */

interface Carryover {
  yearOfLoss: number;
  type: string;
  code?: string;
  carryoverFrom2024: number;
}

/* Disasters of 2011 to 2013 with no act of their own (ca-3805v-inst-2025, Declared Disasters, note **). */
const DISASTERS_WITH_NO_ACT = ["47", "48", "52"];

const lossesOf = (scenario: Scenario): LossCarryover[] =>
  valuesOf<Carryover[]>(scenario, "ca_nol.prior_year_carryovers")
    .flat()
    .map(({ yearOfLoss, type, code, carryoverFrom2024 }) => ({
      year: yearOfLoss,
      amount: Math.round(carryoverFrom2024),
      disaster: type === "DIS",
      freeOfSuspension: type === "DIS" && !DISASTERS_WITH_NO_ACT.includes(code ?? ""),
    }))
    .sort((first, second) => first.year - second.year);

function homeLoansOf(scenario: Scenario, result: Evaluated, scheduleA: ScheduleA | undefined) {
  const interest = isPartnersReturn(result)
    ? (scheduleA?.mortgageInterest ?? 0)
    : total(
        [
          "interest_form_1098",
          "interest_not_form_1098",
          "interest_on_other_persons_form_1098",
          "points_not_form_1098",
        ].map((name) => Math.round(amountOf(scenario, `mortgage.${name}`))),
      );
  const debt =
    amountOf(scenario, "mortgage.outstanding_principal_form_1098") +
    amountOf(scenario, "mortgage.outstanding_principal_not_form_1098");
  return {
    interest,
    toBuyOrImprove: Math.round(debt),
    otherDebt: 0,
    valueOfHome: Math.round(debt),
  };
}

interface PropertyGift {
  fairMarketValue: number;
  costBasis?: number;
  dateAcquired?: string;
  stateTaxCredit?: number;
  propertyType: string;
}

const DAY_ONE_YEAR_BEFORE = 2024;

/* A gift of property held for more than a year, at its value, less a state tax credit for it. */
function propertyGift(gift: PropertyGift): Gifts {
  const acquired = Number(gift.dateAcquired?.slice(-4) ?? NaN);
  if (!(acquired < DAY_ONE_YEAR_BEFORE))
    throw new Error("a gift with no date before 2024: the sweep cannot tell its limit");
  const amount = gift.fairMarketValue - (gift.stateTaxCredit ?? 0);
  return {
    ...NO_GIFTS,
    [gift.propertyType === "conservation" ? "conservation" : "capitalGain"]: amount,
  };
}

const addGifts = (all: Gifts[]): Gifts =>
  Object.fromEntries(
    GIFT_KINDS.map((kind) => [kind, total(all.map((gifts) => gifts[kind]))]),
  ) as Gifts;

const GIFT_PREFIX = "charitable.noncash_gift.";

function giftsOf(scenario: Scenario, result: Evaluated, scheduleA: ScheduleA | undefined): Gifts {
  if (isPartnersReturn(result)) {
    return {
      ...NO_GIFTS,
      cash: scheduleA?.cashGifts ?? 0,
      property: scheduleA?.otherGifts ?? 0,
    };
  }
  const listed = valuesOf<PropertyGift>(scenario, GIFT_PREFIX).map(propertyGift);
  const others = amountOf(scenario, "charitable.cash_to_other_organizations");
  return addGifts([
    ...listed,
    {
      ...NO_GIFTS,
      cash: amountOf(scenario, "charitable.cash") - others,
      cashToOthers: others,
      property: listed.length > 0 ? 0 : amountOf(scenario, "charitable.noncash"),
    },
  ]);
}

const heritageGifts = (scenario: Scenario): Gifts =>
  addGifts(
    valuesOf<{ federalGiftFactKey?: string }>(scenario, "ca_natural_heritage_contribution.")
      .flatMap(({ federalGiftFactKey }) => federalGiftFactKey ?? [])
      .map((key) => propertyGift(factValue(scenario, key) as PropertyGift)),
  );

/* The credit is 50 percent of the contribution (§ 17053.87(a)). */
const collegeAccessOf = (scenario: Scenario) => ({
  contribution:
    2 *
    ((factValue(scenario, "ca_college_access.certificate") as { credit?: number } | undefined)
      ?.credit ?? 0),
  inFederalDeduction: amountOf(scenario, "ca_college_access.federal_cash_gift_deducted"),
});

/* === All of them === */

/* A servicemember domiciled in another state, by the answer on form 540NR. */
const militaryPayOutsideCalifornia = (scenario: Scenario, result: Evaluated): number =>
  files(result, "schedule-ca-540nr") ? amountOf(scenario, "ca_540nr.military_pay") : 0;

interface PartnerMiscellaneous {
  itemizedDeductions: "none" | { miscellaneous?: Record<string, number> };
}

/* Lines 19 to 21, with the part that a partner states. */
function miscellaneous(scenario: Scenario) {
  const [partner] = valuesOf<PartnerMiscellaneous>(scenario, "ca_rdp.partner_california_amounts");
  const itemized = partner?.itemizedDeductions;
  const partners = itemized === undefined || itemized === "none" ? {} : itemized.miscellaneous;
  const ofPartner = (name: string) => (partners as Record<string, number> | undefined)?.[name] ?? 0;
  return {
    employeeExpenses:
      amountOf(scenario, "misc_deductions.unreimbursed_employee_expenses") + ofPartner("19"),
    taxPreparationFees:
      amountOf(scenario, "misc_deductions.tax_preparation_fees") + ofPartner("20"),
    investmentFees: amountOf(scenario, "misc_deductions.investment_fees"),
    otherExpenses: amountOf(scenario, "misc_deductions.other_expenses") + ofPartner("21"),
  };
}

function hsaFacts(scenario: Scenario, result: Evaluated) {
  const earnings = ["hsa_earnings", "spouse_hsa_earnings"].flatMap((name) =>
    valuesOf<{ interest: number; dividends: number }>(scenario, `ca_540.schedule_ca.${name}`),
  );
  return {
    employerHsaPayments: employerHsaPayments(scenario, result),
    hsaInterest: total(earnings.map(({ interest }) => interest)),
    hsaDividends: total(earnings.map(({ dividends }) => dividends)),
    hsaPaidButNotDeductible: 0,
    hsaPaidMedicalExpenses: overCopies(result, "form-8889", "line.15_qualified_medical_expenses"),
  };
}

function contractorOf(scenario: Scenario): ScheduleFacts["contractor"] {
  const read = (name: string) => amountOf(scenario, `ca_employee_classification.${name}`);
  return factValue(scenario, "ca_employee_classification.classified_as_employee") === true
    ? {
        grossIncome: read("gross_income"),
        selfEmploymentTaxDeduction: read("self_employment_tax_deduction"),
        healthInsurance: read("self_employed_health_insurance"),
      }
    : undefined;
}

/* Form 1098-E box 1. A person who is someone's dependent has no deduction (IRC § 221(c)). */
const studentLoanInterestPaid = (scenario: Scenario): number =>
  factValue(scenario, "student_loan.claimed_as_dependent") === true
    ? 0
    : total(
        scenario.facts
          .filter(({ key }) => /^lender\..*\.student_loan_interest$/.test(key))
          .map(({ value }) => (value as { box1?: number }).box1 ?? 0),
      );

/* Two partners' federal returns, added; else the federal amount. */
const sumOfPartnersAgi = (scenario: Scenario, result: Evaluated): number =>
  isPartnersReturn(result)
    ? line(result, "form-1040", "line.11b") +
      total(
        valuesOf<{ adjustedGrossIncome: number }>(scenario, "ca_rdp.partner_federal_return").map(
          ({ adjustedGrossIncome }) => adjustedGrossIncome,
        ),
      )
    : federalAgi(result);

const itemizingFacts = (scenario: Scenario, result: Evaluated) => {
  const scheduleA = scheduleAOf(result);
  return {
    scheduleA,
    homeLoans: homeLoansOf(scenario, result, scheduleA),
    investmentInterest: files(result, "form-3526")
      ? line(result, "form-3526", "0.line.8_investment_interest_deduction")
      : (scheduleA?.investmentInterest ?? 0),
    gifts: giftsOf(scenario, result, scheduleA),
    giftsWithHeritageCredit: heritageGifts(scenario),
    collegeAccess: collegeAccessOf(scenario),
    conservationIsCapitalGain: true,
    ...miscellaneous(scenario),
    otherItemizedAdjustment: amountOf(scenario, "ca_540.schedule_ca.line_27_amount"),
    itemizedAfterTheLimit: num(scheduleFields(result), "schedule-ca.5.page2.total_itemized_29"),
  };
};

export function factsOf(scenario: Scenario, result: Evaluated): ScheduleFacts {
  const interest = scenario.facts.filter(({ key }) => /^account\..*\.interest$/.test(key));
  return {
    status: californiaStatus(scenario),
    federal: federalOf(result),
    sumOfPartnersAgi: sumOfPartnersAgi(scenario, result),
    militaryPayOutsideCalifornia: militaryPayOutsideCalifornia(scenario, result),
    tribalMilitaryPay: tribalIncome(scenario, ["military"]),
    tribalEarnings: tribalIncome(scenario, ["wages", "military"]),
    contractor: contractorOf(scenario),
    ...hsaFacts(scenario, result),
    moves: movesOf(scenario),
    usInterest: total(interest.map(({ value }) => (value as { box3?: number }).box3 ?? 0)),
    savingsBondExclusion: line(result, "schedule-b", "0.line.3_excludable_savings_bond_interest"),
    tier2RailroadBenefits: 0,
    militaryRetirement: [0, 0],
    survivorAnnuity: [0, 0],
    alimonyReceived: alimonyOf(scenario, "received"),
    alimonyPaid: alimonyOf(scenario, "paid"),
    canceledHomeLoan: canceledHomeLoanOf(scenario),
    employerStudentLoanPayments: 0,
    msaRolledIntoHsa: amountOf(scenario, "hsa.archer_msa.ca_rollover_part"),
    federalReliefPayments: 0,
    educationAccount: { distributed: 0, earnings: 0 },
    studentLoanInterestPaid: studentLoanInterestPaid(scenario),
    section1231: section1231Of(result),
    ...businessParts(scenario, result),
    stated: statedLines(scenario),
    fromOtherForms: linesOfOtherForms(scenario, result),
    partnerAmounts: partnerLines(scenario),
    lossCarryovers: lossesOf(scenario),
    ...itemizingFacts(scenario, result),
    dependentOfAnother: dependentOfAnother(scenario),
    earnedIncome: earnedIncome(result),
    spouseItemizes: factValue(scenario, "filing_status.spouse_itemizes") === true,
  };
}
