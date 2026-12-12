/*
 * Form 8594: one fact per sale or purchase of a group of assets that makes up
 * a trade or business, when the buyer's basis is figured only from the amount
 * paid (irs-8594-inst-2025::sec::general-instructions::b01). Both the purchaser
 * and the seller file it; an individual who buys or sells a sole proprietorship
 * is one of them. The taxpayer states the amounts from the purchase agreement
 * and the closing papers. The engine figures the allocation of the
 * consideration among the seven asset classes (federal/8594/lines.ts).
 *
 * A fact without `supplemental` is the original statement (Parts I and II),
 * filed for the year of the sale. A fact with it is a supplemental statement
 * (Parts I and III), filed for the year the consideration went up or down
 * after the year of the sale (irs-8594-inst-2025::sec::when-to-file::b01,
 * ::specific-instructions::b01).
 *
 * The purchaser's Classes VI and VII (section 197 intangibles and goodwill)
 * become a Form 4562 line 42 amortized cost of the business the fact names
 * (federal/8594/figures.ts): Cade does not state that cost again in the
 * business's depreciation answers.
 */

import { isIsoDate } from "./depreciation.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The seven classes (irs-8594-inst-2025::sec::when-to-file::b03 to ::b07):
 * I cash and deposit accounts; II certificates of deposit, government
 * securities, foreign currency and actively traded property; III accounts
 * receivable and other debt instruments; IV inventory; V every other asset
 * (furniture, buildings, land, vehicles, equipment); VI section 197
 * intangibles other than goodwill; VII goodwill and going concern value.
 */
export const ASSET_CLASSES = ["I", "II", "III", "IV", "V", "VI", "VII"] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

/* An amount for each class; an absent class is 0. */
export type AssetClassAmounts = Partial<Record<AssetClass, number>>;

/* Line 1: the other party to the transaction (irs-8594-inst-2025::sec::line-1::b01). */
export interface AssetAcquisitionOtherParty {
  name: string;
  /* An individual's or sole proprietor's SSN, or an entity's EIN, as printed: "000-00-0000" or "00-0000000". */
  identifyingNumber: string;
  /* Number, street, and room or suite no. */
  address: string;
  /* City or town, state, and ZIP code. */
  cityStateZip: string;
}

/* Part III: an increase or decrease of the consideration after the year of the sale. */
export interface AssetAcquisitionSupplemental {
  /* Line 7: the tax year(s) and form of the original and earlier supplemental statements, "2023 Form 1040". */
  originalReturns: string;
  /* Line 8 column one: the allocation of each class as last reported, Classes VI and VII apart. */
  previouslyReported: AssetClassAmounts;
  /* The change of the consideration taken into account in 2025: above 0 an increase, below 0 a decrease. */
  considerationChange: number;
  /* Line 9: the reason(s) for the increase or decrease. */
  reasons: string;
  /*
   * The purchaser's statement whose change reaches Class II or III: true when,
   * before the change, the purchaser had sold, collected or otherwise disposed
   * of an asset of a class the change reaches (or its basis was down to zero).
   * Its part of the change is then a gain, loss or income item of 2025 under
   * the rules for a cost paid or refunded after the asset is gone
   * (irs-8594-inst-2025::sec::when-to-file::b10, ::b11; 26 CFR 1.338-7(d)),
   * not a change of basis.
   */
  disposedBeforeChange?: boolean;
  /*
   * Asked when disposedBeforeChange is true: the keys of the facts that report
   * this change's part for the assets already disposed of, each on the line
   * where that asset's disposition was reported, with the character of that
   * disposition (26 CFR 1.338-7(d); 1.338-7(e) Example 1: an increase for stock
   * already sold is a capital loss; Example 2: a decrease for an asset whose
   * basis is down to zero is income). For stock or a security sold, a capital
   * asset sale with no proceeds and the increase as its basis (a decrease: the
   * decrease as proceeds and no basis), dated as the earlier sale; for
   * receivables already collected, the business's other income (a decrease) or
   * other expense (an increase). Form 8594 adds no amount of its own.
   */
  disposedChangeReportedIn?: string[];
}

