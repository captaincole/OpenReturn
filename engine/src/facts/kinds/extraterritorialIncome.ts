/*
 * Form 8873, the extraterritorial income (ETI) exclusion. "Use this form to
 * figure the amount of extraterritorial income ... excluded from gross income
 * for the tax year" (irs-8873-inst-2025::sec::general-instructions::b01). The
 * exclusion was repealed "generally for transactions after 2004"
 * (eti-repeal::b01); the binding contract exception ended "for tax years
 * beginning after May 17, 2006" (binding-contract-exception::b01). A 2025
 * return can claim it only for "transactions before 2005"
 * (transition-rule::b01) whose receipts fall in 2025.
 *
 * One fact is one Form 8873: one product line (or group) and one method
 * ("Aggregate on one Form 8873 those transactions for which the same method is
 * applied", line-5c::b01). The taxpayer states each amount from the books of
 * the business or rental that earned the receipts. No official document holds
 * them.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * The activity whose schedule takes line 52: "If you are filing Schedule C
 * (Form 1040), enter 'Extraterritorial income exclusion from Form 8873' and
 * the amount on a line in Part V of Schedule C. If you are filing Schedule E
 * (Form 1040), enter 'Form 8873' and the amount on the 'Other' line under
 * Expenses in Part I of Schedule E" (irs-8873-inst-2025::sec::line-52::b01).
 */
export type ExclusionActivity =
  { kind: "business"; businessKey: string } | { kind: "rental"; rentalKey: string };

/* Line 4b: how the foreign economic process requirements were met (foreign-economic::b02). */
export type ForeignDirectCostTest = "fifty_percent" | "eighty_five_percent";

/*
 * Line 5c: the basis of reporting. The engine files one full Form 8873 for
 * each fact, so only the two bases that report on the form itself are
 * offered: (1)(a) "Aggregate on Form 8873", and (2) "Group of transactions"
 * with "a separate Form 8873 for each group" (line-5c::b04). The tabular
 * schedules of (1)(b), (1)(c) are not written (QUESTIONS.md).
 */
export type EtiReportingBasis = "aggregate_on_form" | "group_of_transactions";

/* Lines 6–14: foreign trading gross receipts, as the lines name them (lines-6-through-14::b01). */
export interface ForeignTradingReceipts {
  /* Line 6 (a): sale, exchange or other disposition of qualifying foreign trade property. */
  sale?: number;
  /* Line 7 (b): the part of line 6 from property formerly leased for use outside the United States. */
  saleOfFormerlyLeased?: number;
  /* Line 8 (a) and (b): lease or rental for use by the lessee outside the United States. */
  leaseOrRental?: number;
  /* Line 9 (a): services related and subsidiary to a sale. */
  saleServices?: number;
  /* Line 10 (b): the part of line 9 from property formerly leased. */
  saleServicesOfFormerlyLeased?: number;
  /* Line 11 (a) and (b): services related and subsidiary to a lease. */
  leaseServices?: number;
  /* Line 12 (a): engineering or architectural services for construction projects outside the United States. */
  engineeringOrArchitectural?: number;
  /* Line 13 (a): managerial services provided to unrelated persons. */
  managerial?: number;
  /* Line 14 (b): the parts of lines 6, 9, 12 and 13 attributable to foreign economic processes. */
  foreignEconomicProcesses?: number;
}

/* Lines 17a–17e and 17g of one column: cost of goods sold allocated to the receipts (line-17::b01). */
export interface EtiCostOfGoodsSold {
  inventoryAtBeginning?: number;
  purchases?: number;
  costOfLabor?: number;
  section263aCosts?: number;
  otherCosts?: number;
  inventoryAtEnd?: number;
}

/* Part III, marginal costing: the stated lines 23a, 23b, 25, 26a and 26b (part-iii-marginal-costing::b01). */
export interface EtiMarginalCosting {
  directMaterial: number;
  directLabor: number;
  worldwideGrossReceipts: number;
  worldwideCostOfGoodsSold: number;
  worldwideOtherExpenses: number;
}

/* Line 45's alternative computation: the line whose amount the taxpayer enters (line-45::b01). */
export type EtiAlternativeLine = 33 | 36 | 38 | 42 | 44;

