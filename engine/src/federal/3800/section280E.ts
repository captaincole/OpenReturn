/*
 * IRC 280E: "No deduction or credit shall be allowed for any amount paid or
 * incurred during the taxable year in carrying on any trade or business if
 * such trade or business ... consists of trafficking in controlled
 * substances" (usc-26-2025::sec::s280e::text). A credit fact that names a
 * Schedule C business subject to the rule is a credit of that business. Its
 * credit form figures the credit, and other facts lower the business's
 * deductions by it, so the engine does not take it off: the credit is a gap
 * on Form 3800 (schedule-c/QUESTIONS.md item 9).
 */

import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";
import { deniedBy280E } from "../schedule-c/subjectTo280E.js";
import { gap } from "./cells.js";
import type { CreditSource } from "./filingInfo.js";

/*
 * The fact keys of the general business credits whose facts name a Schedule C
 * business (businessKey, activityKey, or an employee's activityKey). A new
 * credit fact kind tied to a business adds its prefix here.
 */
const CREDIT_FACT_PREFIXES: ReadonlyArray<string> = [
  "general_business_credit.current.",
  "work_opportunity_employee.",
  "differential_wage_employee.",
  "paid_leave_employee.",
  "small_employer_health_credit",
  "small_employer_plan.",
  "childcare_expenditure.",
  "disabled_access.",
  "tip_credit.",
  "research_credit",
  "orphan_drug_credit",
  "railroad_track_maintenance",
  "agri_biodiesel.",
  "low_sulfur_diesel.",
  "distilled_spirits.",
  "energy_efficient_home.",
];

/* The line of Form 3800 Part III for a credit the engine cannot place ("Other"). */
const OTHER_LINE = "1zz";
/* How deep a credit fact holds the business key: an employee row inside the fact. */
const SEARCH_DEPTH = 3;

const gapReason = (factKey: string, businessKey: string) =>
  `The credit fact ${factKey} names ${businessKey}, a business subject to IRC 280E, which allows no credit for an amount paid or incurred in carrying on that business (usc-26-2025::sec::s280e::text); the engine does not take the credit off its form or give back the deduction it lowered.`;

/* Whether a fact's value holds the text `key` as a field, a list entry or a nested field. */
function holdsText(value: unknown, key: string, depth: number): boolean {
  if (value === key) return true;
  if (depth <= 0 || typeof value !== "object" || value === null) return false;
  const children = Array.isArray(value) ? value : Object.values(value);
  return children.some((child) => holdsText(child, key, depth - 1));
}

/* The keys of the return's Schedule C businesses subject to IRC 280E. */
function deniedBusinessKeys(inputs: ResolverInputs): string[] {
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  return statedBusinessesOnReturn(inputs.facts, joint)
    .businesses.filter((business) => deniedBy280E(business.value))
    .map((business) => business.key);
}

/* Each credit fact that names a business subject to IRC 280E, with that business. */
function creditsOfDeniedBusinesses(inputs: ResolverInputs) {
  const denied = deniedBusinessKeys(inputs);
  if (denied.length === 0) return [];
  const credits = inputs.facts.filter((row) =>
    CREDIT_FACT_PREFIXES.some((prefix) => row.key.startsWith(prefix)),
  );
  return credits.flatMap((row) => {
    const named = denied.find((key) => holdsText(row.value, key, SEARCH_DEPTH));
    return named === undefined ? [] : [{ factKey: row.key, businessKey: named }];
  });
}

/*
 * The sources, with a gap for each credit of a business subject to IRC 280E:
 * the source the fact gave, or a line 1zz source when the form summed it
 * under another key.
 */
export function withSection280ECreditGaps(
  inputs: ResolverInputs,
  sources: CreditSource[],
): CreditSource[] {
  const denied = creditsOfDeniedBusinesses(inputs);
  if (denied.length === 0) return sources;
  const replaced = sources.map((source) => {
    const match = denied.find((credit) => credit.factKey === source.credit.key);
    if (match === undefined) return source;
    const amount = gap(gapReason(match.factKey, match.businessKey));
    return { ...source, credit: { ...source.credit, amount } };
  });
  const unmatched = denied.filter(
    (credit) => !sources.some((source) => source.credit.key === credit.factKey),
  );
  const added = unmatched.map((credit): CreditSource => ({
    credit: {
      line: OTHER_LINE,
      key: credit.factKey,
      amount: gap(gapReason(credit.factKey, credit.businessKey)),
      passive: false,
    },
  }));
  return [...replaced, ...added];
}
