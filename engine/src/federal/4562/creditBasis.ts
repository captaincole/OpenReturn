/*
 * The credits of Form 3468 and Form 8911 that lower the basis of a Form 4562
 * asset. "From that result, subtract any credits and deductions allocable to
 * the property ... Credit for alternative fuel vehicle refueling property ...
 * Any basis adjustment for investment credit property. See section 50(c). Any
 * basis adjustment for advanced manufacturing investment credit property. See
 * section 48D(d)(5)" (irs-4562-inst-2025::sec::section-b::b08, ::b09).
 *
 * - Form 3468: the basis goes down by the credit determined
 *   (usc-26-2025::sec::s50::c-1), by half of an energy credit or clean
 *   electricity investment credit (::c-3; irs-3468-inst-2025::sec::part-vi-energy-credit-under-section::b03),
 *   and by the advanced manufacturing investment credit (usc-26-2025::sec::s48d::d-5).
 * - Form 8911: "You must reduce the basis of the property by the sum of the
 *   amounts entered on lines 16 and 21" (irs-8911-inst-2025::sec::basis-reduction::b01);
 *   the asset depreciates the business part, so its basis goes down by line 16
 *   (usc-26-2025::sec::s30c::e-1: the credit "determined without regard to
 *   subsection (d)", before the tax limit).
 *
 * The property fact names its asset (depreciationAsset). A property that names
 * none while the return has a 2025 asset it could be makes those activities
 * wait, and the property fact is asked: the full basis is never depreciated in
 * silence. A property of a pass-through entity, a lessee's, or one owned by
 * another person is not the taxpayer's asset. The activity scope reads this
 * (facts/kinds/activitiesOnReturn.ts), so it imports no module that reads the
 * return's facts through facts/index.js.
 */

import type {
  ActivityDepreciation,
  DepreciationAssetLink,
  InvestmentCreditPropertyFact,
  RefuelingPropertyFact,
} from "../../facts/index.js";
import {
  CLEAN_VEHICLE_KEYS,
  getCleanVehicleFacts,
  type CleanVehicleFact,
  type CleanVehiclePriorYearAdditions,
} from "../../facts/kinds/cleanVehicle.js";
import { getInvestmentCreditPropertyFacts } from "../../facts/kinds/investmentCredit.js";
import { PRIOR_YEAR_KEYS } from "../../facts/kinds/priorYear.js";
import { getPwaFacilityFacts, type PwaFacilityFact } from "../../facts/kinds/pwaVerification.js";
import { isRentalFactKey } from "../../facts/kinds/rental.js";
import { atLeast, roundDollars } from "../../money.js";
import type { FilingStatus } from "../../values.js";
import { placedIn2025 as facilityPlacedIn2025, WAITING } from "../3468/lines.js";
import { figuredProperty } from "../3468/propertyResult.js";
import { sectionMOverlap } from "../3468/sectionMOverlap.js";
import { withForm7220Check } from "../8911-schedule-a/form7220.js";
import {
  hasBusinessPart,
  isThirdPartyOwned,
  line9Of,
  propertiesClaiming,
  scheduleAOf,
} from "../8911-schedule-a/properties.js";
import {
  businessUsePercent,
  TAX_YEAR_PREFIX as CLEAN_VEHICLE_YEAR_PREFIX,
  commercialLines,
  newVehicleLines,
  passesLines5To7,
  PREVIOUSLY_OWNED_PRICE_LIMIT,
  previouslyOwnedLines,
  transferred as vehicleTransferred,
} from "../8936-schedule-a/lines.js";
import {
  FILING_STATUS_CODES,
  modifiedAgi,
  overMagiLimit,
  wholeDollars,
  type LimitChart,
} from "../8936/lines.js";
import { businessBasis, placedIn2025 } from "./assets.js";
import { linkedCleanVehicleSection179 } from "./cleanVehicleSection179.js";
import { withAllowedSection179 } from "./eligibility.js";
import { linkedBasisAfterSection179 } from "./investmentCreditSection179.js";
import { linkedRefuelingSection179 } from "./refuelingSection179.js";

