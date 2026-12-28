import type { TaxFactRow } from "../../../engine/src/facts/rows";

/** The first name that the facts of a return state. */
export function firstNameOn(facts: TaxFactRow[]): string | null {
  const fact = facts.find((one) => one.key === "identity.name.first" || one.key === "name.first");
  return typeof fact?.value === "string" ? fact.value : null;
}
