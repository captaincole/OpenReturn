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
import { isoDayOf, yearEndRate } from "../../currency/rates.js";
import {
  DATE_OF_DEATH_KEYS,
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
  /* Why the value cannot be converted: a currency the engine does not support. */
  gap?: string;
}

/* Undefined for an asset in U.S. dollars. */
export function assetConversion(
  value: ForeignFinancialAssetFactValue,
): AssetConversion | undefined {
  const code = value.foreignCurrency?.code;
  if (code === undefined) return undefined;
  const found = yearEndRate(code, TAX_YEAR);
  if (!found.ok) return { label: currencyLabel(code), gap: found.gap };
  return { label: currencyLabel(code), rate: found.rate, printed: found.printed };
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
 * Example 13, a period that ends on March 6). That is the Treasury rate in
 * effect on the date of death, and the engine's Treasury table holds December
 * 31 only: an asset of that person in a foreign currency is a gap. The
 * taxpayer's death covers every asset but the spouse's own; the spouse's
 * death covers the spouse's own and the joint assets. A survivor's own asset
 * keeps the survivor's tax year.
 */
const OWNERS_OF: Record<keyof typeof DATE_OF_DEATH_KEYS, ReadonlyArray<string>> = {
  taxpayer: ["taxpayer", "joint_with_spouse", "joint_with_other", "child"],
  spouse: ["spouse", "joint_with_spouse"],
};

export function decedentRateGap(
  inputs: ResolverInputs,
  assets: ReadonlyArray<ForeignFinancialAssetFact>,
): string | undefined {
  const deaths = (Object.keys(OWNERS_OF) as Array<keyof typeof OWNERS_OF>).flatMap((person) => {
    const day = isoDayOf(inputs.factByKey.get(DATE_OF_DEATH_KEYS[person]) as string | undefined);
    return day !== undefined && day < `${TAX_YEAR}-12-31` ? [{ person, day }] : [];
  });
  const found = deaths.find(({ person }) =>
    assets.some(
      ({ value }) => value.foreignCurrency !== undefined && OWNERS_OF[person].includes(value.owner),
    ),
  );
  if (found === undefined) return undefined;
  return `An asset in a foreign currency of a person who died on ${found.day} converts at the Treasury rate on the date of death, the last day of that person's tax year (26 CFR 1.6038D-5(c)(4), 1.443-1(a)(2)); the engine's Treasury table holds December 31 only.`;
}
