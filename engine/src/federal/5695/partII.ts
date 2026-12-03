import type {
  EnergyHomeAddress,
  EnergyImprovementItem,
  EnergyInvoiceFactValue,
  EnergyItemKind,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import type { Form5695FilingInfo } from "./filingInfo.js";
import { copyInvoices, copyItems, spouseHomeAddressWaits } from "./mainHomes.js";
import { homeOf, sameHome } from "./partI.js";

export const CREDIT_RATE = 0.3;

const SECTION_A: readonly EnergyItemKind[] = ["insulation", "exterior_door", "window_skylight"];

/*
 * Specified property needs a QMID: "For exterior doors, windows, and skylights
 * installed in 2025, a valid QMID must be reported" and "For qualified energy
 * property installed in 2025, a valid QMID must be reported"
 * (irs-5695-inst-2025::sec::section-a-qualified-energy-efficiency::b01,
 * section-b-residential-energy-property::b01). Insulation and audits have no QMID box.
 */
const NO_QMID: readonly EnergyItemKind[] = ["insulation", "home_energy_audit"];

export const needsQmid = (kind: EnergyItemKind): boolean => !NO_QMID.includes(kind);

const QMID_LENGTH = 4;
const isLetterOrDigit = (char: string): boolean =>
  ("0" <= char && char <= "9") || ("A" <= char && char <= "Z") || ("a" <= char && char <= "z");

/*
 * "the four-character alphanumeric unique qualified manufacturer identification
 * number (QMID)" (irs-5695-inst-2025::sec::what-s-new::b01). Any other text is
 * not a valid QMID, and 25C(h)(1) allows no credit for the item without one.
 */
export const isQmid = (value: string | undefined): boolean =>
  value !== undefined && value.length === QMID_LENGTH && [...value].every(isLetterOrDigit);

/* An item that cannot count until its QMID is stated. */
export const lacksQmid = (item: EnergyImprovementItem): boolean =>
  needsQmid(item.kind) && !isQmid(item.qmid);

/* Section B property other than an audit: lines 21a and 21b ask about it. */
export const isEnergyProperty = (kind: EnergyItemKind): boolean =>
  !SECTION_A.includes(kind) && kind !== "home_energy_audit";

/*
 * "If less than 80% of the use of an item is for nonbusiness purposes, only
 * that portion of the costs that is allocable to the nonbusiness use can be
 * used to determine either credit" (irs-5695-inst-2025::sec::who-can-take-the-credits::b02;
 * 25D(e)(7), which 25C(f)(1) applies).
 */
const NONBUSINESS_FULL_COST_PERCENT = 80;
const PERCENT = 100;
export function creditableCost(item: EnergyImprovementItem): number {
  const share = item.nonbusinessUsePercent;
  if (share === undefined || share >= NONBUSINESS_FULL_COST_PERCENT) return item.cost;
  return (item.cost * share) / PERCENT;
}

/*
 * DECISION (2026-11-29, by the author, 5695-2): Line 17e's instruction skips
 * only Section A: "If you check the 'Yes' box, skip lines 18a through 20d"
 * (irs-5695-inst-2025::sec::line-17e::b01). The same block and the caution say
 * the whole credit: "You cannot claim the credit for expenses related to the
 * construction of a new home" (line-17e::b01) and "The energy efficient home
 * improvement credit (Part II) is only available for existing homes"
 * (who-can-take-the-credits::b02). The engine follows the second for each item:
 * an item stated as related to the construction of the home counts on no line
 * of Part II, Section B included, because the caution covers all of Part II.
 */
const forExistingHome = (item: EnergyImprovementItem): boolean =>
  item.relatedToHomeConstruction !== true;

/* Section B property a line 17e Yes leaves in doubt: it waits for the item's construction answer. */
export const constructionAnswerWaits = (item: EnergyImprovementItem): boolean =>
  isEnergyProperty(item.kind) && item.relatedToHomeConstruction === undefined;

/*
 * An item waits for an answer inside its invoice: its QMID, its nonbusiness
 * share when the home has a business use, or (line 17e Yes) whether it is
 * related to the construction of the home. The resolver lists the invoice again.
 */
export function itemWaits(info: Form5695FilingInfo, item: EnergyImprovementItem): boolean {
  return (
    lacksQmid(item) ||
    (info.homeEnergyBusinessUse === true && item.nonbusinessUsePercent === undefined) ||
    (info.homeEnergyNewConstruction === true && constructionAnswerWaits(item))
  );
}

/* Line 26a waits for its answer while an audit is recorded. */
const auditAnswerWaits = (info: Form5695FilingInfo): boolean =>
  info.homeEnergyAuditQualifies === undefined &&
  (info.energyItems ?? []).some((item) => item.kind === "home_energy_audit");

/*
 * Part II's amounts wait while an answer they need is missing: every amount
 * line is blank, so no total leaves out an item that may count.
 */
export const partIIWaits = (info: Form5695FilingInfo): boolean =>
  (info.energyItems ?? []).some((item) => itemWaits(info, item)) ||
  auditAnswerWaits(info) ||
  (info.energyInvoices ?? []).some((invoice) => spouseHomeAddressWaits(info, invoice));

export function itemsOf(info: Form5695FilingInfo, kind: EnergyItemKind): EnergyImprovementItem[] {
  return copyItems(info)
    .filter((i) => i.kind === kind && forExistingHome(i))
    .sort((left, right) => right.cost - left.cost);
}

export function hasSectionA(info: Form5695FilingInfo): boolean {
  return copyItems(info).some((i) => SECTION_A.includes(i.kind));
}

/* Lines 21a and 21b: qualified energy property, not an audit. */
export function hasEnergyProperty(info: Form5695FilingInfo): boolean {
  return copyItems(info).some((i) => isEnergyProperty(i.kind));
}

export function hasEnablingProperty(info: Form5695FilingInfo): boolean {
  return itemsOf(info, "enabling_property").length > 0;
}

/*
 * Form 5695: a No on line 17a, 17b, or 17c bars the credit. Section A property
 * must also be "installed on or in your main home that you owned during 2025"
 * (irs-5695-inst-2025::sec::section-a-qualified-energy-efficiency::b01; 25C(c)(1)(A):
 * "owned and used by the taxpayer as the taxpayer's principal residence"). The
 * form has no box for it: with No, lines 17d through 20d stay blank.
 */
export function sectionAApplies(info: Form5695FilingInfo): boolean {
  return (
    hasSectionA(info) &&
    info.homeEnergyMainHomeInUs === true &&
    info.homeEnergyOriginalUser === true &&
    info.homeEnergyLastsFiveYears === true &&
    info.homeEnergyOwnsMainHome === true
  );
}

/* Form 5695 line 17e: "If you check the Yes box, skip lines 18a through 20d." */
export function sectionAQualifies(info: Form5695FilingInfo): boolean {
  return sectionAApplies(info) && info.homeEnergyNewConstruction === false;
}

/* An invoice's Section B property is at the home on the return. */
function atReturnHome(info: Form5695FilingInfo, invoice: EnergyInvoiceFactValue): boolean {
  const home = homeOf(info, undefined);
  return invoice.home === undefined || (home !== undefined && sameHome(invoice.home, home));
}

/* Line 21a is asked when the main home is not in the United States or an invoice names another home. */
export function residenceAnswerNeeded(info: Form5695FilingInfo): boolean {
  const elsewhere = copyInvoices(info).some(
    (invoice) =>
      invoice.items.some((item) => isEnergyProperty(item.kind)) && !atReturnHome(info, invoice),
  );
  return hasEnergyProperty(info) && (info.homeEnergyMainHomeInUs === false || elsewhere);
}

/*
 * Line 21a: "a home located in the United States that you use as a residence"
 * (irs-5695-face-2025::sec::face-part-ii::b04; 25C(d)(1)(A)), not only the
 * main home. Yes without asking when all the property is at the main home in
 * the United States; otherwise the stated answer.
 */
export function line21aAnswer(info: Form5695FilingInfo): boolean | undefined {
  if (info.homeEnergyResidenceInUs !== undefined) return info.homeEnergyResidenceInUs;
  if (residenceAnswerNeeded(info)) return undefined;
  return info.homeEnergyMainHomeInUs;
}

/*
 * Lines 21a and 21b: "If you checked the 'No' box for line 21a or 21b ... Skip
 * lines 22 through 25 and line 29. Go to line 26." Line 21b is its own answer
 * ("originally placed into service by you", 25C(d)(1)(B)), not line 17b's.
 */
export function sectionBQualifies(info: Form5695FilingInfo): boolean {
  return (
    hasEnergyProperty(info) &&
    line21aAnswer(info) === true &&
    info.homeEnergyPlacedInServiceByYou === true
  );
}

/*
 * Line 25a: "If you checked the 'No' box, you cannot claim the credit for
 * enabling property. Skip lines 25b through 25e."
 */
export function enablingQualifies(info: Form5695FilingInfo): boolean {
  return (
    sectionBQualifies(info) &&
    hasEnablingProperty(info) &&
    info.homeEnergyEnablingBothIn2025 === true
  );
}

/* The items' cost: each item's nonbusiness share, cents kept, the total rounded. */
export function costOf(items: readonly EnergyImprovementItem[]): number | undefined {
  return items.length === 0 ? undefined : roundDollars(sum(...items.map(creditableCost)));
}

export function credit(amount: number | undefined, cap: number): number | undefined {
  return amount === undefined ? undefined : Math.min(roundDollars(amount * CREDIT_RATE), cap);
}

export function total(...values: Array<number | undefined>): number | undefined {
  return values.every((value) => value === undefined) ? undefined : sum(...values);
}

/* True when another occupant paid part of an item (the joint occupancy rule). */
export const sharedWithOccupants = (items: readonly EnergyImprovementItem[]): boolean =>
  items.some((item) => item.totalPaidByAllOccupants !== undefined);

/* What the taxpayer and every other occupant paid for the items; the taxpayer's cost when no one else paid. */
export function paidByAllOccupants(items: readonly EnergyImprovementItem[]): number {
  return sum(...items.map((item) => item.totalPaidByAllOccupants ?? item.cost));
}

/*
 * Joint occupancy: "If the aggregate credit that would be allowed to all
 * occupants for any item of property exceeds the credit limit below ... The
 * credit allocable to you is the credit limit for that property multiplied by a
 * fraction. The numerator is the amount you paid and the denominator is the
 * total amount paid by you and all other occupants"
 * (irs-5695-inst-2025::sec::section-b-residential-energy-property::b04). When
 * the occupants' credit stays under the limit, the fraction times the limit is
 * more than 30% of the taxpayer's cost, so the smaller of the two is the rule.
 */
export function allocatedLimit(
  credited: number | undefined,
  items: readonly EnergyImprovementItem[],
  cap: number,
): number | undefined {
  if (credited === undefined || !sharedWithOccupants(items)) return credited;
  const paid = sum(...items.map((item) => item.cost));
  return Math.min(credited, roundDollars((cap * paid) / paidByAllOccupants(items)));
}

/*
 * Line 21c: "Enter the complete address of each home where you installed
 * qualified energy property." Each invoice with Section B property names its
 * home, or the home on the return; the homes are listed in the order recorded.
 */
export function sectionBHomes(info: Form5695FilingInfo): EnergyHomeAddress[] {
  if (!sectionBQualifies(info)) return [];
  const homes: EnergyHomeAddress[] = [];
  for (const invoice of copyInvoices(info)) {
    if (!invoice.items.some((item) => isEnergyProperty(item.kind) && forExistingHome(item))) {
      continue;
    }
    const home = homeOf(info, invoice.home);
    if (home !== undefined && !homes.some((each) => sameHome(each, home))) homes.push(home);
  }
  return homes;
}