type FactRow = { key: string; value: unknown; category: string };
type Activity = {
  key: string;
  value: { depreciation?: ActivityDepreciation; tradeOrBusiness?: boolean };
};

/* The credit one property takes off its asset: dollars, waiting for an answer, or a gap. */
type CreditAmount = number | typeof WAITING | { gap: string };

interface PropertyCredit {
  factKey: string;
  link: DepreciationAssetLink | undefined;
  amount: CreditAmount;
  /* Whole-vehicle credits (transferred § 30D or § 25E) scale by the linked asset's business-use percentage. */
  scaleByAssetUse?: boolean;
  /* Transferred § 30D vehicle with omitted businessUsePercent: invalid if linked asset is >= 50% business use. */
  checkTransferBusinessLimit?: boolean;
  /* Clean vehicle credits: guard unmodeled basis reduction on same-year disposition/conversion. */
  checkSameYearExit?: boolean;
}

/* usc-26-2025::sec::s50::c-3: "only 50 percent of such credit shall be taken into account". */
const HALF_BASIS_PARTS: ReadonlyArray<string> = ["energy", "clean_electricity"];
const HALF = 0.5;
/* IRC § 50(c)(1) and 26 CFR § 1.47-7(c)-(e): full 20% rehabilitation credit determined in placed-in-service year. */
const REHABILITATION_FULL_RATE = 0.2;

/* A Form 3468 property placed in service in 2025 that the taxpayer owns and depreciates. */
const ownedInvestmentProperty = (fact: InvestmentCreditPropertyFact) =>
  fact.value.passThroughEin === undefined &&
  fact.value.facility.lessee === undefined &&
  facilityPlacedIn2025(fact.value.facility);

function investmentCredit(
  fact: InvestmentCreditPropertyFact,
  activities: readonly Activity[],
  pwaFacts: readonly PwaFacilityFact[],
): PropertyCredit {
  const figured = figuredProperty(fact, linkedBasisAfterSection179(fact, activities), pwaFacts);
  const link = fact.value.depreciationAsset;
  if (figured === WAITING) return { factKey: fact.key, link, amount: WAITING };
  const { result, reason } = figured;
  if (reason !== undefined) return { factKey: fact.key, link, amount: { gap: reason } };
  const credit = figured.fact.value.credit;
  if (credit.part === "rehabilitation") {
    const amount =
      result.total > 0
        ? roundDollars(credit.investment.qualifiedExpenditures * REHABILITATION_FULL_RATE)
        : 0;
    return { factKey: fact.key, link, amount };
  }
  const share = HALF_BASIS_PARTS.includes(credit.part) ? HALF : 1;
  return { factKey: fact.key, link, amount: result.total * share };
}

/* A Schedule A's line 16 after Form 4562 section 179 coordination; waiting while line 13 or Part I waits. */
function refuelingCredit(
  fact: RefuelingPropertyFact,
  activities: readonly Activity[],
  pwaFacts: readonly PwaFacilityFact[],
): PropertyCredit {
  const section179 = linkedRefuelingSection179(
    fact.key,
    fact.value,
    line9Of(fact.value),
    activities,
  );
  const link = fact.value.depreciationAsset;
  if (section179.kind === "gap")
    return { factKey: fact.key, link, amount: { gap: section179.reason } };
  if (section179.kind === "waits") return { factKey: fact.key, link, amount: WAITING };
  // The 30% credit waits for its Form 7220, as on Schedule A (Form 8911) itself; this file reads facts only, so a declined Form 7220 is Schedule A's gap.
  const scheduleA = withForm7220Check(scheduleAOf(fact, section179), {
    pwaFacts,
    declined: false,
  });
  const line16 = scheduleA.lines.line16;
  const amount = line16 ?? (scheduleA.amountsWait ? WAITING : 0);
  return { factKey: fact.key, link, amount };
}

