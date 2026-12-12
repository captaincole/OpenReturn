/*
 * The basis Form 3468 figures a property's credit on: the basis the property
 * fact states, less two amounts that are not investment credit property.
 *
 * - Qualified interconnection property (Part I line 3e) counts only "in
 *   connection with a qualified facility that has a maximum net output of not
 *   greater than 5 MW ac" (irs-3468-inst-2025::sec::part-v-clean-electricity-investment::b02;
 *   part-vi-energy-credit-under-section::b05), and "does not apply to Form
 *   3468, Part VI, Section C, line 5a; Sections H, J, K, M; and parts of
 *   Section B ... and Section I" (::b06). The fact then states the cost, and
 *   it leaves the basis and the box.
 * - "Certain MACRS business property to the extent it has been expensed under
 *   section 179" is not investment credit property
 *   (irs-3468-inst-2025::sec::investment-credit-property::b01). The caller
 *   gives the basis of the linked Form 4562 asset after its section 179
 *   deduction (4562/investmentCreditSection179.ts).
 */

import type {
  InvestmentCreditFacility,
  InvestmentCreditPart,
  InvestmentCreditPropertyFact,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import {
  INTERCONNECTION_CAPACITY_LIMIT_KW,
  totalAcCapacityKw,
  WAITING,
  type Waiting,
} from "./lines.js";

/* The fact as figured, waiting for the interconnection cost, or a gap. */
export type QualifiedFact = InvestmentCreditPropertyFact | Waiting | { gap: string };

const COST_ABOVE_BASIS_GAP =
  "The stated interconnection property cost is more than the basis it is part of, so the basis without it cannot be figured (irs-3468-inst-2025::sec::part-vi-energy-credit-under-section::b05).";

/* A part's basis amounts in a fixed order, and the part rebuilt from new amounts. */
interface BasisFields {
  amounts: Array<number | undefined>;
  rebuild: (amounts: Array<number | undefined>) => InvestmentCreditPart;
}

const COAL_KEYS = [
  "integratedGasification",
  "advancedCoal",
  "advancedCoalSequestration",
  "gasificationSequestration",
  "otherGasification",
] as const;

function coalFields(
  credit: Extract<InvestmentCreditPart, { part: "advanced_coal_gasification" }>,
): BasisFields {
  const investment = credit.investment;
  return {
    amounts: COAL_KEYS.map((key) => investment[key]),
    rebuild: (amounts) => {
      const next = { ...investment };
      COAL_KEYS.forEach((key, index) => {
        if (next[key] !== undefined) next[key] = amounts[index];
      });
      return { part: credit.part, investment: next };
    },
  };
}

function energyFields(credit: Extract<InvestmentCreditPart, { part: "energy" }>): BasisFields {
  const property = credit.investment.property;
  const withProperty = (next: typeof property): InvestmentCreditPart => ({
    part: "energy",
    investment: { ...credit.investment, property: next },
  });
  if (property.section !== "fuel_cell") {
    return {
      amounts: [property.basis],
      rebuild: ([basis]) => withProperty({ ...property, basis: basis ?? 0 }),
    };
  }
  const { before2008, after2008 } = property;
  return {
    amounts: [before2008?.basis, after2008?.basis],
    rebuild: ([before, after]) =>
      withProperty({
        ...property,
        before2008: before2008 && { ...before2008, basis: before ?? 0 },
        after2008: after2008 && { ...after2008, basis: after ?? 0 },
      }),
  };
}

function basisFieldsOf(credit: InvestmentCreditPart): BasisFields {
  switch (credit.part) {
    case "advanced_coal_gasification":
      return coalFields(credit);
    case "advanced_energy":
      return {
        amounts: [credit.investment.qualifiedInvestment],
        rebuild: ([amount]) => ({
          part: credit.part,
          investment: { ...credit.investment, qualifiedInvestment: amount ?? 0 },
        }),
      };
    case "advanced_manufacturing":
      return {
        amounts: [credit.investment.basis],
        rebuild: ([amount]) => ({
          part: credit.part,
          investment: { ...credit.investment, basis: amount ?? 0 },
        }),
      };
    case "clean_electricity":
      return {
        amounts: [credit.investment.facilityBasis, credit.investment.storageBasis],
        rebuild: ([facilityBasis, storageBasis]) => ({
          part: credit.part,
          investment: { ...credit.investment, facilityBasis, storageBasis },
        }),
      };
    case "energy":
      return energyFields(credit);
    case "rehabilitation":
      return {
        amounts: [credit.investment.qualifiedExpenditures],
        rebuild: ([amount]) => ({
          part: credit.part,
          investment: { ...credit.investment, qualifiedExpenditures: amount ?? 0 },
        }),
      };
  }
}

/* Part VI property types that do not take qualified interconnection property (part-vi-energy-credit-under-section::b06). */
function interconnectionExcludedProperty(
  credit: InvestmentCreditPart,
  facility: InvestmentCreditFacility,
): boolean {
  if (credit.part !== "energy") return false;
  const property = credit.investment.property;
  switch (property.section) {
    case "fuel_cell":
      // The cost goes on line 5f (::b05), so only a fuel cell with line 5a alone cannot take it.
      return property.before2008 !== undefined && property.after2008 === undefined;
    case "geothermal_heat_pump":
    case "biogas":
    case "microgrid_controller":
    case "clean_hydrogen":
      return true;
    case "solar":
      return property.kind === "illumination";
    case "energy_storage":
      return facility.capacity?.storage?.thermal === true;
    default:
      return false;
  }
}

/* True when line 3e is checked and the property cannot take interconnection property. */
export function interconnectionNotAllowed(fact: InvestmentCreditPropertyFact): boolean {
  const { credit, facility } = fact.value;
  if (credit.part !== "clean_electricity" && credit.part !== "energy") return false;
  if (facility.interconnectionProperty !== true) return false;
  if (interconnectionExcludedProperty(credit, facility)) return true;
  const acKw = totalAcCapacityKw(facility.capacity);
  return acKw !== undefined && acKw > INTERCONNECTION_CAPACITY_LIMIT_KW;
}

/* The basis amount that holds the interconnection cost: Section A before B on Part V, line 5f before 5a on Section C. */
function interconnectionFieldIndex(credit: InvestmentCreditPart): number {
  if (credit.part === "clean_electricity") {
    return credit.investment.facilityBasis !== undefined ? 0 : 1;
  }
  if (credit.part === "energy" && credit.investment.property.section === "fuel_cell") {
    return credit.investment.property.after2008 !== undefined ? 1 : 0;
  }
  return 0;
}

function withoutInterconnection(fact: InvestmentCreditPropertyFact): QualifiedFact {
  if (!interconnectionNotAllowed(fact)) return fact;
  const { facility, credit } = fact.value;
  const cost = facility.interconnectionCost;
  if (cost === undefined) return WAITING;
  const fields = basisFieldsOf(credit);
  const index = interconnectionFieldIndex(credit);
  const held = fields.amounts[index] ?? 0;
  if (cost > held) return { gap: COST_ABOVE_BASIS_GAP };
  const amounts = fields.amounts.map((amount, each) => (each === index ? held - cost : amount));
  return {
    key: fact.key,
    value: {
      ...fact.value,
      facility: { ...facility, interconnectionProperty: false },
      credit: fields.rebuild(amounts),
    },
  };
}

/* Each stated amount less its share of `reduction`, in proportion to the amounts; the last takes the rounding. */
function lessInProportion(
  amounts: Array<number | undefined>,
  reduction: number,
): Array<number | undefined> {
  const total = sum(...amounts);
  const present = amounts.flatMap((amount, index) => (amount ? [index] : []));
  const lastIndex = present[present.length - 1];
  let taken = 0;
  return amounts.map((amount, index) => {
    if (!amount) return amount;
    const share =
      index === lastIndex ? reduction - taken : roundDollars((reduction * amount) / total);
    taken += share;
    return amount - share;
  });
}

/*
 * DECISION (2026-12-11, by the author, 3468-2): with a section 179 deduction
 * on the linked Form 4562 asset, the credit basis is the lesser of the stated
 * basis and the asset's business basis after that deduction; a cut spread
 * over two or more basis lines is shared in proportion to them.
 * - "Investment credit property doesn't include ... Certain MACRS business
 *   property to the extent it has been expensed under section 179"
 *   (irs-3468-inst-2025::sec::investment-credit-property::b01).
 * - "A taxpayer who elects to expense under section 179 must reduce the
 *   depreciable basis of the section 179 property by the amount of the
 *   section 179 expense deduction" (cfr-26-2025::sec::s1.179-1::f-1).
 * Neither text says which part of an asset the expensed cost is when the
 * asset holds more than the credit property, or the property has two basis
 * lines. The lesser amount never counts one dollar twice, whether the fact
 * states the basis before or after the deduction.
 */
function lessSection179(
  fact: InvestmentCreditPropertyFact,
  basisAfterSection179: number | undefined,
): InvestmentCreditPropertyFact {
  if (basisAfterSection179 === undefined) return fact;
  const fields = basisFieldsOf(fact.value.credit);
  const excess = sum(...fields.amounts) - basisAfterSection179;
  if (excess <= 0) return fact;
  const credit = fields.rebuild(lessInProportion(fields.amounts, excess));
  return { key: fact.key, value: { ...fact.value, credit } };
}

/* The property fact Form 3468 figures: without disallowed interconnection property, then within the basis left after section 179. */
export function qualifiedCreditFact(
  fact: InvestmentCreditPropertyFact,
  basisAfterSection179: number | undefined,
): QualifiedFact {
  const withoutLine3e = withoutInterconnection(fact);
  if (withoutLine3e === WAITING || "gap" in withoutLine3e) return withoutLine3e;
  return lessSection179(withoutLine3e, basisAfterSection179);
}
