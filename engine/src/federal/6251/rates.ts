/*
 * Form 6251's amounts that do not change with the return: the exemption chart
 * of line 5, the married-filing-separately add-on of line 4, and the 26%/28%
 * rate step of lines 7, 18 and 39.
 *
 * Delegates to core.ts (formally verified against TaxCode.Individual.C.AMT).
 */

export { amtTaxAtRates, exemptionAmount, withMfsAddOn } from "./core.js";