const CLEAN_VEHICLE_MAGI_CIRCULARITY_GAP = (factKey: string) =>
  `Clean vehicle ${factKey} is linked to a Form 4562 asset, and its section 30D/25E eligibility depends on 2025 MAGI (2024 MAGI does not settle it): because Form 4562 depreciation changes 2025 AGI while the clean vehicle credit reduces depreciable basis (IRC §§ 30D(f)(1), 25E(e)), the engine does not resolve the circularity.`;

const CLEAN_VEHICLE_DISPOSITION_GAP = (factKey: string, asset: string) =>
  `Clean vehicle ${factKey} reduces the basis of "${asset}" (IRC §§ 30D(f)(1), 25E(e), 45W(d)(1)), which left business use in 2025: adjusting basis for gain or loss on disposition is not modeled.`;

const NEW_BUSINESS_TRANSFER_GAP =
  "A new clean vehicle with 50% or more business use is a section 38 general business credit and cannot be transferred to the dealer at the time of sale (26 CFR §§ 1.30D-1(b)(1), 1.30D-5(d)).";

const COMMERCIAL_TRANSFER_GAP =
  "A qualified commercial clean vehicle with a credit transferred to the dealer: Schedule A has no transfer step in Part V.";

const MISSING_VIN_TRANSFER_GAP =
  "A credit transferred to the dealer for a vehicle with no VIN on Schedule A (Form 8936) line 2: IRC §§ 30D(f)(9) and 25E(d) require the VIN on the return, and Schedule A has no repayment step for a missing VIN.";

const OUT_OF_RANGE_TRANSFER_GAP =
  "A credit transferred to the dealer for a vehicle that lines 5–7 rule out (acquired after September 30, 2025, not placed in service in 2025, or ineligible model year for line 6): Schedule A stops at line 7 and says nothing about repayment.";

const DUPLICATE_VIN_GAP = (vin: string) =>
  `VIN ${vin} appears on more than one clean vehicle fact: a vehicle cannot claim more than one clean vehicle credit (IRC § 45W(d)(3); 26 CFR § 1.30D-4(a)(3)).`;

const BUSINESS_USE_TRANSFER_LIMIT = 50;
const FULL_USE = 100;

const factValue = (facts: ReadonlyArray<FactRow>, key: string) =>
  facts.find((row) => row.key === key)?.value;

const isFilingStatus = (value: unknown): value is FilingStatus =>
  typeof value === "string" && value in FILING_STATUS_CODES;

/* True when 2024 MAGI alone guarantees eligibility, avoiding 2025 AGI ↔ Form 4562 circularity. */
function eligibleBy2024Magi(
  facts: ReadonlyArray<FactRow>,
  chart: LimitChart,
  joint: boolean,
): boolean {
  const agi2024 = factValue(facts, PRIOR_YEAR_KEYS.federalAgi);
  const status2024 = factValue(facts, CLEAN_VEHICLE_KEYS.priorYearFilingStatus);
  if (typeof agi2024 !== "number" || !Number.isFinite(agi2024) || !isFilingStatus(status2024)) {
    return false;
  }
  if (joint && status2024 !== "married_filing_jointly") return false;
  const added =
    (factValue(facts, CLEAN_VEHICLE_KEYS.priorYearMagiAdditions) as
      CleanVehiclePriorYearAdditions | undefined) ?? {};
  const line4 = modifiedAgi({
    agi: roundDollars(agi2024),
    puertoRicoExcluded: wholeDollars(added.puertoRicoExcluded),
    form2555Line45: wholeDollars(added.form2555Line45),
    form2555Line50: wholeDollars(added.form2555Line50),
    form4563Line15: wholeDollars(added.form4563Line15),
  });
  return !overMagiLimit(line4, chart, status2024);
}

