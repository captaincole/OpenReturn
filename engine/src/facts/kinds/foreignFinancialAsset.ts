/*
 * Form 8938: specified foreign financial assets (irs-8938-inst-2025::sec::specified-foreign::b01).
 * One fact per account or asset, keyed by the same account slug as the
 * account's income facts ("account.<slug>.interest", ".dividends",
 * ".trades.<id>", ".misc"), so Part III ties each tax item to its asset.
 * The values come from the institution's statements (valuing-financial-accounts::b01)
 * and the taxpayer's answers (owner, dates).
 *
 * Return-level answers sit under FOREIGN_ASSET_KEYS.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Which part of the form reports it: a foreign deposit or custodial account
 * (Part V), or any other specified foreign financial asset, a financial
 * account other than a deposit or custodial one included (Part VI)
 * (irs-8938-inst-2025::sec::part-v::b01, part-vi::b01).
 */
export type ForeignAssetPart = "deposit_account" | "custodial_account" | "other_asset";

/*
 * Who owns it. On a joint return every owner is on the form; on any other
 * return a spouse's own asset is not (joint-interest-valuation::b01).
 * "joint_with_other": owned with someone who is not the spouse.
 * "child": a child's own asset. A parent who files Form 8814 for the child has
 * an interest in it and reports its whole value
 * (irs-8938-inst-2025::sec::interests-in-assets-generating::b01,
 * married-specified-individuals::b01; 26 CFR 1.6038D-2(b)(3)); without the
 * election it is not on the parent's form.
 */
export type ForeignAssetOwner =
  "taxpayer" | "spouse" | "joint_with_spouse" | "joint_with_other" | "child";

/*
 * A child's asset: the part of the child's Form 8814 amounts that this asset
 * paid (Form 8814 line 1a taxable interest, line 2a ordinary dividends, line 3
 * capital gain distributions), in U.S. dollars. Part III reports them where
 * Form 8814 does. Absent: none.
 */
export interface ChildAssetIncome {
  interest?: number;
  ordinaryDividends?: number;
  capitalGainDistributions?: number;
}

export type ForeignEntityType = "partnership" | "corporation" | "trust" | "estate";
export type ForeignPartyType = "individual" | ForeignEntityType;

export interface ForeignAddress {
  street: string;
  city: string;
  stateOrProvince?: string;
  country: string;
  postalCode?: string;
}

/*
 * Lines 24–25 and 33–34: the value is in a foreign currency. The engine
 * converts it with the Treasury rate on the last day of the tax year
 * (irs-8938-inst-2025::sec::foreign-currency-conversion::b01,
 * currency-determination-date::b01), from its table (currency/rates.ts
 * yearEndRate). The fact holds no rate.
 */
export interface AssetInForeignCurrency {
  /* ISO 4217: the currency the account is kept in, or the asset is denominated in. */
  code: string;
  /*
   * Asked for an asset of a person who died before December 31: the exchange
   * rate on the date of death, the last day of that person's tax year (26 CFR
   * 1.6038D-5(c)(4), 1.443-1(a)(2)), in units of the currency per U.S. dollar.
   * treasury: true for the U.S. Treasury Bureau of the Fiscal Service rate;
   * false for another publicly available rate (the Federal Reserve H.10 rate
   * for that day), whose source is printed on line 25 or 34 column (c)
   * (irs-8938-inst-2025::sec::foreign-currency-conversion::b01).
   */
  dateOfDeathRate?: { unitsPerDollar: number; treasury: boolean; source?: string };
  /* Never stated: the date of death that ends the owner's tax year (federal/8938/resolveInfo.ts sets it). */
  diedOn?: string;
}

/* Line 35: the asset is stock of, or an interest in, a foreign entity. */
export interface ForeignEntity {
  name: string;
  /* The 19-character GIIN with its dots: "A1B2C3.12345.LE.756". Optional on the form. */
  giin?: string;
  type: ForeignEntityType;
  address: ForeignAddress;
}

/* Line 36: an issuer or counterparty of an asset that is not stock of, or an interest in, a foreign entity. */
export interface ForeignIssuer {
  name: string;
  role: "issuer" | "counterparty";
  type: ForeignPartyType;
  usPerson: boolean;
  address: ForeignAddress;
}

/* Lines 26–28: the foreign financial institution that keeps the account. */
export interface ForeignInstitution {
  name: string;
  giin?: string;
  address: ForeignAddress;
}

