/*
 * Form T (Timber), Forest Activities Schedule: the taxpayer's timber accounts,
 * acquisitions, sales, reforestation and land accounts. No official document
 * holds them: each is a stated answer, one fact per item, as the instructions
 * ask for each item (irs-t-timber-inst-2025::sec::how-to-report-acquisitions::b01:
 * "Report separately each acquisition of $10,000 or more"; part-ii::b01:
 * "Complete this part for each timber account"; part-iii::b01: "Report each
 * sale involving total consideration of $10,000 or more").
 *
 * The items link by slug, so one answer feeds every line that needs it: a
 * merchantable timber row of an acquisition names the timber account it joins
 * (Part II line 5); a merchantable timber row of a sale names the account it
 * came from (Part II line 11, and its basis on Part III line 7d is the
 * account's unit rate times the quantity); an acquisition or a sale names the
 * land account its land rows change (Part V lines 3 and 4).
 *
 * Every amount is in dollars and cents as paid or received; every quantity is
 * in the unit the row or account names (MBF, cords, tons, acres).
 */

import {
  isTimberAccount,
  isTimberAcquisition,
  isTimberElection,
  isTimberLandAccount,
  isTimberSale,
  isTimberStand,
} from "./timberChecks.js";

type FactRow = { key: string; value: unknown; category: string };

/* A land row (Part I lines 9a-9c, Part III lines 7a-7c): acres and their basis. */
export interface TimberLandRow {
  acres: number;
  basis: number;
}

/* Improved land (line 9c, line 7c) adds its description, up to two lines. */
export interface TimberImprovedLandRow extends TimberLandRow {
  description: string[];
}

/* A row with a unit of its own (premerchantable timber, mineral rights). */
export interface TimberUnitRow {
  /* The unit column: "MBF Scribner", "cords", "tons", "acres". */
  unit: string;
  quantity: number;
  basis: number;
}

/* An improvement (line 9f, line 7f), "list separately": a road, a bridge, a building. */
export interface TimberImprovementRow extends TimberUnitRow {
  description: string;
}

/*
 * A merchantable timber row (line 9d, line 7d). On an acquisition, basis is
 * the cost allocated to the timber, and timberAccount (optional) names the
 * timber account the timber joins: Part II line 5 of that account adds the row.
 * On a sale, either basis is stated, or timberAccount names the account the
 * standing timber came from: the row's basis is that account's line 8 unit
 * rate times the quantity, and its quantity is part of the account's line 11.
 */
export interface TimberMerchantableRow {
  unit: string;
  quantity: number;
  basis?: number;
  /* The slug of a timber.account.<slug> fact. */
  timberAccount?: string;
}

/* The allocation of an acquisition's basis (line 9a-9g), or a sale's basis (line 7a-7g). */
export interface TimberPropertyBasis {
  forestedLand?: TimberLandRow;
  /* Line 9b "Other unimproved land"; line 7b "Nonforested land". */
  otherLand?: TimberLandRow;
  improvedLand?: TimberImprovedLandRow;
  merchantableTimber?: TimberMerchantableRow[];
  premerchantableTimber?: TimberUnitRow[];
  improvements?: TimberImprovementRow[];
  mineralRights?: TimberUnitRow;
}

/* Lines 4a-4c of Part I (amount paid) and of Part III (amount received). */
export interface TimberPayment {
  cash?: number;
  interestBearingNotes?: number;
  nonInterestBearingNotes?: number;
}

export type TimberAcquisitionMethod = "purchase" | "exchange" | "gift" | "inheritance";

/* Part I: one acquisition of timber, a timber-cutting contract or forest land in 2025. */
export interface TimberAcquisitionFactValue {
  /* Line 1: name of block and title of account. */
  account: string;
  /* Line 2, line 3a, line 3b (YYYY-MM-DD). A combined small acquisition (under $10,000) omits lines 2 and 3. */
  location?: string;
  seller?: string;
  dateAcquired?: string;
  method: TimberAcquisitionMethod;
  /* Lines 4a-4c. Not for a gift or an inheritance ("skip lines 4 through 7"). */
  paid?: TimberPayment;
  /* Line 5a and its explanation, line 5b (up to two lines). */
  otherConsideration?: number;
  otherConsiderationExplanation?: string[];
  /* Line 6 and line 7. */
  legalExpenses?: number;
  acquisitionExpenses?: number;
  /* Line 8 for a gift or an inheritance: the donor's or the estate's basis, as stated. */
  giftOrInheritanceBasis?: number;
  /*
   * A pay-as-cut cutting right not finished in the year: "do not complete
   * lines 4 through 8. Instead, list the provisions" (how-to-report-acquisitions::b01).
   * Up to two lines; nothing else is stated then.
   */
  payAsCutProvisions?: string[];
  /* Line 9: the allocation of line 8. Absent for a pay-as-cut right. */
  allocation?: TimberPropertyBasis;
  /* The slug of the timber.land_account.<slug> fact whose Part V line 3 takes the land rows. */
  landAccount?: string;
}