/* Normalized non-empty VINs appearing on two or more 2025 clean vehicle facts. */
function duplicateVehicleVins(vehicles: readonly CleanVehicleFact[]): Set<string> {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const fact of vehicles) {
    const vin = fact.value.vin.trim().toUpperCase();
    if (vin === "") continue;
    if (seen.has(vin)) duplicates.add(vin);
    else seen.add(vin);
  }
  return duplicates;
}

/*
 * Form 8936 / Schedule A clean vehicle basis reduction (IRC §§ 30D(f)(1)/(g)(6)(A),
 * 25E(e), 45W(d)(1)). Commercial vehicles have no MAGI limit and coordinate
 * section 179 with Form 4562 Part I; new and previously owned vehicles reduce
 * basis when 2024 MAGI settles eligibility and guard circularity otherwise.
 */
function cleanVehicleCredit(
  fact: CleanVehicleFact,
  facts: ReadonlyArray<FactRow>,
  activities: readonly Activity[],
  joint: boolean,
  duplicates: ReadonlySet<string>,
): PropertyCredit {
  const vehicle = fact.value;
  const link = vehicle.depreciationAsset;
  const transferred = vehicleTransferred(vehicle);
  const vin = vehicle.vin.trim().toUpperCase();
  const personalUnlinked =
    link === undefined &&
    vehicle.kind === "new" &&
    (vehicle.businessUsePercent ?? 0) === 0 &&
    !transferred;

  if (personalUnlinked) return { factKey: fact.key, link, amount: 0 };
  if (duplicates.has(vin)) {
    return { factKey: fact.key, link, amount: { gap: DUPLICATE_VIN_GAP(vin) } };
  }
  if (vin === "") {
    return {
      factKey: fact.key,
      link,
      amount: transferred ? { gap: MISSING_VIN_TRANSFER_GAP } : 0,
    };
  }
  if (!passesLines5To7(vehicle)) {
    return {
      factKey: fact.key,
      link,
      amount: transferred ? { gap: OUT_OF_RANGE_TRANSFER_GAP } : 0,
    };
  }

  if (vehicle.kind === "commercial") {
    if (transferred) return { factKey: fact.key, link, amount: { gap: COMMERCIAL_TRANSFER_GAP } };
    if (vehicle.depreciable === false || !vehicle.acquiredForUse) {
      return { factKey: fact.key, link, amount: 0 };
    }
    if (vehicle.depreciable === undefined) {
      return {
        factKey: fact.key,
        link,
        amount: {
          gap: `Clean vehicle ${fact.key} does not state Schedule A (Form 8936) line 18b.`,
        },
      };
    }
    const section179 = linkedCleanVehicleSection179(fact.key, vehicle, activities);
    if (section179.kind === "gap") {
      return { factKey: fact.key, link, amount: { gap: section179.reason } };
    }
    if (section179.kind === "waits") return { factKey: fact.key, link, amount: WAITING };
    const { basis, poweredByGasOrDiesel, incrementalCost, grossVehicleWeightRating } = vehicle;
    if (
      basis === undefined ||
      poweredByGasOrDiesel === undefined ||
      incrementalCost === undefined ||
      grossVehicleWeightRating === undefined
    ) {
      return {
        factKey: fact.key,
        link,
        amount: {
          gap: `Clean vehicle ${fact.key} does not state Schedule A (Form 8936) lines 18d, 18e, 19 and 23.`,
        },
      };
    }
    const outcome = commercialLines({
      basis,
      section179Deduction: section179.amount,
      poweredByGasOrDiesel,
      incrementalCost,
      grossVehicleWeightRating,
    });
    const amount = outcome.kind === "commercial" ? outcome.line26 : 0;
    return { factKey: fact.key, link, amount, checkSameYearExit: true };
  }

  if (vehicle.kind === "new") {
    if (
      transferred &&
      vehicle.businessUsePercent !== undefined &&
      businessUsePercent(vehicle.businessUsePercent, vehicle.businessUseMonths) >=
        BUSINESS_USE_TRANSFER_LIMIT
    ) {
      return { factKey: fact.key, link, amount: { gap: NEW_BUSINESS_TRANSFER_GAP } };
    }
    if (vehicle.resoldWithin30Days === undefined) {
      return {
        factKey: fact.key,
        link,
        amount: { gap: `Clean vehicle ${fact.key} does not state Schedule A (Form 8936) line 8a.` },
      };
    }
    if (vehicle.resoldWithin30Days) return { factKey: fact.key, link, amount: 0 };
    if (!transferred && !vehicle.acquiredForUse) return { factKey: fact.key, link, amount: 0 };
    if (!eligibleBy2024Magi(facts, "new", joint)) {
      return {
        factKey: fact.key,
        link,
        amount: { gap: CLEAN_VEHICLE_MAGI_CIRCULARITY_GAP(fact.key) },
        checkSameYearExit: true,
      };
    }
    if (transferred) {
      const transferredAmount = roundDollars(vehicle.creditTransferredToDealer ?? 0);
      if (vehicle.businessUsePercent !== undefined) {
        const percent = businessUsePercent(vehicle.businessUsePercent, vehicle.businessUseMonths);
        if (percent > 0) {
          return {
            factKey: fact.key,
            link,
            amount: roundDollars((transferredAmount * percent) / FULL_USE),
            checkSameYearExit: true,
          };
        }
        if (link === undefined) return { factKey: fact.key, link, amount: 0 };
        return {
          factKey: fact.key,
          link,
          amount: transferredAmount,
          scaleByAssetUse: true,
          checkSameYearExit: true,
        };
      }
      return {
        factKey: fact.key,
        link,
        amount: transferredAmount,
        scaleByAssetUse: true,
        checkTransferBusinessLimit: true,
        checkSameYearExit: true,
      };
    }
    if (vehicle.tentativeCredit === undefined || vehicle.businessUsePercent === undefined) {
      return {
        factKey: fact.key,
        link,
        amount: {
          gap: `Clean vehicle ${fact.key} does not state Schedule A (Form 8936) lines 9 and 10.`,
        },
      };
    }
    const percent = businessUsePercent(vehicle.businessUsePercent, vehicle.businessUseMonths);
    const outcome = newVehicleLines(vehicle.tentativeCredit, percent);
    if (outcome.kind !== "new") return { factKey: fact.key, link, amount: 0 };
    if (percent > 0) {
      return { factKey: fact.key, link, amount: outcome.line11, checkSameYearExit: true };
    }
    return {
      factKey: fact.key,
      link,
      amount: outcome.line9,
      scaleByAssetUse: true,
      checkSameYearExit: true,
    };
  }

  // Previously owned clean vehicle (IRC § 25E(e)).
  if (vehicle.resoldWithin30Days === undefined) {
    return {
      factKey: fact.key,
      link,
      amount: { gap: `Clean vehicle ${fact.key} does not state Schedule A (Form 8936) line 13a.` },
    };
  }
  if (vehicle.resoldWithin30Days) return { factKey: fact.key, link, amount: 0 };
  const dependent = factValue(facts, CLEAN_VEHICLE_KEYS.claimableAsDependent);
  const claimableAsDependent = typeof dependent === "boolean" ? dependent : undefined;
  if (!transferred) {
    if (
      vehicle.claimedUsedCreditInPrior3Years === true ||
      (vehicle.salesPrice !== undefined && vehicle.salesPrice > PREVIOUSLY_OWNED_PRICE_LIMIT) ||
      !vehicle.acquiredForUse ||
      claimableAsDependent === true
    ) {
      return { factKey: fact.key, link, amount: 0 };
    }
  }
  if (!eligibleBy2024Magi(facts, "previously_owned", joint)) {
    return {
      factKey: fact.key,
      link,
      amount: { gap: CLEAN_VEHICLE_MAGI_CIRCULARITY_GAP(fact.key) },
      checkSameYearExit: true,
    };
  }
  if (transferred) {
    return {
      factKey: fact.key,
      link,
      amount: roundDollars(vehicle.creditTransferredToDealer ?? 0),
      scaleByAssetUse: true,
      checkSameYearExit: true,
    };
  }
  if (vehicle.claimedUsedCreditInPrior3Years === undefined || vehicle.salesPrice === undefined) {
    return {
      factKey: fact.key,
      link,
      amount: {
        gap: `Clean vehicle ${fact.key} does not state Schedule A (Form 8936) lines 13d and 14.`,
      },
    };
  }
  if (claimableAsDependent === undefined) return { factKey: fact.key, link, amount: WAITING };
  const outcome = previouslyOwnedLines(vehicle.salesPrice);
  const amount = outcome.kind === "previously_owned" ? outcome.line17 : 0;
  return { factKey: fact.key, link, amount, scaleByAssetUse: true, checkSameYearExit: true };
}

