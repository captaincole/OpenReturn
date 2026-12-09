import type {
  ExpatriationAnnualValue,
  ExpatriationBalanceSheetValue,
  ExpatriationExceptedItemsValue,
  ExpatriationGeneralValue,
  ExpatriationPropertyValue,
  ExpatriationTestsValue,
  ReturnPreparerFactValue,
} from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { BalanceSheetLines, DeemedSaleRow } from "./lines.js";

/* One Section C line 2 row: the property fact and its columns. */
export interface DeemedSale {
  value: ExpatriationPropertyValue;
  row: DeemedSaleRow;
}

/* Part II: the initial statement of a person who expatriated in 2025. */
export interface Form8854Initial {
  /* Undefined while Section A's answers are missing. */
  tests?: ExpatriationTestsValue;
  liabilities?: number[];
  /* Undefined while the balance sheet is missing. */
  balanceSheet?: BalanceSheetLines;
  balanceSheetFact?: ExpatriationBalanceSheetValue;
  /* Undefined while the tests or the net worth are missing. */
  covered?: boolean;
  /* Section C line 1; undefined while missing or for a person who is not covered. */
  exceptedItems?: ExpatriationExceptedItemsValue;
  /* Section C line 2, for a covered expatriate. */
  deemedSales: DeemedSale[];
  /* Why Section C line 2 and line 3 cannot be printed. */
  deemedSalesGap?: string;
}

export interface Form8854Figures {
  general: ExpatriationGeneralValue;
  /* Line 4: expatriated in 2025 (initial) or before 2025 (annual). */
  statement: "initial" | "annual";
  initial?: Form8854Initial;
  /* Part III; undefined while missing or on an initial statement. */
  annual?: ExpatriationAnnualValue;
  /* Why a Part III table cannot be printed. */
  annualGap?: string;
}

export interface Form8854FilingInfo extends BaseFilingInfo {
  /* Undefined while the form does not file, while Part I is missing, or with form8854Gap. */
  form8854?: Form8854Figures;
  /* Why no line of the form can be figured (an expatriation date this form is not for). */
  form8854Gap?: string;
  /*
   * Form 1040 line 9: the income that Section C puts on the return and that the
   * engine does not carry to the forms that receive it (QUESTIONS.md).
   */
  form8854IncomeGap?: string;
  /* The stated paid preparer (return_preparer.paid_preparer); undefined when self-prepared. */
  form8854PaidPreparer?: ReturnPreparerFactValue;
}
