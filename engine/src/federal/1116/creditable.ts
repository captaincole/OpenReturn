/*
 * Which part of each payee statement's foreign tax is creditable. The
 * election to claim the credit without Form 1116 does not change it: "You are
 * still required to take into account the general rules for determining
 * whether a tax is creditable" (irs-1116-inst-2025::sec::publications-see-pub-514-foreign-tax-credit-for::b03),
 * and its limit is on "total creditable foreign taxes" (b02).
 *
 * Three rules, the smallest set of answers:
 * - A country on the section 901(j) list (named on the 1099 or the trust's
 *   statement) makes the income its own category (sources.ts); no answer.
 * - A tax on income from a U.S. territory that the taxpayer excludes (American
 *   Samoa with Form 4563, Puerto Rico) comes off, as Form 1116 line 12 takes it
 *   off; no answer (excludedIncomeTax).
 * - Every other exception (a tax not legally owed or above the treaty rate, a
 *   holding period of 15 days or less, related payments) no statement prints:
 *   one yes-or-no answer for the return, then, only after a yes, the amount for
 *   each tax: a payee statement's, a foreign account's, a stated one, a PFIC's
 *   (creditableSources).
 */

import {
  FOREIGN_TAX_CREDIT_KEYS,
  getPuertoRicoResidence,
  makeTaxNotCreditableKey,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { AMERICAN_SAMOA, PUERTO_RICO, countryName } from "./countries.js";
import type { ForeignTaxSource } from "./sources.js";

/*
 * The reduction applies "if you have income from Puerto Rican sources that
 * isn't taxable on your U.S. tax return" (irs-1116-inst-2025::sec::line-12-2::b02).
 * The residence fact states that income; 0 is none, and a fact that has not
 * stated it yet counts as some.
 */
export function excludesPuertoRicoIncome(inputs: ResolverInputs): boolean {
  const residence = getPuertoRicoResidence(inputs.facts);
  return residence !== undefined && residence.excludedGrossIncome !== 0;
}

/*
 * Form 1116 line 12, and the election with it ("You are still required to
 * reduce the taxes available for credit by any amount you would have entered
 * on line 12", publications-see-pub-514-foreign-tax-credit-for::b03): "Taxes
 * on income from Puerto Rico exempt from U.S. tax" and "Taxes on income from
 * American Samoa excluded on Form 4563" (line-12-2::b02); no credit is allowed
 * "properly allocable or chargeable against amounts excluded from gross
 * income" (26 U.S.C. 931(b), 933(1)). A 1099 or trust K-1 holds income that is
 * on the return: excluded income is recorded on the Form 4563 or Puerto Rico
 * fact, never as a 1099 (facts/kinds/americanSamoaExclusion.ts,
 * puertoRicoResidence.ts). So the taxes that come off are those of a source
 * whose country is the territory whose income is excluded: its income is from
 * sources there.
 */
export function excludedIncomeTax(
  sources: readonly ForeignTaxSource[],
  excludes: { americanSamoa: boolean; puertoRico: boolean },
): number {
  const excludedTerritory = (source: ForeignTaxSource) => {
    const name = countryName(source.country);
    return (
      (excludes.americanSamoa && name === AMERICAN_SAMOA) ||
      (excludes.puertoRico && name === PUERTO_RICO)
    );
  };
  return sum(
    ...sources
      .filter((source) => source.onPayeeStatement && excludedTerritory(source))
      .map((source) => source.foreignTaxPaid),
  );
}

export interface CreditableSources {
  /* The sources with each tax less its stated part that is not creditable. */
  sources: ForeignTaxSource[];
  /* The answers still missing: the yes-or-no answer, or after a yes each tax's amount. */
  missing: string[];
}

const answerOf = (inputs: ResolverInputs, key: string) => inputs.factByKey.get(key);

/* The stated part of one source's tax that is not creditable; undefined while it is missing. */
function notCreditableOf(inputs: ResolverInputs, source: ForeignTaxSource): number | undefined {
  const amount = answerOf(inputs, makeTaxNotCreditableKey(source.factKey));
  return typeof amount === "number" && Number.isFinite(amount) ? amount : undefined;
}

/*
 * One source with its creditable part. The tax in the foreign currency (Part II
 * columns (m) to (p)) keeps the dollar amount's proportion, cents kept: the
 * part that is not creditable is stated in dollars.
 */
function creditablePart(source: ForeignTaxSource, notCreditable: number): ForeignTaxSource {
  const creditable = atLeast(0, source.foreignTaxPaid - notCreditable);
  const inCurrency = source.foreignTaxInForeignCurrency;
  const share = creditable / source.foreignTaxPaid;
  return {
    ...source,
    foreignTaxPaid: creditable,
    ...(inCurrency !== undefined && { foreignTaxInForeignCurrency: inCurrency * share }),
  };
}

/*
 * The default (QUESTIONS.md item 16): the yes-or-no answer is asked whenever
 * a credit is claimed (`asked`): on the election, when every condition but
 * the limit holds, and on a filed Form 1116. Not asked, and not stated, every
 * tax counts as creditable. A yes asks each taxed source's amount, whatever
 * shows the tax: a 1099, a trust K-1, a foreign account's own statement, a
 * stated tax or a PFIC's tax (Form 8621).
 */
export function creditableSources(
  sources: ForeignTaxSource[],
  inputs: ResolverInputs,
  asked: boolean,
): CreditableSources {
  const answer = answerOf(inputs, FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable);
  if (answer !== true) {
    const missing = asked && typeof answer !== "boolean";
    return { sources, missing: missing ? [FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable] : [] };
  }
  const taxed = (source: ForeignTaxSource) => source.foreignTaxPaid > 0;
  const missing = sources
    .filter((source) => taxed(source) && notCreditableOf(inputs, source) === undefined)
    .map((source) => makeTaxNotCreditableKey(source.factKey));
  const creditable = sources.map((source) =>
    taxed(source) ? creditablePart(source, notCreditableOf(inputs, source) ?? 0) : source,
  );
  return { sources: creditable, missing };
}