/* The return's credit properties that lower the basis of the taxpayer's own depreciable property. */
function propertyCredits(
  facts: ReadonlyArray<FactRow>,
  activities: readonly Activity[],
  joint: boolean,
): PropertyCredit[] {
  // A Section M property: no credit without the section 48(a)(15) election, a wait without the answer.
  const pwaFacts = getPwaFacilityFacts(facts);
  const investment = getInvestmentCreditPropertyFacts(facts)
    .filter(ownedInvestmentProperty)
    .flatMap((fact): PropertyCredit[] => {
      const overlap = sectionMOverlap(fact, facts);
      if (overlap === "not_elected") return [];
      if (overlap === "waits") {
        return [{ factKey: fact.key, link: fact.value.depreciationAsset, amount: WAITING }];
      }
      return [investmentCredit(fact, activities, pwaFacts)];
    });
  const refueling = propertiesClaiming(facts)
    .filter((fact) => hasBusinessPart(fact.value) && !isThirdPartyOwned(fact.value))
    .map((fact) => refuelingCredit(fact, activities, pwaFacts));
  const vehicles2025 = getCleanVehicleFacts(facts).filter((fact) =>
    fact.value.placedInServiceDate.startsWith(CLEAN_VEHICLE_YEAR_PREFIX),
  );
  const duplicates = duplicateVehicleVins(vehicles2025);
  const cleanVehicles = vehicles2025.map((fact) =>
    cleanVehicleCredit(fact, facts, activities, joint, duplicates),
  );
  return [...investment, ...refueling, ...cleanVehicles].filter((credit) => credit.amount !== 0);
}

