/*
 * One property's part of Form 3468 (Parts II to VII) and why its total cannot
 * reach Form 3800, from the property fact alone. Form 4562 reads it for the
 * basis reduction of the property's asset (federal/4562/creditBasis.ts), so it
 * imports no module that reads the return's facts.
 */

import type { InvestmentCreditPropertyFact } from "../../facts/index.js";
import {
  PWA_CLAIM_OF_INVESTMENT_PART,
  pwaFacilitiesFor,
  pwaFacilityKeyFor,
  type PwaFacilityFact,
} from "../../facts/kinds/pwaVerification.js";
import { energyLines } from "./energy.js";
import { placedIn2025, PWA_START, WAITING, type Waiting } from "./lines.js";
import {
  advancedEnergyLines,
  advancedManufacturingLines,
  cleanElectricityLines,
  coalGasificationLines,
  type PartResult,
} from "./parts.js";
import { qualifiedCreditFact } from "./qualifiedBasis.js";
import { rehabilitationLines } from "./rehabilitation.js";

const NOT_THIS_YEAR =
  "Parts II to VI take property placed in service during the tax year (Part I line 5 is not in 2025); the engine does not model qualified progress expenditures.";
const TRANSFER_GAP =
  "A section 6418 transfer is for the credits of Parts III, V and VI (irs-3468-inst-2025::sec::credit-transfers::b01).";
const LESSEE_TRANSFER_GAP =
  "A lessee's credit under a section 48(d) election (line 13) cannot be transferred under section 6418: it is not determined with respect to the lessee (irs-3800-inst-2025::sec::transfer-of-eligible-credits-under-section-6418::b01; 26 CFR 1.6418-2(a)(4)(iii)).";
const ELECTIVE_GAP =
  "An individual makes the elective payment election only for the advanced manufacturing investment credit, Part IV (irs-3468-inst-2025::sec::elective-payment-under-section::b01); sections 48C, 48E and 48 allow it for applicable entities (applicable-entities::b01).";

/* The part that figures the property's credit: its lines and total, or waiting for an answer. */
export function partResult(fact: InvestmentCreditPropertyFact): PartResult {
  const { facility, credit, passThroughEin } = fact.value;
  switch (credit.part) {
    case "advanced_coal_gasification":
      return coalGasificationLines(credit.investment);
    case "advanced_energy":
      return advancedEnergyLines(credit.investment, facility, passThroughEin);
    case "advanced_manufacturing":
      return advancedManufacturingLines(credit.investment, facility);
    case "clean_electricity":
      return cleanElectricityLines(credit.investment, facility);
    case "energy":
      return energyLines(credit.investment, facility);
    case "rehabilitation":
      return rehabilitationLines(credit.investment, facility, passThroughEin);
  }
}

/* Why the total cannot reach Form 3800 as figured; undefined when it can. */
export function electionGap(fact: InvestmentCreditPropertyFact): string | undefined {
  const { credit, transfer, electivePayment, facility } = fact.value;
  if (credit.part !== "rehabilitation" && !placedIn2025(facility)) return NOT_THIS_YEAR;
  const transferable = ["advanced_energy", "clean_electricity", "energy"].includes(credit.part);
  if (transfer !== undefined && !transferable) return TRANSFER_GAP;
  if (transfer !== undefined && facility.lessee !== undefined) return LESSEE_TRANSFER_GAP;
  if (electivePayment !== undefined && credit.part !== "advanced_manufacturing")
    return ELECTIVE_GAP;
  return undefined;
}

/*
 * "If you're claiming a credit under section 48C in Part III; under section
 * 48E in Part V; or under section 48 in Part VI, and you're claiming the
 * increased credit amount for meeting the prevailing wage and apprenticeship
 * (PWA) requirements, you must file Form 7220 ... for each facility"
 * (irs-3468-inst-2025::sec::what-s-new::b01): line 8a, or line 8b. "If you're
 * claiming the increased credit or deduction amounts and satisfy the BOC or
 * the One Megawatt exception, you're not required to file Form 7220"
 * (irs-7220-inst-2025::sec::beginning-of-construction-boc-and-one::b01): so
 * line 8b needs it only for construction from January 29, 2023 (26 CFR
 * § 1.45-12(a)) and without line 7a, a net output under 1 MW.
 */
export function claimsPwaIncrease(fact: InvestmentCreditPropertyFact): boolean {
  const { credit, facility } = fact.value;
  return (
    (credit.part === "advanced_energy" && facility.prevailingWage === "yes_48c") ||
    ((credit.part === "clean_electricity" || credit.part === "energy") &&
      facility.prevailingWage === "yes_48_48e" &&
      facility.constructionBegan >= PWA_START &&
      (facility.netOutputUnder1Mw !== "yes" || !oneMegawattEligible(fact)))
  );
}

