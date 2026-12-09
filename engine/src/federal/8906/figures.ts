/*
 * Form 8906 from the distilled spirits facts (facts/kinds/distilledSpirits.ts):
 * lines 1 and 3 for the return, and the businesses the credit comes from. Line
 * 3 is the return's Form 3800 line 1n source of its own (form3800.ts).
 *
 * The credit is neither income nor a lower deduction. The Schedule C
 * instructions list the credits that are income on line 6 (Forms 6478 and
 * 8864, irs-1040sc-inst-2025::sec::line-6::b01) and those that lower wages on
 * line 26 (irs-1040sc-inst-2025::sec::line-26::b01); Form 8906 is in neither
 * list, and its own text names no adjustment (QUESTIONS.md). So Schedule C
 * stays as stated. This file reads only facts.
 */

import {
  ownerOf,
  statedBusinessesOnReturn,
  type BusinessFactValue,
} from "../../facts/kinds/business.js";
import {
  readDistilledSpiritsFacts,
  type DistilledSpiritsFact,
} from "../../facts/kinds/distilledSpirits.js";
import { line1Of, line3Of } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* One business's distilled spirits on this return. */
export interface DistilledSpiritsOfBusiness {
  /* The distilled spirits fact. */
  key: string;
  businessKey: string;
  business: BusinessFactValue;
}

export interface DistilledSpiritsFigures {
  /* The distilled spirits facts on this return, in the order recorded. */
  factKeys: string[];
  /* Those with their business, in the same order. */
  credits: DistilledSpiritsOfBusiness[];
  /* Lines 1 and 3; undefined with no fact, or while a gap stops them. */
  line1?: number;
  line3?: number;
  /* Why the engine cannot figure lines 1 and 3. */
  gap?: string;
  /* Distilled spirits facts whose shape is wrong: Cade records them again. */
  malformedKeys: string[];
}

const NOT_A_BUSINESS_GAP = (fact: DistilledSpiritsFact) =>
  `The distilled spirits ${fact.key} name ${fact.value.businessKey}, which is not a Schedule C business on this return: the credit belongs to the trade or business that bought or stored the spirits (irs-8906-form-2025::sec::specific-instructions::b01).`;

/*
 * The figures of the return. Spirits of a spouse's business on a separate
 * return are not on this return, like the business.
 */
export function distilledSpiritsFigures(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): DistilledSpiritsFigures {
  const { spirits: all, malformedKeys } = readDistilledSpiritsFacts(facts);
  const { businesses, spouseKeys } = statedBusinessesOnReturn(facts, joint);
  const onReturn = all.filter((fact) => !spouseKeys.includes(fact.value.businessKey));
  const base = { factKeys: onReturn.map((fact) => fact.key), malformedKeys };
  const businessOf = (fact: DistilledSpiritsFact) =>
    businesses.find((each) => each.key === fact.value.businessKey)?.value;
  const creditOf = (fact: DistilledSpiritsFact) => {
    const business = businessOf(fact);
    return business === undefined
      ? []
      : [{ key: fact.key, businessKey: fact.value.businessKey, business }];
  };
  if (onReturn.length === 0) return { ...base, credits: [] };
  const orphan = onReturn.find((fact) => businessOf(fact) === undefined);
  if (orphan !== undefined) {
    return { ...base, credits: onReturn.flatMap(creditOf), gap: NOT_A_BUSINESS_GAP(orphan) };
  }
  /*
   * IRC § 5011(a)(1)(B) and Form 8906 line 1 instructions allow the section
   * 5005 warehouse credit only to a person who is not an eligible wholesaler.
   * Check per owner (each spouse on a joint return is a separate person).
   */
  const wholesalerOwners = new Set(
    onReturn
      .filter((fact) => fact.value.claimant === "eligible_wholesaler")
      .map((fact) => ownerOf(businessOf(fact)!)),
  );
  const eligible = onReturn.filter(
    (fact) =>
      fact.value.claimant !== "section_5005" || !wholesalerOwners.has(ownerOf(businessOf(fact)!)),
  );
  const credits = eligible.flatMap(creditOf);
  const line1 = line1Of(eligible.flatMap((fact) => fact.value.lots));
  return { ...base, credits, line1, line3: line3Of(line1) };
}
