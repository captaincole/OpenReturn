/*
 * Form 5329 Parts II to IX: one fact per person (the taxpayer, and the spouse
 * on a joint return) with the answers no document the engine reads prints.
 * The 2024 Form 5329 lines, the December 31 account values (Forms 5498,
 * 5498-ESA, 5498-SA and 5498-QA arrive after the return is due), the
 * contributions to a Roth IRA, a Coverdell ESA or an ABLE account, and the
 * minimum required distributions. Every field is optional: absent means none,
 * except a year-end value, which the form asks for only when a part has an
 * excess (Form 5329 lines 17, 25, 33, 41, 49 and 51).
 *
 * The traditional IRA contributions come from retirement.traditional_ira.<owner>
 * (traditionalIra.ts), the HSA amounts from Form 8889's facts and the Archer
 * MSA amounts from Form 8853's facts.
 */

import type { IraOwner } from "./traditionalIra.js";

export interface TaxFavoredAccountsFactValue {
  /*
   * Part II (irs-5329-face-2025::sec::face-part-ii::b01): an amount from a
   * Coverdell ESA, a QTP or an ABLE account is in income (Form 1099-Q or
   * 1099-QA, earnings not spent on qualified expenses). The engine reads
   * neither form, so a yes makes Part II a gap.
   */
  taxableEducationOrAbleDistribution?: boolean;
  /* Line 9: line 16 of the 2024 Form 5329, only when its line 17 was above 0 (::line-9::b01). */
  traditionalIraPriorExcess?: number;
  /* Line 12: the part of line 9 returned in 2025 that meets the three tests of ::line-12::b01. */
  traditionalIraPriorExcessReturned?: number;
  /* Line 17: the value of the traditional IRAs on December 31, 2025, plus 2025 contributions made in 2026. */
  traditionalIraYearEndValue?: number;
  /*
   * Lines 10, 19 and 23: contributions to Roth IRAs for 2025, not rollovers or
   * conversions, and not a contribution withdrawn with its earnings by the due
   * date of the return (::line-23::b01: "treated as not having been contributed").
   */
  rothIraContributions?: number;
  /* Line 18: line 24 of the 2024 Form 5329, only when its line 25 was above 0 (::line-18::b01). */
  rothIraPriorExcess?: number;
  /* Line 20: the person withdrew the entire balance of all their Roth IRAs in 2025 (::line-20::b01). */
  rothIraEntireBalanceWithdrawn?: boolean;
  /* Line 25: the value of the Roth IRAs on December 31, 2025, plus 2025 contributions made in 2026. */
  rothIraYearEndValue?: number;
  /* Line 26: line 32 of the 2024 Form 5329, only when its line 33 was above 0 (::line-26::b01). */
  coverdellPriorExcess?: number;
  /*
   * Lines 27 and 31: contributions for 2025 to the Coverdell ESAs of which the
   * person is the beneficiary, not rollovers, and not a contribution withdrawn
   * with its earnings before June 1, 2026 (::line-31::b01).
   */
  coverdellContributions?: number;
  /*
   * Line 27: the sum of the most each contributor may give, after the
   * contributor's modified AGI reduction (Pub. 970, chapter 7). The form's
   * limit is the smaller of $2,000 and this sum (::line-27::b01).
   */
  coverdellContributorsMaximum?: number;
  /* Line 28: 2025 distributions from the Coverdell ESAs, not rollovers or withdrawn excess (::line-28::b01). */
  coverdellDistributions?: number;
  /* Line 33: the value of the Coverdell ESAs on December 31, 2025, plus 2025 contributions made in 2026. */
  coverdellYearEndValue?: number;
  /* Line 34: line 40 of the 2024 Form 5329, only when its line 41 was above 0 (::line-34::b01). */
  archerMsaPriorExcess?: number;
  /* Line 41: the value of the Archer MSAs on December 31, 2025, plus 2025 contributions made in 2026. */
  archerMsaYearEndValue?: number;
  /* Line 42: line 48 of the 2024 Form 5329, only when its line 49 was above 0 (::line-42::b01). */
  hsaPriorExcess?: number;
  /* Line 49: the value of the HSAs on December 31, 2025, plus 2025 contributions made in 2026. */
  hsaYearEndValue?: number;
  /*
   * Line 50: contributions for 2025 to the person's ABLE account, a section 529
   * account's included, not ABLE rollovers or program-to-program transfers,
   * and not a contribution the program returned by the due date (::line-50::b01–b02).
   */
  ableContributions?: number;
  /*
   * Line 50: an employed designated beneficiary's added limit, "the applicable
   * amount under section 529A(b)(2)(B)(ii)" (the smaller of the person's
   * compensation and the poverty line amount). Absent: 0.
   */
  ableEmployedBeneficiaryAmount?: number;
  /* Line 51: the value of the ABLE account on December 31, 2025. */
  ableYearEndValue?: number;
  /* Line 52a: the 2025 minimum required distribution of the plans whose shortfall was paid out in the correction window. */
  minimumRequiredCorrected?: number;
  /* Line 52b: the 2025 minimum required distribution of every other plan. */
  minimumRequiredOther?: number;
  /* Line 53a: distributed in 2025 toward line 52a, by the deadline, not in the correction window (::lines-53a-and-53b::b01). */
  distributedCorrected?: number;
  /* Line 53b: distributed in 2025 toward line 52b, by the deadline. */
  distributedOther?: number;
  /* Line 54a: the shortfall the person asks the IRS to waive for reasonable cause ("RC", ::lines-54a-and-54b::b02). */
  waivedCorrected?: number;
  /* Line 54b: the same for line 52b's plans. */
  waivedOther?: number;
  /* The statement of explanation a waiver needs (::lines-54a-and-54b::b02): the reasonable error and the steps taken. */
  waiverExplanation?: string;
}