export interface ForeignFinancialAssetFactValue {
  part: ForeignAssetPart;
  owner: ForeignAssetOwner;
  /* Line 21 or 30: the account number, or another designation when there is none. */
  accountNumber: string;
  /* Line 29 (Part VI): with the class or issue of stock or securities. */
  description?: string;
  /*
   * The highest fair market value during the tax year, in the currency of
   * `foreignCurrency` (U.S. dollars without one). A value below zero counts as zero
   * (irs-8938-inst-2025::sec::assets-with-no-positive-value::b01). For a person
   * who died during the year, the period ends on the date of death
   * (exception-for-partial-tax-years::b01, Example 13).
   */
  maximumValue: number;
  /*
   * The value on the last day of the tax year (the date of death for a person
   * who died during it), in the same currency: 0 for an account closed or an
   * asset disposed of.
   */
  yearEndValue: number;
  foreignCurrency?: AssetInForeignCurrency;
  /* "MM/DD/YYYY" or "Various": opened or acquired during the tax year. Absent: held before it began. */
  openedOrAcquired?: string;
  /* "MM/DD/YYYY" or "Various": closed or disposed of during the tax year. Absent: still held at its end. */
  closedOrDisposed?: string;
  /* Part V, and a Part VI financial account. */
  institution?: ForeignInstitution;
  /* Part VI stock of, or an interest in, a foreign entity. */
  entity?: ForeignEntity;
  /* Part VI any other asset: one or more issuers or counterparties. */
  issuers?: ForeignIssuer[];
  /*
   * Reported on a timely Form 3520, 3520-A, 5471, 8621 or 8865 instead: left
   * out of Parts V and VI, but counted for the threshold
   * (irs-8938-inst-2025::sec::exceptions-to-reporting::b01, foreign-grantor-trusts::b01).
   */
  reportedOnOtherForm?: boolean;
  /*
   * true: the owner is a bona fide resident of a U.S. possession, and the asset
   * is one of that possession's own: an account at a financial institution
   * organized there (or at a branch under the same reporting rules), stock,
   * securities or an interest in an entity organized there, or an instrument
   * whose foreign issuers and counterparties are of that possession. Left out
   * of the threshold and of the form (26 CFR 1.6038D-7(c),
   * 1.6038D-2(a)(6)(i); irs-8938-inst-2025::sec::special-rules::b01). Form
   * 8938 asks it when a fact says someone on the return is a bona fide
   * resident of a possession (federal/8938/assetsCounted.ts).
   */
  possessionAsset?: boolean;
  /*
   * A child's asset (owner "child") only: its part of the child's Form 8814
   * amounts. Form 8938 asks it when it reports the asset; {} for none.
   */
  childIncome?: ChildAssetIncome;
  /*
   * Part VI only: the person's answer whether the asset is a financial account
   * for Schedule B line 7a and FinCEN Form 114. true: shares in a mutual fund or
   * similar pooled fund, or an insurance or annuity policy with a cash value
   * (irs-1040sb-inst-2025::sec::line-7a-question-1-check-the-yes-box-if-at-any-time::b01).
   * false: not an account, such as stock held on a company's share register or
   * a bond held directly. Absent on a Part VI asset: Schedule B asks for it.
   * A Part V account is a financial account; the field is not read there.
   */
  financialAccount?: boolean;
}

export interface ForeignFinancialAssetFact {
  key: string;
  accountSlug: string;
  value: ForeignFinancialAssetFactValue;
}

/* Part IV: the number of each form filed that reports a specified foreign financial asset. */
export interface ExceptedFormsFactValue {
  form3520?: number;
  form3520A?: number;
  form5471?: number;
  form8621?: number;
  form8865?: number;
}

const ASSET_CATEGORY = "foreign";
const ACCOUNT_PREFIX = "account";
const ASSET_SUFFIX = "foreign_asset";

export const FOREIGN_ASSET_KEYS = {
  /*
   * true: the tax home is in a foreign country and a presence abroad test is
   * met, so the higher thresholds apply
   * (irs-8938-inst-2025::sec::types-of-reporting-thresholds::b02, b03).
   */
  livesAbroad: "foreign_assets.lives_abroad",
  /*
   * The highest total value of all the assets on any one day of the tax year,
   * in U.S. dollars. Asked only when the assets' own values do not settle the
   * "at any time during the tax year" test.
   */
  highestTotalValue: "foreign_assets.highest_total_value",
  /* false: the spouse is not a specified individual, so a joint asset counts in full on a separate return (joint-interest-valuation::b02). */
  spouseIsSpecifiedIndividual: "foreign_assets.spouse_is_specified_individual",
  /* Part IV counts (ExceptedFormsFactValue). */
  exceptedForms: "foreign_assets.excepted_forms",
  /*
   * false: the person is not required to file an income tax return for the
   * year (a Form 1040 filed only to claim a refund), so no Form 8938 files
   * (irs-8938-inst-2025::sec::who-must-file::b01, 26 CFR 1.6038D-2(a)(7)).
   * Asked only when the assets reach the threshold and the facts do not show
   * gross income at the filing threshold (federal/8938/returnRequired.ts).
   */
  incomeTaxReturnRequired: "foreign_assets.income_tax_return_required",
} as const;

export function makeForeignFinancialAssetFactKey(accountSlug: string): string {
  return `${ACCOUNT_PREFIX}.${accountSlug}.${ASSET_SUFFIX}`;
}

export function isForeignFinancialAssetFactKey(key: string): boolean {
  const parts = key.split(".");
  return (
    parts.length === 3 &&
    parts[0] === ACCOUNT_PREFIX &&
    parts[1] !== "" &&
    parts[2] === ASSET_SUFFIX
  );
}

/* Every foreign asset fact, in the order recorded: the order of the rows in Parts V and VI. */
export function getForeignFinancialAssetFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignFinancialAssetFact[] {
  return facts
    .filter((row) => row.category === ASSET_CATEGORY && isForeignFinancialAssetFactKey(row.key))
    .map((row) => ({
      key: row.key,
      accountSlug: row.key.split(".")[1],
      value: row.value as ForeignFinancialAssetFactValue,
    }));
}