export interface AssetAcquisitionFactValue {
  /* The header box: which party the taxpayer is. */
  role: "purchaser" | "seller";
  otherParty: AssetAcquisitionOtherParty;
  /* Line 2: YYYY-MM-DD, the date of the sale (the purchase date). */
  dateOfSale: string;
  /*
   * Line 3: the total consideration, the purchaser's cost or the seller's
   * amount realized (irs-8594-inst-2025::sec::when-to-file::b02). An increase or
   * decrease in the year of the sale is part of it (::b09).
   */
  totalConsideration: number;
  /*
   * Line 4: the aggregate fair market value of each class on the purchase
   * date, gross of liabilities (::b02); for Class I, the actual amount. Class
   * VII is the goodwill's value when the agreement or an appraisal states one;
   * absent, the residual method's Class VII amount stands for it. A supplemental
   * statement states the same purchase-date values: an increase is never
   * allocated to a class above them (::b09).
   */
  fairMarketValues: AssetClassAmounts;
  /* Line 5: the contract or another document signed by both parties provides an allocation. */
  allocationInWrittenDocument?: boolean;
  /* Line 5, asked when the answer above is yes: the line 4 values are the amounts agreed in it. */
  fairMarketValuesAgreed?: boolean;
  /*
   * Line 6: the purchaser also bought a license or a covenant not to compete,
   * or entered a lease, employment, management or similar agreement with the
   * seller (or its managers, directors, owners or employees).
   */
  licenseOrAgreementWithSeller?: boolean;
  /*
   * The Schedule C business on this return (business.ts businessId) that bought
   * the assets or sold them. A purchaser names it when Classes IV to VII hold an
   * amount: the allocation sets the basis of that business's assets.
   */
  businessId?: string;
  /*
   * The purchaser's original statement with an amount in Classes VI and VII:
   * the part of that allocation, in dollars, that the anti-churning rules keep
   * from being amortized; 0 when they do not apply. They reach goodwill, going
   * concern value and any other intangible that was not amortizable before
   * section 197, when the purchaser or a related person held or used it at any
   * time from July 25, 1991 through August 10, 1993, or bought it from such a
   * holder with no change of its user, or lets such a holder use it
   * (usc-26-2025::sec::s197::f-9-A). That part stays in basis with no Form 4562
   * line 42 deduction.
   */
  antiChurningExcluded?: number;
  /*
   * YYYY-MM-DD: the day the purchaser began the trade or business with the
   * assets, recorded only when it is in a later month than the date of sale.
   * The Classes VI and VII amortization starts with the later of the two months
   * (irs-4562-inst-2025::sec::line-42::b07; 26 CFR 1.197-2(f)(1)). Absent: the
   * business runs from the month of the purchase.
   */
  businessBeganOn?: string;
  /* Part III; absent for the original statement. */
  supplemental?: AssetAcquisitionSupplemental;
}

export interface AssetAcquisitionFact {
  key: string;
  value: AssetAcquisitionFactValue;
}

const ACQUISITION_CATEGORY = "other";
const ACQUISITION_PREFIX = "asset_acquisition.";

export function makeAssetAcquisitionFactKey(slug: string): string {
  return `${ACQUISITION_PREFIX}${slug}`;
}

export function isAssetAcquisitionFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === ACQUISITION_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

function isClassAmounts(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const classes: readonly string[] = ASSET_CLASSES;
  return Object.entries(value).every(
    ([name, amount]) => classes.includes(name) && (amount === undefined || isAmount(amount)),
  );
}

function isOtherParty(value: unknown): boolean {
  return (
    isRecord(value) &&
    isText(value.name) &&
    isText(value.identifyingNumber) &&
    isText(value.address) &&
    isText(value.cityStateZip)
  );
}

function isSupplemental(value: unknown): boolean {
  if (value === undefined) return true;
  return (
    isRecord(value) &&
    isText(value.originalReturns) &&
    isClassAmounts(value.previouslyReported) &&
    typeof value.considerationChange === "number" &&
    Number.isFinite(value.considerationChange) &&
    isText(value.reasons) &&
    isOptionalBoolean(value.disposedBeforeChange) &&
    (value.disposedChangeReportedIn === undefined ||
      (Array.isArray(value.disposedChangeReportedIn) &&
        value.disposedChangeReportedIn.every(isText)))
  );
}

function isAcquisition(value: unknown): value is AssetAcquisitionFactValue {
  if (!isRecord(value)) return false;
  return (
    (value.role === "purchaser" || value.role === "seller") &&
    isOtherParty(value.otherParty) &&
    isIsoDate(value.dateOfSale) &&
    isAmount(value.totalConsideration) &&
    isClassAmounts(value.fairMarketValues) &&
    isOptionalBoolean(value.allocationInWrittenDocument) &&
    isOptionalBoolean(value.fairMarketValuesAgreed) &&
    isOptionalBoolean(value.licenseOrAgreementWithSeller) &&
    (value.businessId === undefined || isText(value.businessId)) &&
    (value.antiChurningExcluded === undefined || isAmount(value.antiChurningExcluded)) &&
    (value.businessBeganOn === undefined || isIsoDate(value.businessBeganOn)) &&
    isSupplemental(value.supplemental)
  );
}

/* Each acquisition fact that is well formed, in the order recorded; a malformed one is listed. */
export function readAssetAcquisitionFacts(facts: ReadonlyArray<FactRow>): {
  acquisitions: AssetAcquisitionFact[];
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (row) => row.category === ACQUISITION_CATEGORY && isAssetAcquisitionFactKey(row.key),
  );
  return {
    acquisitions: rows
      .filter((row) => isAcquisition(row.value))
      .map((row) => ({ key: row.key, value: row.value as AssetAcquisitionFactValue })),
    malformedKeys: rows.filter((row) => !isAcquisition(row.value)).map((row) => row.key),
  };
}