/*
 * DECISION (2026-12-16, by the author, 7220-6): line 7a removes the Form 7220
 * wait only for property the One Megawatt Exception can cover. "Because
 * electrochromic glass property ..., fiber-optic solar energy property ..., and
 * microgrid controllers ... do not generate electricity or thermal energy,
 * these energy properties are not eligible for the One Megawatt Exception"
 * (cfr-26-2025::sec::s1.48-13::e-1); Section M rates read only line 8b ("If
 * you checked the box in Part I, line 8b, enter 6%", irs-3468-face-2025::sec::face-part-vi-7::b01).
 * So solar illumination (energy 1 and 2), microgrid controllers and clean
 * hydrogen claim the increase only through line 8b, and need Form 7220 with it.
 */
function oneMegawattEligible(fact: InvestmentCreditPropertyFact): boolean {
  const { credit } = fact.value;
  if (credit.part !== "energy") return true;
  const property = credit.investment.property;
  if (property.section === "solar") return property.kind !== "illumination";
  return property.section !== "microgrid_controller" && property.section !== "clean_hydrogen";
}

const DECLINED_GAP =
  "The property claims the increased credit for the prevailing wage and apprenticeship requirements, which needs a filed Form 7220 (irs-3468-inst-2025::sec::what-s-new::b01), but the decision decisions.scope.must_file_7220 is false.";

const lineSixGap = (key: string, claimedOn: string, expected: string) =>
  `The Form 7220 ${key} covers this property but checks line 6 "${claimedOn}"; the property's credit is on Form 3468 "${expected}", and Form 4255 takes the penalties on the line of the line 6 form.`;

/*
 * The Form 7220 check of a property that claims the increased credit: `wait`
 * names the fact it waits for (pwa.facility.<the property's slug>) when no
 * Form 7220 covers it (pwaCovers); `gap` when one covers it with another form
 * on line 6, or when the return files no Form 7220 by decision
 * (`form7220Declined`): an unfiled Form 7220 covers nothing.
 */
export function form7220Check(
  fact: InvestmentCreditPropertyFact,
  pwaFacts: readonly PwaFacilityFact[],
  form7220Declined = false,
): { wait?: string; gap?: string } {
  if (!claimsPwaIncrease(fact)) return {};
  if (form7220Declined) return { gap: DECLINED_GAP };
  const covering = pwaFacilitiesFor(pwaFacts, fact.key);
  if (covering.length === 0) return { wait: pwaFacilityKeyFor(fact.key) };
  const expected = PWA_CLAIM_OF_INVESTMENT_PART[fact.value.credit.part];
  // A Form 7220 with no line 6 answer waits on its own form (7220/plan.ts).
  const other = covering.find(
    (each) => each.value.claimedOn !== undefined && each.value.claimedOn !== expected,
  );
  return other === undefined ? {} : { gap: lineSixGap(other.key, other.value.claimedOn, expected) };
}

/* A property as Form 3468 figures it: the fact on its qualified basis, its part's lines, and why its total cannot reach Form 3800. */
export interface FiguredProperty {
  fact: InvestmentCreditPropertyFact;
  result: Exclude<PartResult, Waiting>;
  reason?: string;
}

/*
 * The property's part on its qualified basis (qualifiedBasis.ts), before the
 * Form 7220 check: `basisAfterSection179` is the business basis of its linked
 * Form 4562 asset after a section 179 deduction, undefined without one.
 */
export function figuredBeforeForm7220(
  fact: InvestmentCreditPropertyFact,
  basisAfterSection179: number | undefined,
): FiguredProperty | Waiting {
  const qualified = qualifiedCreditFact(fact, basisAfterSection179);
  if (qualified === WAITING) return WAITING;
  const figured = "gap" in qualified ? fact : qualified;
  const result = partResult(figured);
  if (result === WAITING) return WAITING;
  const qualifiedGap = "gap" in qualified ? qualified.gap : undefined;
  return { fact: figured, result, reason: electionGap(figured) ?? qualifiedGap ?? result.gap };
}

/*
 * The property as Form 3468 figures it. A property whose total could reach
 * Form 3800 and that claims the increased PWA credit waits for its Form 7220,
 * or is a gap when that Form 7220 names another form (form7220Check); a gap or
 * another missing answer comes first.
 */
export function figuredProperty(
  fact: InvestmentCreditPropertyFact,
  basisAfterSection179: number | undefined,
  pwaFacts: readonly PwaFacilityFact[],
  form7220Declined = false,
): FiguredProperty | Waiting {
  const figured = figuredBeforeForm7220(fact, basisAfterSection179);
  if (figured === WAITING || figured.reason !== undefined) return figured;
  const check = form7220Check(fact, pwaFacts, form7220Declined);
  if (check.wait !== undefined) return WAITING;
  return check.gap === undefined ? figured : { ...figured, reason: check.gap };
}
