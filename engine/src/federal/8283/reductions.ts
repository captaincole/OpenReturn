/*
 * The reductions of section 170(e)(1): a gift of property that has gained in
 * value deducts its FMV less the gain that would not have been long-term
 * capital gain (usc-26-2025::sec::s170::e-1-A), and, in the cases of
 * ::e-1-B, less the long-term gain as well. The instructions list both
 * (irs-8283-inst-2025::sec::fair-market-value-fmv::b01–b03). Pure functions;
 * deduction.ts applies them to the part given.
 *
 * Every reduction is of gain, so a gift worth no more than its basis is never
 * reduced, and the answers below are asked only of a gift that may have gained.
 */

import {
  ALL_TO_FIFTY_PERCENT_ORGANIZATIONS,
  CAPITAL_GAIN_FIFTY_PERCENT_ELECTION,
  type NoncashGiftFactValue,
  type NoncashPropertyType,
} from "../../facts/index.js";
import { atLeast } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { heldMoreThanOneYear } from "./dates.js";

/* The return's answers that change a gift's deduction. */
export interface GiftTerms {
  /* charitable.all_to_fifty_percent_organizations. */
  allToFiftyPercentOrganizations?: boolean;
  /* The section 170(b)(1)(C)(iii) election, made for the return. */
  fiftyPercentElection?: boolean;
}

export const NO_TERMS: GiftTerms = {};

export function giftTermsOf(inputs: ResolverInputs): GiftTerms {
  const all = inputs.factByKey.get(ALL_TO_FIFTY_PERCENT_ORGANIZATIONS);
  return {
    allToFiftyPercentOrganizations: typeof all === "boolean" ? all : undefined,
    fiftyPercentElection: inputs.decisionByKey.get(CAPITAL_GAIN_FIFTY_PERCENT_ELECTION) === true,
  };
}

/*
 * Property that is not tangible personal property: real property, an
 * easement, securities, digital assets, intellectual property. The rest is
 * tangible personal property (Pub. 526 future-interest-in-tangible-personal),
 * which an unrelated use limits to basis.
 */
const NOT_TANGIBLE_PERSONAL: ReadonlySet<NoncashPropertyType> = new Set([
  "real_estate",
  "conservation",
  "publicly_traded_security",
  "other_security",
  "digital_asset",
  "intellectual_property",
]);

export const isTangiblePersonalProperty = (gift: NoncashGiftFactValue): boolean =>
  !NOT_TANGIBLE_PERSONAL.has(gift.propertyType);

/*
 * Personal-use property is worth less than it cost unless a basis says
 * otherwise (federal/schedule-a/QUESTIONS.md): with no basis stated, no gain.
 */
const PERSONAL_USE: ReadonlySet<NoncashPropertyType> = new Set(["vehicle", "clothing_household"]);

export const assumedNoGain = (gift: NoncashGiftFactValue): boolean =>
  PERSONAL_USE.has(gift.propertyType);

/* The property a donor can create (usc-26-2025::sec::s1221::a-3) or that can be taxidermy. */
const CAN_BE_PREPARED_BY_DONOR: ReadonlySet<NoncashPropertyType> = new Set([
  "art",
  "collectible",
  "other",
]);

/* The property that can be depreciated in a business: section 1245 and 1250 property. */
const CAN_HAVE_RECAPTURE: ReadonlySet<NoncashPropertyType> = new Set(["equipment", "real_estate"]);

/* usc-26-2025::sec::s170::e-1-B-i-II: "applicable property" has a claimed value over $5,000. */
const APPLICABLE_PROPERTY_OVER = 5000;

type Answer = boolean | undefined;

/* ::e-1-A: ordinary income property, which deducts at most its basis. */
function ordinaryIncomeProperty(gift: NoncashGiftFactValue): Answer {
  if (gift.propertyType === "inventory") return true;
  const created = CAN_BE_PREPARED_BY_DONOR.has(gift.propertyType) ? gift.preparedByDonor : false;
  if (created === true) return true;
  const held = heldMoreThanOneYear(gift);
  if (held === false) return true;
  return held === undefined || created === undefined ? undefined : false;
}