/* Each activity's credits on its assets (by description), the facts it waits for, and its gap. */
export interface CreditBasisScope {
  reductions: Map<string, Map<string, number>>;
  waiting: Map<string, string[]>;
  gaps: Map<string, string>;
}

const assetsOf2025 = (activity: Activity) =>
  (activity.value.depreciation?.assets ?? []).filter(placedIn2025);

const ABOVE_BASIS_GAP = (factKey: string, asset: string) =>
  `The credit of ${factKey} that lowers the basis of the asset "${asset}" is more than its business-use basis: the credit lowers the basis of that property (irs-4562-inst-2025::sec::section-b::b08).`;

function addTo<V>(map: Map<string, V[]>, key: string, value: V) {
  map.set(key, [...(map.get(key) ?? []), value]);
}

/* The named activity and asset, when the return has them. */
function linkedAsset(activities: readonly Activity[], link: DepreciationAssetLink | undefined) {
  if (link === undefined || link === "none") return undefined;
  const activity = activities.find((each) => each.key === link.activityKey);
  const asset = activity && assetsOf2025(activity).find((each) => each.description === link.asset);
  return activity && asset ? { activity, asset } : undefined;
}

/* The allowed section 179 election on one linked 2025 asset (eligibility.ts). */
function allowedSection179OnAsset(activity: Activity, description: string): number {
  const depreciation = activity.value.depreciation;
  if (depreciation === undefined) return 0;
  const scoped = isRentalFactKey(activity.key)
    ? { ...depreciation, rental: { tradeOrBusiness: activity.value.tradeOrBusiness } }
    : depreciation;
  const asset = withAllowedSection179(scoped).assets?.find(
    (each) => placedIn2025(each) && each.description === description,
  );
  return asset?.section179Elected ?? 0;
}