/* Part II: one timber account (block) whose quantity or dollar amount changed in 2025. */
export interface TimberAccountFactValue {
  /* Line 1: name of block and title of account, and up to two more lines of it. */
  name: string;
  nameContinued?: string[];
  /* Line 1: the log rule for MBF, or details of another unit (up to four lines). */
  unitOfMeasure: string[];
  /* Line 2: quantity and basis returnable through depletion at the end of 2024. */
  priorYearEnd: { quantity: number; basis: number };
  /* Line 3: the correction of the quantity, more (+) or less (-). */
  quantityCorrection?: number;
  /* Line 4a: the addition for growth and the number of years it covers. */
  growth?: { years: number; quantity: number };
  /* Lines 4b and 4c: transfers in, quantity and basis. */
  premerchantableTransfers?: { quantity: number; basis: number };
  deferredReforestationTransfers?: { quantity: number; basis: number };
  /* Line 6: additions to capital in 2025. */
  additionToCapital?: number;
  /* Line 9: the quantity cut in 2025. */
  quantityCut?: number;
  /* Line 11 beyond the Part III sales that name this account (a gift of standing timber). */
  otherDisposalQuantity?: number;
  /* Line 13: the quantity lost by fire or other cause. */
  quantityLost?: number;
  /* Line 14: the decrease in the block's FMV before and after the casualty. */
  casualtyFmvDecrease?: number;
  /* Line 17: the quantity of cut timber sold as logs or other rough products. */
  cutSoldAsLogs?: number;
  /* Line 18a: a section 631(a) election made now, or in effect from a prior year. */
  section631aElection: boolean;
  /* Line 18b, stated when line 18a is Yes, and its effective date (YYYY-MM-DD) on Yes. */
  revokesSection631a?: boolean;
  revocationEffectiveDate?: string;
}

/* Part III: one disposition of timber, a timber-cutting contract or forest land in 2025. */
export interface TimberSaleFactValue {
  /* Line 1, line 2, line 3a, line 3b (YYYY-MM-DD). A combined small sale omits lines 2 and 3. */
  account: string;
  location?: string;
  purchaser?: string;
  dateOfSale?: string;
  /* Lines 4a-4c. */
  received?: TimberPayment;
  /* Line 5a and line 5b. */
  otherConsideration?: number;
  otherConsiderationExplanation?: string[];
  /*
   * A sale of cutting rights on a pay-as-cut basis: "Instead of completing
   * lines 5a, 5b, and 6, briefly state the provisions" (part-iii::b02). Up to two lines.
   */
  payAsCutProvisions?: string[];
  /* Lines 7a-7g. */
  basis: TimberPropertyBasis;
  /* Line 7d: details of the timber estimate (species, DBH classes, log rule), up to six lines. */
  timberEstimateDetails?: string[];
  /* Line 7i: cruising, marking and selling expenses. */
  directSaleExpenses?: number;
  /* An outright sale of timber by the owner under section 631(b) (who-must-file::b01). */
  section631bOutrightSale: boolean;
  /* Stated for a section 631(b) sale: one or two sales every 3 or 4 years (who-must-file::b01, Exceptions). */
  occasionalSale?: boolean;
  /* The slug of the timber.land_account.<slug> fact whose Part V line 4 takes the land rows. */
  landAccount?: string;
}

/* One activity on one qualified timber property (Part IV line 1). */
export interface TimberStandActivity {
  /* "Site preparation", "planting", "thinning", "fertilizing". */
  kind: string;
  acres: number;
  expenditures: number;
  /*
   * A reforestation expense: site preparation, seed or seedlings, planting or
   * seeding, labor and tools (irs-t-timber-inst-2025::sec::line-4a::b02). Net
   * of any cost-sharing payment left out of income (line-4a::b02).
   */
  reforestation: boolean;
}

/* Part IV: one qualified timber property (QTP), its unique stand identifier and 2025 activities. */
export interface TimberStandFactValue {
  standId: string;
  /*
   * Where its deduction goes: property held for investment on Schedule 1 line
   * 24d (irs-1040-inst-2025::sec::line-24d::b01); a trade or business on its
   * own Schedule C or F, which states it as an expense.
   */
  heldFor: "investment" | "trade_or_business";
  activities: TimberStandActivity[];
  /* The section 194(b) election to deduct, and the section 194(a) election to amortize the rest. */
  elects194bDeduction: boolean;
  elects194aAmortization: boolean;
}

/* Part V: one land account. Lines 3 and 4 come from the acquisitions and sales that name it. */
export interface TimberLandAccountFactValue {
  /* Line 1, and up to two more lines of it. */
  name: string;
  nameContinued?: string[];
  /* Line 2: acres and total cost or other basis at the beginning of 2025. */
  beginning: { acres: number; basis: number };
  /* Line 5: other changes, more (+) or less (-). */
  otherChanges?: { acres: number; basis: number };
}

