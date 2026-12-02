/*
 * The paid preparer who prepared the return: "If you pay a person to prepare
 * your Form 540, that person must sign and print the paid preparer's name,
 * phone number, identification number, and complete the applicable paid
 * preparer information" (ca-540-inst-2025::sec::sign-your-tax-return::b02).
 * The taxpayer or the preparer states it; no document carries it. A
 * self-prepared return has no fact, and the preparer block stays blank. The
 * preparer's signature is never filled: the preparer signs the paper.
 */

export const RETURN_PREPARER_KEY = "return_preparer.paid_preparer";

export interface ReturnPreparerFactValue {
  name: string;
  /* "The IRS requires a paid tax preparer to get and use a preparer tax identification number (PTIN)" ("P" and 8 digits). */
  ptin: string;
  /* Ten digits. */
  phone?: string;
  /* "Firm's name (or yours, if self-employed)": absent, the preparer's own name prints. */
  firmName?: string;
  /* The firm's address on one line. */
  firmAddress?: string;
  /* "If the preparer has a federal employer identification number (FEIN), it should be entered only in the space provided." Nine digits. */
  firmEin?: string;
  /* Form 1040: "If your paid preparer is self-employed, then they should check the “self-employed” checkbox" (irs-1040-inst-2025::sec::paid-preparer-must::b01). */
  selfEmployed?: boolean;
}
