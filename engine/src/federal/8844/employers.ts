/*
 * Form 8844 across the return's businesses and farms: each person's counted
 * wages under one $15,000 limit, and the cases the engine cannot figure (a
 * gap on lines 1, 2 and 4 and on Form 3800 Part III line 3). While a gap
 * stands, no business or farm lowers its wage deduction by a share of line 2
 * (facts/kinds/empowermentZone.ts), so Schedule C and Schedule F never take
 * a reduction for a credit the return does not figure.
 */

import type { EmpowermentZoneEmployeeFact } from "../../facts/kinds/empowermentZone.js";
import { countedWagesOfPerson, isQualifiedZoneEmployee } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

export const UNKNOWN_EMPLOYER_GAP =
  "An empowerment zone employee fact names no Schedule C business or Schedule F farm of the return (employerKey), and the engine lowers the wage deduction only there (irs-8844-inst-2025::sec::line-2::b01).";
export const WAGES_ABOVE_DEDUCTION_GAP =
  "The qualified zone wages of a business or farm are more than the wages it deducts (Schedule C line 26 or Schedule F line 22), so the line 2 credit cannot reduce that deduction (irs-8844-inst-2025::sec::line-2::b01).";
export const CAPITALIZED_WAGES_GAP =
  "Qualified zone wages were capitalized (into inventory, cost of goods sold or the basis of property): 'If you capitalized any costs on which you figured the credit, reduce the amount capitalized by the amount of the credit attributable to these costs' (irs-8844-inst-2025::sec::line-2::b01; 26 CFR 1.280C-1), and the engine does not reduce a capitalized amount.";
export const COMMON_CONTROL_GAP =
  "An employer is a member of a controlled group or of businesses under common control (section 52(a) and (b)): the members are one employer for the $15,000 limit and share the credit in proportion to their zone wages (irs-8844-inst-2025::sec::line-2::b01; usc-26-2025::sec::s1397::b), and the engine does not have the other members' wages.";
export const MIXED_ANSWERS_GAP =
  "One employee has facts for more than one business or farm of the return whose qualification answers differ. The taxpayer is one employer for all of them (irs-8844-inst-2025::sec::line-2::b01), so the zone, residence and 90-day tests apply to the employment as a whole: state the same answers on each fact.";

/* Lower case, one space between words. */
function comparableName(name: string): string {
  return name.toLowerCase().split(" ").filter(Boolean).join(" ");
}

/* The facts of each person: one name is one person (an empty name stands alone). */
function factsByPerson(
  employees: ReadonlyArray<EmpowermentZoneEmployeeFact>,
): EmpowermentZoneEmployeeFact[][] {
  const groups = new Map<string, EmpowermentZoneEmployeeFact[]>();
  for (const employee of employees) {
    const name = comparableName(employee.value.name ?? "");
    const person = name === "" ? employee.key : name;
    groups.set(person, [...(groups.get(person) ?? []), employee]);
  }
  return [...groups.values()];
}

/* Each fact's counted wages, by fact key, with one limit for each person. */
export function countedWagesByFact(
  employees: ReadonlyArray<EmpowermentZoneEmployeeFact>,
): Map<string, number> {
  const counted = new Map<string, number>();
  for (const person of factsByPerson(employees)) {
    const shares = countedWagesOfPerson(person.map((each) => each.value));
    person.forEach((each, index) => counted.set(each.key, shares[index]));
  }
  return counted;
}

/* A person with facts whose qualification answers do not agree. */
function hasMixedAnswers(employees: ReadonlyArray<EmpowermentZoneEmployeeFact>): boolean {
  return factsByPerson(employees).some(
    (person) => new Set(person.map((each) => isQualifiedZoneEmployee(each.value))).size > 1,
  );
}

/* The wages the activity deducts before the credits: Schedule C line 26 or Schedule F line 22. */
function deductedWagesOf(facts: ReadonlyArray<FactRow>, key: string): number {
  const row = facts.find((fact) => fact.key === key);
  const value = row?.value as { expenses?: { wages?: number; laborHired?: number } } | undefined;
  const wages = key.startsWith("farm.") ? value?.expenses?.laborHired : value?.expenses?.wages;
  return typeof wages === "number" ? wages : 0;
}

/* An employer whose counted zone wages are more than the wages it deducts. */
function wagesAboveDeduction(
  facts: ReadonlyArray<FactRow>,
  employees: ReadonlyArray<EmpowermentZoneEmployeeFact>,
  counted: ReadonlyMap<string, number>,
): boolean {
  const byEmployer = new Map<string, number>();
  for (const { key, value } of employees) {
    byEmployer.set(
      value.employerKey,
      (byEmployer.get(value.employerKey) ?? 0) + (counted.get(key) ?? 0),
    );
  }
  return [...byEmployer].some(([key, wages]) => wages > deductedWagesOf(facts, key));
}

/* The reason the engine cannot figure lines 1 and 2 for this return; undefined when it can. */
export function zoneGapOf(
  facts: ReadonlyArray<FactRow>,
  employees: ReadonlyArray<EmpowermentZoneEmployeeFact>,
  counted: ReadonlyMap<string, number>,
  unknownEmployerKeys: ReadonlyArray<string>,
): string | undefined {
  const countsAny = (employee: EmpowermentZoneEmployeeFact) => (counted.get(employee.key) ?? 0) > 0;
  if (unknownEmployerKeys.length > 0) return UNKNOWN_EMPLOYER_GAP;
  if (employees.some((each) => each.value.controlledGroup === true && countsAny(each))) {
    return COMMON_CONTROL_GAP;
  }
  if (hasMixedAnswers(employees)) return MIXED_ANSWERS_GAP;
  if (employees.some((each) => each.value.wagesCapitalized === true && countsAny(each))) {
    return CAPITALIZED_WAGES_GAP;
  }
  if (wagesAboveDeduction(facts, employees, counted)) return WAGES_ABOVE_DEDUCTION_GAP;
  return undefined;
}