export interface TimberFact<T> {
  key: string;
  /* The slug after the prefix: the name a link uses. */
  slug: string;
  value: T;
}

const TIMBER_CATEGORY = "other";
const PREFIX = {
  acquisition: "timber.acquisition.",
  account: "timber.account.",
  sale: "timber.sale.",
  stand: "timber.stand.",
  landAccount: "timber.land_account.",
} as const;

/* Part V "Additional Information": up to seven lines, printed on the first Form T. */
export const TIMBER_ADDITIONAL_INFORMATION_KEY = "timber.additional_information";

/*
 * Part II lines 18a and 18b for every timber account: the taxpayer's one
 * section 631(a) election, which "shall apply with respect to all timber which
 * is owned by the taxpayer" (usc-26-2025::sec::s631::a-p2). The fields of
 * TimberSection631a. Asked when the accounts state different answers; when
 * stated, it decides every account (federal/t-timber/figures.ts).
 */
export const TIMBER_SECTION_631A_KEY = "timber.section_631a";

export type TimberSection631a = Pick<
  TimberAccountFactValue,
  "section631aElection" | "revokesSection631a" | "revocationEffectiveDate"
>;

export const makeTimberAcquisitionFactKey = (slug: string) => `${PREFIX.acquisition}${slug}`;
export const makeTimberAccountFactKey = (slug: string) => `${PREFIX.account}${slug}`;
export const makeTimberSaleFactKey = (slug: string) => `${PREFIX.sale}${slug}`;
export const makeTimberStandFactKey = (slug: string) => `${PREFIX.stand}${slug}`;
export const makeTimberLandAccountFactKey = (slug: string) => `${PREFIX.landAccount}${slug}`;

/* The slug of a key with this prefix and one more part, or undefined. */
function slugOf(key: string, prefix: string): string | undefined {
  if (!key.startsWith(prefix)) return undefined;
  const slug = key.slice(prefix.length);
  return slug === "" || slug.includes(".") ? undefined : slug;
}

export interface TimberFacts {
  acquisitions: TimberFact<TimberAcquisitionFactValue>[];
  accounts: TimberFact<TimberAccountFactValue>[];
  sales: TimberFact<TimberSaleFactValue>[];
  stands: TimberFact<TimberStandFactValue>[];
  landAccounts: TimberFact<TimberLandAccountFactValue>[];
  additionalInformation?: string[];
  /* TIMBER_SECTION_631A_KEY, when stated and well formed. */
  section631a?: TimberSection631a;
  /* Timber facts whose answer is not well formed: each makes its part a gap. */
  malformedKeys: string[];
}

/* The seven Additional Information lines of Part V. */
const ADDITIONAL_INFORMATION_LINES = 7;

const isLines = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= ADDITIONAL_INFORMATION_LINES &&
  value.every((line) => typeof line === "string");

/* Every timber fact, in the order recorded: the order of the rows and copies of Form T. */
export function readTimberFacts(facts: ReadonlyArray<FactRow>): TimberFacts {
  const rows = facts.filter((row) => row.category === TIMBER_CATEGORY);
  const malformedKeys: string[] = [];
  const pick = <T>(prefix: string, check: (value: unknown) => boolean): TimberFact<T>[] =>
    rows.flatMap((row) => {
      const slug = slugOf(row.key, prefix);
      if (slug === undefined) return [];
      if (!check(row.value)) {
        malformedKeys.push(row.key);
        return [];
      }
      return [{ key: row.key, slug, value: row.value as T }];
    });
  const info = rows.find((row) => row.key === TIMBER_ADDITIONAL_INFORMATION_KEY);
  if (info !== undefined && !isLines(info.value)) malformedKeys.push(info.key);
  const election = rows.find((row) => row.key === TIMBER_SECTION_631A_KEY);
  if (election !== undefined && !isTimberElection(election.value)) malformedKeys.push(election.key);
  return {
    acquisitions: pick(PREFIX.acquisition, isTimberAcquisition),
    accounts: pick(PREFIX.account, isTimberAccount),
    sales: pick(PREFIX.sale, isTimberSale),
    stands: pick(PREFIX.stand, isTimberStand),
    landAccounts: pick(PREFIX.landAccount, isTimberLandAccount),
    additionalInformation: info !== undefined && isLines(info.value) ? info.value : undefined,
    section631a:
      election !== undefined && isTimberElection(election.value)
        ? (election.value as TimberSection631a)
        : undefined,
    malformedKeys,
  };
}

/* Whether the return has any timber fact at all. */
export function hasTimberFacts(timber: TimberFacts): boolean {
  return (
    timber.acquisitions.length +
      timber.accounts.length +
      timber.sales.length +
      timber.stands.length +
      timber.landAccounts.length +
      timber.malformedKeys.length >
      0 || timber.additionalInformation !== undefined
  );
}
