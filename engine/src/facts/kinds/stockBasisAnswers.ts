/*
 * Form 7203: an S corporation shareholder's answers that no K-1 prints and
 * the holding (k1Holding.ts) does not hold: each loan to the corporation
 * (Part II), the stock basis adjustments of lines 3i, 3j, 3l, 3m, 8b, 8c and
 * 13, the amounts of the K-1's statement boxes, the Regulations section
 * 1.1367-1(g) election (item E) and the other way the stock was acquired
 * (item D(5)). The shareholder states them; no document
 * prints them. One fact per S corporation K-1, key stock_basis.<K-1 fact key>,
 * category k1 (makeStockBasisFactKey). Every amount is a positive number; a
 * field left out means none.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * One loan from the shareholder to the S corporation (Form 7203 Part II, one
 * column each, irs-7203-inst-2025::sec::part-ii::b01 to ::line-21::b01).
 */
export interface ShareholderLoan {
  /*
   * A formal note (a written instrument) or an open account (advances with no
   * written instrument). An open account above $25,000 at the end of last year
   * is a formal note this year (::part-ii::b01, ::line-17::b01).
   */
  kind: "formal_note" | "open_account";
  /* Line 16: the balance at the start of the corporation's tax year; 0 for a loan made this year. */
  balanceAtStart: number;
  /* Line 17: new loans on this note, or an open account's advances this year (::line-17::b01); absent means none. */
  newLoans?: number;
  /* Line 19: principal repaid this year, interest excluded (::line-19::b01, ::b02); absent means none. */
  principalRepaid?: number;
  /* Line 21: debt basis at the start of the year (last year's line 31); 0 for a loan made this year. */
  debtBasisAtStart: number;
}

/* Stock basis adjustments that no K-1 box gives, positive amounts; absent means none. */
export interface StockBasisAdjustments {
  /* Line 3j: cumulative depletion above the share of the property's basis (::line-3j::b01). */
  excessDepletion?: number;
  /*
   * Line 3i: subpart F and GILTI inclusions from a controlled foreign
   * corporation the S corporation owns, which raise stock basis under section
   * 961(a) (Notice 2020-69, ::line-3i::b01, ::b02). The shareholder figures them
   * from Schedule K-3; asked when the K-1 checks box 14.
   */
  cfcInclusions?: number;
  /* Line 3l: the basis increase from a recapture of a business credit (sections 50(c)(2) and (5)). */
  creditRecapture?: number;
  /* Line 3m: other items that increase stock basis. */
  otherIncreases?: number;
  /* Line 8b: oil and gas depletion claimed, up to the share of the property's basis (::line-8b::b01). */
  oilAndGasDepletion?: number;
  /* Line 8c: the basis reduction for business credits (sections 50(c)(1) and (5), ::line-8c::b01). */
  businessCreditReduction?: number;
  /* Line 13: other decreases to stock basis (::line-13::b01). */
  otherDecreases?: number;
}

/*
 * The amount of a K-1 box printed "STMT", from the attached statement
 * (irs-1120sk1-inst-2025::sec::specific-instructions::b03): a positive amount,
 * the box's total. Asked for a box 16 code (A to F) that moves stock basis.
 */
export interface StatementAmount {
  box: string;
  code?: string;
  amount: number;
}

export interface StockBasisAnswers {
  /*
   * How the stock was acquired when the holding's stockAcquiredAs is "other",
   * in the owner's words (item D(5), irs-7203-inst-2025::sec::item-d::b01).
   */
  stockAcquiredDescription?: string;
  /*
   * A Regulations section 1.1367-1(g) election is in effect for this S
   * corporation: losses and deductions come off basis before nondeductible
   * expenses (item E, ::item-e::b01, ::basis-limitations::b02 to ::b04).
   * Absent means no election.
   */
  section1367Election?: boolean;
  /*
   * Under that election, last year's nondeductible expenses and oil and gas
   * depletion that were more than the stock and debt basis, carried to this
   * year's line 13 (::basis-limitations::b03, ::line-13::b01).
   */
  carriedNondeductibleExpenses?: number;
  adjustments?: StockBasisAdjustments;
  /* The amounts of the K-1's statement boxes that move stock basis. */
  statementAmounts?: StatementAmount[];
  /*
   * Each loan, one Part II column each, in the order given. When present it
   * replaces the holding's one total (loanBalanceAtStart, newLoans,
   * debtBasisAtStart).
   */
  loans?: ShareholderLoan[];
}

const STOCK_BASIS_CATEGORY = "k1";
const STOCK_BASIS_PREFIX = "stock_basis.";

/* The fact for an S corporation K-1: stock_basis.<K-1 fact key>, e.g. stock_basis.k1.s_corporation.harbor. */
export function makeStockBasisFactKey(k1FactKey: string): string {
  return `${STOCK_BASIS_PREFIX}${k1FactKey}`;
}

export function isStockBasisFactKey(key: string): boolean {
  return key.startsWith(STOCK_BASIS_PREFIX) && key.length > STOCK_BASIS_PREFIX.length;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const LOAN_AMOUNTS = ["balanceAtStart", "newLoans", "principalRepaid", "debtBasisAtStart"] as const;

const ADJUSTMENTS = [
  "cfcInclusions",
  "excessDepletion",
  "creditRecapture",
  "otherIncreases",
  "oilAndGasDepletion",
  "businessCreditReduction",
  "otherDecreases",
] as const satisfies ReadonlyArray<keyof StockBasisAdjustments>;

const isLoan = (value: unknown): boolean =>
  isRecord(value) &&
  (value.kind === "formal_note" || value.kind === "open_account") &&
  typeof value.balanceAtStart === "number" &&
  typeof value.debtBasisAtStart === "number" &&
  LOAN_AMOUNTS.every((field) => isOptionalAmount(value[field]));

const isStatementAmount = (value: unknown): boolean =>
  isRecord(value) &&
  typeof value.box === "string" &&
  (value.code === undefined || typeof value.code === "string") &&
  typeof value.amount === "number" &&
  isOptionalAmount(value.amount);

const isAdjustments = (value: unknown): boolean =>
  value === undefined ||
  (isRecord(value) &&
    Object.entries(value).every(
      ([key, amount]) =>
        (ADJUSTMENTS as ReadonlyArray<string>).includes(key) && isOptionalAmount(amount),
    ));

function isAnswers(value: unknown): value is StockBasisAnswers {
  if (!isRecord(value)) return false;
  return (
    (value.stockAcquiredDescription === undefined ||
      typeof value.stockAcquiredDescription === "string") &&
    (value.section1367Election === undefined || typeof value.section1367Election === "boolean") &&
    isOptionalAmount(value.carriedNondeductibleExpenses) &&
    isAdjustments(value.adjustments) &&
    (value.statementAmounts === undefined ||
      (Array.isArray(value.statementAmounts) && value.statementAmounts.every(isStatementAmount))) &&
    (value.loans === undefined || (Array.isArray(value.loans) && value.loans.every(isLoan)))
  );
}

/* Each answers fact whose fields have their types, by key; a malformed one is listed. */
export function readStockBasisFacts(facts: ReadonlyArray<FactRow>): {
  answers: Map<string, StockBasisAnswers>;
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (fact) => fact.category === STOCK_BASIS_CATEGORY && isStockBasisFactKey(fact.key),
  );
  return {
    answers: new Map(
      rows
        .filter((row) => isAnswers(row.value))
        .map((row) => [row.key, row.value as StockBasisAnswers]),
    ),
    malformedKeys: rows.filter((row) => !isAnswers(row.value)).map((row) => row.key),
  };
}