/*
 * A qualified vehicle's Form 1098-C answers the question. The donee that sells
 * it (no exception) puts it to an unrelated use: "if the painting is sold ...,
 * the use is an unrelated use" (irs-pub-526-2025::sec::capital-gain-property::b04).
 * An exception (the donee's significant use or material improvement, or a
 * transfer to a needy individual "to further the organization's charitable
 * purpose", cars-boats-and-airplanes::b04) is a related use.
 */
function unrelatedUse(gift: NoncashGiftFactValue): Answer {
  if (!isTangiblePersonalProperty(gift)) return false;
  const vehicle = gift.propertyType === "vehicle" ? gift.vehicle : undefined;
  if (vehicle !== undefined) return !vehicle.fmvException;
  return gift.unrelatedUse;
}

function disposedInYear(gift: NoncashGiftFactValue, value: number): Answer {
  if (!isTangiblePersonalProperty(gift) || value <= APPLICABLE_PROPERTY_OVER) return false;
  return gift.disposedWithoutCertification;
}

/* To a 50% limit organization: by the return's answer, or by the gift's own. */
export function toFiftyPercentOrganization(gift: NoncashGiftFactValue, terms: GiftTerms): Answer {
  if (terms.allToFiftyPercentOrganizations === true) return true;
  return gift.fiftyPercentOrganization;
}

/* ::e-1-B-ii and ::e-5-B: not for publicly traded stock (qualified appreciated stock). */
function toPrivateFoundation(gift: NoncashGiftFactValue, terms: GiftTerms): Answer {
  if (gift.propertyType === "publicly_traded_security") return false;
  const toFifty = toFiftyPercentOrganization(gift, terms);
  if (toFifty !== false) return toFifty === true ? false : undefined;
  return gift.privateNonoperatingFoundation;
}

function byElection(gift: NoncashGiftFactValue, terms: GiftTerms): Answer {
  if (!terms.fiftyPercentElection) return false;
  return toFiftyPercentOrganization(gift, terms);
}

/* One true settles it; otherwise one unknown leaves it unknown. */
function anyOf(answers: Answer[]): Answer {
  if (answers.some((answer) => answer === true)) return true;
  return answers.some((answer) => answer === undefined) ? undefined : false;
}

/*
 * The gift deducts at most its basis: ordinary income property (::e-1-A:
 * inventory, a capital asset held 1 year or less, a work the donor created),
 * or capital gain property in a case of ::e-1-B (tangible personal property
 * put to an unrelated use or disposed of in the year without certification,
 * a gift to a private nonoperating foundation, intellectual property,
 * taxidermy) or of the election of ::b-1-C-iii. Undefined while an answer waits.
 */
export function reducedToBasis(
  gift: NoncashGiftFactValue,
  value: number,
  terms: GiftTerms,
): Answer {
  if (gift.propertyType === "intellectual_property") return true;
  return anyOf([
    ordinaryIncomeProperty(gift),
    unrelatedUse(gift),
    disposedInYear(gift, value),
    toPrivateFoundation(gift, terms),
    byElection(gift, terms),
  ]);
}

/* The ordinary income from depreciation (::e-1-cont); 0 for property that cannot have it. */
const recaptureOf = (gift: NoncashGiftFactValue): number | undefined =>
  CAN_HAVE_RECAPTURE.has(gift.propertyType) ? gift.depreciationRecapture : 0;

/*
 * The deduction of a part worth `value` with `basis`, before the vehicle and
 * state tax credit limits are applied by the caller; undefined while an
 * answer waits. Property used in a business deducts its FMV less the gain
 * that depreciation makes ordinary income (irs-pub-526-2025::sec::ordinary-income-property::b01).
 */
export function reducedAmount(
  gift: NoncashGiftFactValue,
  part: { value: number; basis: number | undefined },
  terms: GiftTerms,
): number | undefined {
  const { value, basis } = part;
  if (basis !== undefined && basis >= value) return value;
  if (basis === undefined && assumedNoGain(gift)) return value;
  const toBasis = reducedToBasis(gift, value, terms);
  if (toBasis === undefined) return undefined;
  if (toBasis) return basis === undefined ? undefined : basis;
  const recapture = recaptureOf(gift);
  if (recapture === undefined) return undefined;
  const ordinary = basis === undefined ? recapture : Math.min(recapture, value - basis);
  return atLeast(0, value - ordinary);
}