/* Where each credit of the return lowers a basis, over the return's businesses and rentals. */
export function creditBasisScope(
  facts: ReadonlyArray<FactRow>,
  activities: readonly Activity[],
  joint = false,
): CreditBasisScope {
  const scope: CreditBasisScope = { reductions: new Map(), waiting: new Map(), gaps: new Map() };
  const candidates = activities.filter((activity) => assetsOf2025(activity).length > 0);
  for (const credit of propertyCredits(facts, activities, joint)) {
    if (credit.link === "none") continue;
    const linked = linkedAsset(activities, credit.link);
    if (linked === undefined) {
      // No link, or one to no 2025 asset: every activity that could hold the property asks for it.
      candidates.forEach((activity) => addTo(scope.waiting, activity.key, credit.factKey));
      continue;
    }
    const key = linked.activity.key;
    const description = linked.asset.description;
    if (credit.amount === WAITING) addTo(scope.waiting, key, credit.factKey);
    else if (typeof credit.amount !== "number") scope.gaps.set(key, credit.amount.gap);
    else if (credit.checkSameYearExit && linked.asset.sameYearExit !== undefined) {
      scope.gaps.set(key, CLEAN_VEHICLE_DISPOSITION_GAP(credit.factKey, description));
    } else if (
      credit.checkTransferBusinessLimit &&
      (linked.asset.businessUsePercent ?? FULL_USE) >= BUSINESS_USE_TRANSFER_LIMIT
    ) {
      scope.gaps.set(key, NEW_BUSINESS_TRANSFER_GAP);
    } else {
      const reduction = credit.scaleByAssetUse
        ? roundDollars((credit.amount * (linked.asset.businessUsePercent ?? FULL_USE)) / FULL_USE)
        : credit.amount;
      if (reduction <= 0) continue;
      const onAsset = scope.reductions.get(key) ?? new Map<string, number>();
      const total = (onAsset.get(description) ?? 0) + reduction;
      const basisAfter179 = atLeast(
        0,
        businessBasis(linked.asset) - allowedSection179OnAsset(linked.activity, description),
      );
      if (total > basisAfter179) scope.gaps.set(key, ABOVE_BASIS_GAP(credit.factKey, description));
      scope.reductions.set(key, onAsset.set(description, total));
    }
  }
  return scope;
}

/* The activity's depreciation with the credits on its assets (the first asset of each description) and what it waits for. */
export function withCreditBasis<V extends { depreciation?: ActivityDepreciation }>(
  activity: { key: string; value: V },
  scope: CreditBasisScope,
): { key: string; value: V } {
  const depreciation = activity.value.depreciation;
  const reductions = scope.reductions.get(activity.key);
  const waiting = scope.waiting.get(activity.key) ?? [];
  const gap = scope.gaps.get(activity.key);
  if (depreciation === undefined || (!reductions && waiting.length === 0 && !gap)) return activity;
  const placed = new Set<string>();
  const assets = (depreciation.assets ?? []).map((asset) => {
    const amount = reductions?.get(asset.description);
    if (amount === undefined || placed.has(asset.description) || !placedIn2025(asset)) return asset;
    placed.add(asset.description);
    return { ...asset, creditBasisReduction: amount };
  });
  const creditBasis = { waiting: [...new Set(waiting)], ...(gap ? { gap } : {}) };
  return {
    ...activity,
    value: { ...activity.value, depreciation: { ...depreciation, assets, creditBasis } },
  };
}
