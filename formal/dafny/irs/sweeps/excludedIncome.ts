/*
 * The income that §§ 931 and 933 exclude, from the scenario's facts, for the sweeps that add it back
 * (sweep024.ts and sweep025a.ts). `excluded` is the amount before the deductions that belong to it, and
 * `denied` is those deductions, which the same sections deny. Each kind of income is in whole dollars.
 */

import type { Scenario } from "../../../../engine/tests/types.js";

interface Part {
  amount?: number;
  grossIncome?: number;
}
interface SamoaFact {
  bonaFideResidentAllYear?: boolean;
  wages?: Part;
  interest?: number;
  dividends?: number;
  business?: Part;
  capitalGain?: Part;
  rentalAndRoyalties?: Part;
  farm?: Part;
  otherIncome?: Part[];
}
interface PuertoRicoFact {
  excludedIncome: number;
  excludedGrossIncome: number;
}

export interface Excluded {
  excluded: number;
  denied: number;
}

export const rounded = (dollars: number) => Math.floor(dollars + 0.5 + 1e-9);

const total = (amounts: number[]) => amounts.reduce((sum, amount) => sum + amount, 0);

function samoaParts(fact: SamoaFact): Part[] {
  return [
    fact.wages ?? {},
    { amount: fact.interest },
    { amount: fact.dividends },
    fact.business ?? {},
    fact.capitalGain ?? {},
    fact.rentalAndRoyalties ?? {},
    fact.farm ?? {},
    ...(fact.otherIncome ?? []),
  ];
}

/* § 931, American Samoa; undefined with no bona fide resident on the return. */
export function samoaIncome(rows: Scenario["facts"]): Excluded | undefined {
  const facts = rows
    .filter((row) => row.key.startsWith("american_samoa_exclusion."))
    .map((row) => row.value as SamoaFact)
    .filter((fact) => fact.bonaFideResidentAllYear === true);
  if (facts.length === 0) return undefined;
  const parts = facts.flatMap(samoaParts);
  const excluded = total(parts.map((part) => rounded(part.grossIncome ?? part.amount ?? 0)));
  return { excluded, denied: excluded - total(parts.map((part) => rounded(part.amount ?? 0))) };
}

/* § 933, Puerto Rico; undefined with no bona fide resident on the return. */
export function puertoRicoIncome(rows: Scenario["facts"]): Excluded | undefined {
  const fact = rows.find((row) => row.key === "puerto_rico.residence")?.value as
    PuertoRicoFact | undefined;
  if (fact === undefined) return undefined;
  const excluded = rounded(fact.excludedGrossIncome);
  return { excluded, denied: excluded - rounded(fact.excludedIncome) };
}
