/*
 * The value of an asset kept in a foreign currency, in U.S. dollars: "In most
 * cases, you must use the U.S. Treasury Bureau of the Fiscal Service foreign
 * currency exchange rate for purchasing U.S. dollars"
 * (irs-8938-inst-2025::sec::foreign-currency-conversion::b01), "on the last day
 * of the tax year ... even if you sold or otherwise disposed of the specified
 * foreign financial asset before the last day of the tax year"
 * (currency-determination-date::b01). The rate comes from the engine's
 * Treasury table (currency/rates.ts yearEndRate), never from the fact.
 */

import { currencyLabel } from "../../currency/currencies.js";
import { isoDayOf, statedUnitsPerDollar, yearEndRate } from "../../currency/rates.js";
import {
  DATE_OF_DEATH_KEYS,
  type AssetInForeignCurrency,
  type ForeignFinancialAssetFact,
  type ForeignFinancialAssetFactValue,
} from "../../facts/index.js";
import type { UnitsPerDollar } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";

/* The calendar year of the return (bindings.ts prints "25"). */
const TAX_YEAR = 2025;

/* Lines 24–25 or 33–34 of one asset. */
export interface AssetConversion {
  /* Column (a): "Euro (EUR)". */
  label: string;
  rate?: UnitsPerDollar;
  /* Column (b), as the Treasury prints it: "0.851". */
  printed?: string;
  /* Column (c): the source of a rate that is not the Treasury's. */
  source?: string;
  /* Why the value cannot be converted: a currency the engine does not support, or a date-of-death rate not stated. */
  gap?: string;
  /* The gap is a stated answer still missing: the asset's fact is asked again. */
  asks?: boolean;
}

/* Undefined for an asset in U.S. dollars. */
export function assetConversion(
  value: ForeignFinancialAssetFactValue,
): AssetConversion | undefined {
  const currency = value.foreignCurrency;
  if (currency === undefined) return undefined;
  const label = currencyLabel(currency.code);
  if (currency.diedOn !== undefined) return dateOfDeathConversion(label, currency);
  const found = yearEndRate(currency.code, TAX_YEAR);
  if (!found.ok) return { label, gap: found.gap };
  return { label, rate: found.rate, printed: found.printed };
}

/*
 * DECISION (2026-12-11, by the author, 8938-1): the rate on a date of death is
 * a stated answer with its source (dateOfDeathRate), not a table lookup.
 * - "In most cases, you must use the U.S. Treasury Bureau of the Fiscal
 *   Service foreign currency exchange rate ... If no U.S. Treasury Bureau of
 *   the Fiscal Service exchange rate is available, you must use another
 *   publicly available foreign currency exchange rate for purchasing U.S.
 *   dollars and disclose the rate on Form 8938"
 *   (irs-8938-inst-2025::sec::foreign-currency-conversion::b01).
 * - The rate is the one "on the last day of the taxable year of the specified
 *   person" (cfr-26-2025::sec::s1.6038d-5::c-4), for a decedent the date of
 *   death (cfr-26-2025::sec::s1.443-1::a-2-p2).
 * The engine's Treasury table holds December 31 only. The project's decided
 * source for a daily rate is the Federal Reserve H.10 release; the answer
 * takes the Treasury rate when the taxpayer has one for that date, else the
 * H.10 rate for the day, and column (c) prints the source of a rate that is
 * not the Treasury's. Until the answer is stated, the asset's value is a gap
 * and its fact is asked again.
 */
function dateOfDeathConversion(label: string, currency: AssetInForeignCurrency): AssetConversion {
  const stated = currency.dateOfDeathRate;
  if (stated === undefined || stated.unitsPerDollar <= 0) {
    return {
      label,
      asks: true,
      gap: `An asset in a foreign currency of a person who died on ${currency.diedOn} converts at the rate on the date of death, the last day of that person's tax year (26 CFR 1.6038D-5(c)(4), 1.443-1(a)(2)), and the asset does not state that rate yet.`,
    };
  }
  return {
    label,
    rate: statedUnitsPerDollar(stated.unitsPerDollar),
    printed: String(stated.unitsPerDollar),
    source: stated.treasury ? undefined : stated.source,
  };
}

/* The rate of an asset's value: undefined in U.S. dollars, or while its currency is a gap. */
export function assetRate(value: ForeignFinancialAssetFactValue): UnitsPerDollar | undefined {
  return assetConversion(value)?.rate;
}

/*
 * A person who died before December 31: "the return of a decedent is a return
 * for the short period ... ending with the date of his death" (26 CFR
 * 1.443-1(a)(2)), and the rate is "the rate on the last day of the taxable
 * year of the specified person" (26 CFR 1.6038D-5(c)(4); irs-8938-inst-2025::sec::exception-for-partial-tax-years::b01,
 * Example 13, a period that ends on March 6). The taxpayer's death covers
 * every asset but the spouse's own; the spouse's death covers the spouse's own
 * and the joint assets. A survivor's own asset keeps the survivor's tax year.
 * Each such asset in a foreign currency carries the date (diedOn), and
 * assetConversion takes its stated date-of-death rate.
 */
const OWNERS_OF: Record<keyof typeof DATE_OF_DEATH_KEYS, ReadonlyArray<string>> = {
  taxpayer: ["taxpayer", "joint_with_spouse", "joint_with_other", "child"],
  spouse: ["spouse", "joint_with_spouse"],
};

export function withDatesOfDeath(
  inputs: ResolverInputs,
  assets: ForeignFinancialAssetFact[],
): ForeignFinancialAssetFact[] {
  const deaths = (Object.keys(OWNERS_OF) as Array<keyof typeof OWNERS_OF>).flatMap((person) => {
    const day = isoDayOf(inputs.factByKey.get(DATE_OF_DEATH_KEYS[person]) as string | undefined);
    return day !== undefined && day < `${TAX_YEAR}-12-31` ? [{ person, day }] : [];
  });
  if (deaths.length === 0) return assets;
  return assets.map((asset) => {
    const currency = asset.value.foreignCurrency;
    const death = deaths.find(({ person }) => OWNERS_OF[person].includes(asset.value.owner));
    if (currency === undefined || death === undefined) return asset;
    const marked = { ...currency, diedOn: death.day };
    return { ...asset, value: { ...asset.value, foreignCurrency: marked } };
  });
}
