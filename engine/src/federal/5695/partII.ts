import type {
  EnergyHomeAddress,
  EnergyImprovementItem,
  EnergyItemKind,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import type { Form5695FilingInfo } from "./filingInfo.js";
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
  !SECTION_A.includes(item.kind) &&
  item.kind !== "home_energy_audit" &&
  item.relatedToHomeConstruction === undefined;

export function itemsOf(info: Form5695FilingInfo, kind: EnergyItemKind): EnergyImprovementItem[] {
  return (info.energyItems ?? [])
    .filter((i) => i.kind === kind && forExistingHome(i))
    .sort((left, right) => right.cost - left.cost);
}

export function hasSectionA(info: Form5695FilingInfo): boolean {
  return (info.energyItems ?? []).some((i) => SECTION_A.includes(i.kind));
}

export function hasSectionB(info: Form5695FilingInfo): boolean {
  return (info.energyItems ?? []).some((i) => !SECTION_A.includes(i.kind));
}

export function hasEnablingProperty(info: Form5695FilingInfo): boolean {
  return itemsOf(info, "enabling_property").length > 0;
}

/* Form 5695: a No on line 17a, 17b, or 17c bars the credit. */
export function sectionAApplies(info: Form5695FilingInfo): boolean {
  return (
    hasSectionA(info) &&
    info.homeEnergyMainHomeInUs === true &&
    info.homeEnergyOriginalUser === true &&
    info.homeEnergyLastsFiveYears === true
  );
}

/* Form 5695 line 17e: "If you check the Yes box, skip lines 18a through 20d." */
export function sectionAQualifies(info: Form5695FilingInfo): boolean {
  return sectionAApplies(info) && info.homeEnergyNewConstruction === false;
}

export function sectionBQualifies(info: Form5695FilingInfo): boolean {
  return (
    hasSectionB(info) &&
    info.homeEnergyMainHomeInUs === true &&
    info.homeEnergyOriginalUser === true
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

export function costOf(items: readonly EnergyImprovementItem[]): number | undefined {
  return items.length === 0 ? undefined : roundDollars(sum(...items.map((i) => i.cost)));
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
  for (const invoice of info.energyInvoices ?? []) {
    if (!invoice.items.some((item) => !SECTION_A.includes(item.kind) && forExistingHome(item))) {
      continue;
    }
    const home = homeOf(info, invoice.home);
    if (home !== undefined && !homes.some((each) => sameHome(each, home))) homes.push(home);
  }
  return homes;
}