export interface ExtraterritorialIncomeFactValue {
  activity: ExclusionActivity;
  /*
   * Every transaction on this form occurred after September 30, 2000
   * (irs-8873-inst-2025::sec::eligible-transactions::b01). Transactions on or
   * before September 30, 2000 do not qualify for the ETI exclusion.
   */
  transactionsAfterSept302000: boolean;
  /*
   * Every transaction on this form was entered into before January 1, 2005
   * (transition-rule::b01). A form whose transactions are later claims nothing.
   */
  transactionsBefore2005: boolean;
  /* Line 1: the section 942(a)(3) election to leave some receipts out (line-1::b01). */
  elects942a3?: boolean;
  /* Line 2: the election to apply the ETI rules to FSC transactions (line-2::b01). */
  electsFscTransactions?: boolean;
  /* Line 4a: related persons' foreign trading gross receipts, for the one $5 million limit (foreign-economic::b03). Absent: none. */
  relatedPersonsReceipts?: number;
  /* Line 4b: stated when the receipts are over $5 million. */
  foreignDirectCostTest?: ForeignDirectCostTest;
  /* Line 5a: the six-digit principal business activity code (line-5a::b01). */
  businessActivityCode: string;
  /* Line 5b: the product or product line (line-5b::b01). */
  productLine?: string;
  reportingBasis: EtiReportingBasis;
  receipts: ForeignTradingReceipts;
  /* Line 17, column (a), and column (b) for the foreign sale and leasing income. */
  costOfGoodsSold?: {
    foreignTrade?: EtiCostOfGoodsSold;
    foreignSaleAndLeasing?: EtiCostOfGoodsSold;
  };
  /* Line 19, columns (a) and (b) (line-19::b01). */
  otherExpenses?: { foreignTrade?: number; foreignSaleAndLeasing?: number };
  marginalCosting?: EtiMarginalCosting;
  alternativeLine?: EtiAlternativeLine;
  /* Line 50: Schedule C (Form 5713) line 6c plus illegal bribes and kickbacks (line-50::b01). Absent: none. */
  boycottAndBribesReduction?: number;
}

export interface ExtraterritorialIncomeFact {
  key: string;
  value: ExtraterritorialIncomeFactValue;
}

export const EXTRATERRITORIAL_INCOME_CATEGORY = "foreign";
const ETI_PREFIX = "extraterritorial_income.";

export function makeExtraterritorialIncomeFactKey(slug: string): string {
  return `${ETI_PREFIX}${slug}`;
}

export function isExtraterritorialIncomeFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === ETI_PREFIX && parts[1] !== "";
}

const isAmount = (value: unknown) =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const amountsOnly = (value: unknown) =>
  value === undefined || (isRecord(value) && Object.values(value).every(isAmount));

function isActivity(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.kind === "business") return typeof value.businessKey === "string";
  return value.kind === "rental" && typeof value.rentalKey === "string";
}

function hasColumns(value: Record<string, unknown>): boolean {
  const costs = value.costOfGoodsSold;
  const columnsOk =
    costs === undefined ||
    (isRecord(costs) &&
      amountsOnly(costs.foreignTrade) &&
      amountsOnly(costs.foreignSaleAndLeasing));
  return columnsOk && amountsOnly(value.otherExpenses) && amountsOnly(value.marginalCosting);
}

/*
 * In 2025, only transactions after September 30, 2000 (eligible-transactions::b01)
 * and before January 1, 2005 (transition-rule::b01) qualify for the ETI exclusion.
 */
export function hasEligibleEtiTransactionDates(value: ExtraterritorialIncomeFactValue): boolean {
  return value.transactionsAfterSept302000 && value.transactionsBefore2005;
}

function isFactValue(value: unknown): value is ExtraterritorialIncomeFactValue {
  if (!isRecord(value)) return false;
  return (
    isActivity(value.activity) &&
    typeof value.transactionsAfterSept302000 === "boolean" &&
    typeof value.transactionsBefore2005 === "boolean" &&
    typeof value.businessActivityCode === "string" &&
    (value.reportingBasis === "aggregate_on_form" ||
      value.reportingBasis === "group_of_transactions") &&
    isRecord(value.receipts) &&
    amountsOnly(value.receipts) &&
    hasColumns(value) &&
    isAmount(value.relatedPersonsReceipts) &&
    isAmount(value.boycottAndBribesReduction)
  );
}

/* Every Form 8873 fact, in the order recorded (the order of the copies), and the keys Cade must record again. */
export function readExtraterritorialIncomeFacts(facts: ReadonlyArray<FactRow>): {
  forms: ExtraterritorialIncomeFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) =>
      row.category === EXTRATERRITORIAL_INCOME_CATEGORY && isExtraterritorialIncomeFactKey(row.key),
  );
  return {
    forms: rows
      .filter((row) => isFactValue(row.value))
      .map((row) => ({ key: row.key, value: row.value as ExtraterritorialIncomeFactValue })),
    malformedKeys: rows.filter((row) => !isFactValue(row.value)).map((row) => row.key),
  };
}
