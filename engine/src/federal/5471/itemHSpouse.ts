/*
 * The other spouse on a joint return, named in item H of a Form 5471 that
 * this return files. "One person may file Form 5471 and the applicable
 * schedules for other persons who have the same filing requirements"
 * (irs-5471-inst-2025::sec::item-h-person-s-on-whose-behalf-this::b01), and
 * when that person "is married to a person identified in item H and they are
 * filing Form 1040 jointly, the statement described above does not have to be
 * attached" (::b02). The spouse's own amounts are still on this return: the
 * spouse "must also complete a separate Schedule P"
 * (::additional-filing-exceptions::b02), and the spouse's section 951(a)
 * inclusion and section 986(c) gain are the spouse's income.
 *
 * The spouse states the interest as a foreign corporation fact of their own:
 * owner "spouse" (or "taxpayer" when the spouse files the form), no category
 * (the joint form covers it), the same corporation (EIN or reference ID), and
 * the spouse's own Schedule I amounts and Schedule P. The spouse is in the
 * categories of the form that names them, which has "the same filing
 * requirements" (::b01).
 */

import {
  foreignCorporationSlugOf,
  SPOUSE_KEYS,
  type ForeignCorporationFactValue,
} from "../../facts/index.js";
import { filingStatusOf, text, type ResolverInputs } from "../../resolverInputs.js";
import { digitsOf } from "./copy.js";
import type { Form5471Copy, Form5471Totals } from "./corporations.js";

/* The filing status and the two SSNs, from the filing info or the facts. */
interface Spouses {
  filingStatus?: string;
  taxpayerSSN?: string;
  spouseSSN?: string;
}

/* The other spouse's interest in a corporation a copy of this return names them for. */
export interface ItemHSpouseInterest {
  /* The Form 5471 copy that names the spouse in item H. */
  namedOn: Form5471Copy;
  /* The spouse's own fact, as a copy in the categories of the form that names them. */
  interest: Form5471Copy;
}

export interface ItemHSpouses {
  covered: ItemHSpouseInterest[];
  /* Copies that name the other spouse with no fact of the spouse's own for the corporation. */
  uncovered: Form5471Copy[];
}

const otherOwner = (copy: Form5471Copy) => (copy.fact.owner === "spouse" ? "taxpayer" : "spouse");

/* The copy names the other spouse in item H as a shareholder. */
function namesOtherSpouse(copy: Form5471Copy, spouses: Spouses): boolean {
  const other = otherOwner(copy) === "spouse" ? spouses.spouseSSN : spouses.taxpayerSSN;
  const otherDigits = other === undefined ? "" : digitsOf(other);
  if (otherDigits === "") return false;
  return (copy.fact.otherFilers ?? []).some(
    (person) => person.shareholder === true && digitsOf(person.identifyingNumber) === otherDigits,
  );
}

const sameId = (left: string | undefined, right: string | undefined) =>
  left !== undefined && left.trim() !== "" && left.trim() === right?.trim();

function sameCorporation(left: ForeignCorporationFactValue, right: ForeignCorporationFactValue) {
  const sameEin =
    left.ein !== undefined && right.ein !== undefined && digitsOf(left.ein) === digitsOf(right.ein);
  return sameEin || sameId(left.referenceId, right.referenceId);
}

/* The spouse's fact, given the categories and schedules of the copy that names them. */
function asCopy(
  namedOn: Form5471Copy,
  key: string,
  fact: ForeignCorporationFactValue,
): Form5471Copy {
  return {
    key,
    slug: foreignCorporationSlugOf(key) ?? key,
    fact: { ...fact, categories: namedOn.fact.categories },
    usesDastm: namedOn.usesDastm,
    required: namedOn.required,
    // The spouse's separate Schedule I answers, like the filer's (corporations.ts needsOf).
    needs: namedOn.required.scheduleI && fact.shareholderIncome === undefined ? ["schedule_i"] : [],
  };
}

export function itemHSpouses(totals: Form5471Totals | undefined, spouses: Spouses): ItemHSpouses {
  const covered: ItemHSpouseInterest[] = [];
  const uncovered: Form5471Copy[] = [];
  if (spouses.filingStatus !== "married_filing_jointly") return { covered, uncovered };
  for (const namedOn of (totals?.copies ?? []).filter((copy) => namesOtherSpouse(copy, spouses))) {
    const own = (totals?.withoutCopy ?? []).find(
      (each) =>
        (each.fact.owner ?? "taxpayer") === otherOwner(namedOn) &&
        sameCorporation(each.fact, namedOn.fact),
    );
    if (own === undefined) uncovered.push(namedOn);
    else covered.push({ namedOn, interest: asCopy(namedOn, own.key, own.fact) });
  }
  return { covered, uncovered };
}

/* The keys of the withoutCopy facts that are an item H spouse's interest: not "another person files" facts. */
export const coveredSpouseKeys = (spouses: ItemHSpouses): Set<string> =>
  new Set(spouses.covered.map((each) => each.interest.key));

/* The spouses of a return still being resolved, from its facts. */
export const spousesOfInputs = (inputs: ResolverInputs): Spouses => ({
  filingStatus: filingStatusOf(inputs),
  taxpayerSSN: text(inputs, "identity.ssn"),
  spouseSSN: text(inputs, SPOUSE_KEYS.ssn),
});
