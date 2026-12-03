/*
 * Form 8582-CR Part VI, the election to increase basis: "You may elect to
 * increase the basis of the credit property immediately before the
 * disposition (by an amount no greater than the amount of the original basis
 * reduction) to the extent that the credit hadn't been allowed previously
 * because of the passive activity credit limitations"
 * (irs-8582cr-inst-2025::sec::line-38::b01; usc-26-2025::sec::s469::j-9).
 * Line 41 is the election's amount, no more than the unallowed credit, and the
 * same amount raises the basis of the property's Form 4797 sale (4797/resolveInfo.ts).
 */

import {
  getCreditCarryoverFacts,
  getElectricVehiclePassiveCreditFacts,
  NO_PROPERTY_SALE,
  type BasisIncreaseElection,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Carryover } from "../3800/credits.js";

type FactRow = { key: string; value: unknown; category: string };

const NOT_ON_FORM_4797 =
  "The credit property's disposition is not a Form 4797 sale on this return (a pass-through entity's property): the engine raises the basis of a Form 4797 sale only.";

/* Line 41: the election's amount, no more than the unallowed credit; waits while the sale is not named. */
export function line41Of(carryover: Carryover): number | Unsupported | undefined {
  const election = carryover.basisIncreaseElection;
  if (election === undefined || election.propertySaleKey === undefined) return undefined;
  if (election.propertySaleKey === NO_PROPERTY_SALE) return unsupported(NOT_ON_FORM_4797);
  const unallowed = carryover.amount;
  if (typeof unallowed !== "number") return unallowed;
  return Math.min(roundDollars(election.amount), unallowed);
}

interface ElectionFact {
  key: string;
  amount: number;
  election: BasisIncreaseElection;
}

/* Every passive carryover with an election: Form 3800's (Part IV) and Form 8834's. */
function electionFacts(facts: ReadonlyArray<FactRow>): ElectionFact[] {
  const general = getCreditCarryoverFacts(facts).flatMap(({ key, value }) =>
    value.passive && value.basisIncreaseElection
      ? [{ key, amount: value.amount, election: value.basisIncreaseElection }]
      : [],
  );
  const vehicles = getElectricVehiclePassiveCreditFacts(facts).flatMap(({ key, value }) =>
    value.basisIncreaseElection
      ? [{ key, amount: value.amount, election: value.basisIncreaseElection }]
      : [],
  );
  return [...general, ...vehicles];
}

/* The basis increase of each Form 4797 sale an election names, in whole dollars. */
export function basisIncreasesBySale(facts: ReadonlyArray<FactRow>): Map<string, number> {
  const increases = new Map<string, number>();
  for (const { amount, election } of electionFacts(facts)) {
    const sale = election.propertySaleKey;
    if (sale === undefined || sale === NO_PROPERTY_SALE) continue;
    const increase = Math.min(roundDollars(election.amount), roundDollars(amount));
    increases.set(sale, (increases.get(sale) ?? 0) + increase);
  }
  return increases;
}

/*
 * The carryover facts whose election is asked again: it names no Form 4797
 * sale, or a sale the return does not have.
 */
export function electionsToAsk(facts: ReadonlyArray<FactRow>, saleKeys: Set<string>): string[] {
  return electionFacts(facts)
    .filter(({ election }) => {
      const sale = election.propertySaleKey;
      return sale === undefined || (sale !== NO_PROPERTY_SALE && !saleKeys.has(sale));
    })
    .map(({ key }) => key);
}