const AMOUNT_FIELDS: Array<keyof TaxFavoredAccountsFactValue> = [
  "traditionalIraPriorExcess",
  "traditionalIraPriorExcessReturned",
  "traditionalIraYearEndValue",
  "rothIraContributions",
  "rothIraPriorExcess",
  "rothIraYearEndValue",
  "coverdellPriorExcess",
  "coverdellContributions",
  "coverdellContributorsMaximum",
  "coverdellDistributions",
  "coverdellYearEndValue",
  "archerMsaPriorExcess",
  "archerMsaYearEndValue",
  "hsaPriorExcess",
  "hsaYearEndValue",
  "ableContributions",
  "ableEmployedBeneficiaryAmount",
  "ableYearEndValue",
  "minimumRequiredCorrected",
  "minimumRequiredOther",
  "distributedCorrected",
  "distributedOther",
  "waivedCorrected",
  "waivedOther",
];

const YES_NO_FIELDS: Array<keyof TaxFavoredAccountsFactValue> = [
  "taxableEducationOrAbleDistribution",
  "rothIraEntireBalanceWithdrawn",
];

export function makeTaxFavoredAccountsFactKey(owner: IraOwner): string {
  return `retirement.tax_favored_accounts.${owner}`;
}

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);
const isYesNo = (value: unknown): boolean => value === undefined || typeof value === "boolean";
const isText = (value: unknown): boolean => value === undefined || typeof value === "string";

/*
 * Cade records this fact as one object he writes himself, so check it. A field
 * of the wrong kind makes the whole fact missing, and Cade asks again.
 */
export function readTaxFavoredAccountsFact(
  factByKey: ReadonlyMap<string, unknown>,
  owner: IraOwner,
): TaxFavoredAccountsFactValue | undefined {
  const value = factByKey.get(makeTaxFavoredAccountsFactKey(owner));
  if (typeof value !== "object" || value === null) return undefined;
  const fields = value as Record<string, unknown>;
  const valid =
    AMOUNT_FIELDS.every((field) => isAmount(fields[field])) &&
    YES_NO_FIELDS.every((field) => isYesNo(fields[field])) &&
    isText(fields.waiverExplanation);
  return valid ? (value as TaxFavoredAccountsFactValue) : undefined;
}
