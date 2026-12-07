import {
  getForeignEarnedIncomeFacts,
  makeForeignEarnedIncomeFactKey,
  type ForeignEarnedIncomeFact,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { resolve3903Info } from "../3903/resolveInfo.js";
import type { Form2555FilingInfo } from "./filingInfo.js";
import { form2555Filer, type Form2555Filer } from "./person.js";
import { qualification } from "./qualifies.js";

/* A spouse's own Form 2555 belongs on a joint return only; on a separate return the spouse files it. */
function factsOnReturn(inputs: ResolverInputs): ForeignEarnedIncomeFact[] {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  return getForeignEarnedIncomeFacts(inputs.facts).filter(
    (fact) => fact.owner === "taxpayer" || joint,
  );
}

interface Sorted {
  filers: Form2555Filer[];
  /* The facts whose answers the form still waits for. */
  waiting: string[];
}

const JOINT_HOUSING_COMMUTING_GAP =
  "Both spouses on a joint return claim Part VI housing expenses without confirming separate foreign households outside reasonable commuting distance: under 26 CFR section 1.911-5(a)(3)(ii) and Form 2555 line 28 instructions (irs-2555-inst-2025::sec::line-28::b04), both spouses may claim housing expenses only if their tax homes and households were not within reasonable commuting distance of each other.";

/* Each fact that claims an exclusion: a filer when the person qualifies or the engine cannot tell why not. */
function sortFacts(facts: ForeignEarnedIncomeFact[], joint: boolean): Sorted {
  const sorted: Sorted = { filers: [], waiting: [] };
  for (const fact of facts) {
    const result = qualification(fact.value);
    if (typeof result === "string") {
      sorted.filers.push({ ...form2555Filer(fact), partIVGap: result });
    } else if ("waiting" in result) {
      sorted.waiting.push(fact.key);
    } else if (result.qualifies) {
      const filer = form2555Filer(fact);
      sorted.filers.push(filer);
      if (filer.waitingForRate || filer.exclusion?.selfEmployment === "waiting") {
        sorted.waiting.push(fact.key);
      }
    }
  }
  if (joint) {
    const housingFilers = sorted.filers.filter((filer) => filer.answers.housing !== undefined);
    if (
      housingFilers.length > 1 &&
      !housingFilers.every(
        (filer) => filer.answers.housing?.separateHouseholdOutsideCommutingDistance === true,
      )
    ) {
      sorted.filers = sorted.filers.map((filer) =>
        filer.answers.housing === undefined
          ? filer
          : { ...filer, exclusionGap: filer.exclusionGap ?? JOINT_HOUSING_COMMUTING_GAP },
      );
    }
  }
  return sorted;
}

export const FOREIGN_BUSINESS_QBI =
  "This owner's Form 2555 reports a business or partnership on line 20a or 20b, income earned abroad: qualified business income counts only items effectively connected with a U.S. trade or business (section 199A(c)(3)), and the engine does not split a business's income by where it was earned.";

/* The people whose Form 2555 has self-employment income (line 20a or 20b): their QBI is a gap. */
export function ownersWithForeignBusiness(inputs: ResolverInputs): Set<"taxpayer" | "spouse"> {
  const filers = resolve2555Info(inputs).form2555Filers ?? [];
  return new Set(
    filers
      .filter(
        (filer) => filer.answers.business !== undefined || filer.answers.partnership !== undefined,
      )
      .map((filer) => filer.owner),
  );
}

/*
 * Who files: a person who qualifies and claims "the foreign earned income
 * exclusion and/or the housing exclusion or deduction"
 * (irs-2555-inst-2025::sec::purpose-of-form::b01, who-qualifies::b01). A fact
 * for a person who meets neither test files no form. A fact still missing an
 * answer files the form and lists the fact again. The decision still wins.
 */
/*
 * Line 44 and Form 3903: "report the full amount of your deductible moving
 * expenses on Form 3903 and on Schedule 1 (Form 1040), line 14. Report the part
 * of your moving expenses that is not allowed as a deduction because it is
 * allocable to the excluded income on the appropriate line of Form 2555"
 * (irs-3903-inst-2025::sec::filers-of-form-2555::b01; 26 CFR 1.911-6(b)). A
 * move to the person's new place of work abroad makes the whole deduction a
 * related deduction, and line 44 takes its excluded share (line 43 ÷ line 27,
 * the regulation's fraction). Each filer answers movingExpensesRelated; line
 * 44 waits for it.
 */
function withMovingExpenses(sorted: Sorted, moving: number): Sorted {
  if (moving <= 0) return sorted;
  const waiting = [...sorted.waiting];
  const filers = sorted.filers.map((filer) => {
    const exclusion = filer.exclusion;
    if (exclusion === undefined) return filer;
    const related = filer.answers.movingExpensesRelated;
    if (related === undefined) {
      waiting.push(filer.key);
      return { ...filer, exclusion: { ...exclusion, relatedDeductionsWait: true } };
    }
    if (!related) return filer;
    const relatedDeductions = sum(exclusion.relatedDeductions, moving);
    return { ...filer, exclusion: { ...exclusion, relatedDeductions } };
  });
  return { filers, waiting };
}

export function resolve2555Info(inputs: ResolverInputs): Form2555FilingInfo {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const facts = factsOnReturn(inputs);
  const moving = resolve3903Info(inputs).movingExpenseDeduction ?? 0;
  const { filers, waiting } = withMovingExpenses(sortFacts(facts, joint), moving);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_2555",
    fallbacks: [
      {
        rule: `fallback: ${filers.length + waiting.length} person(s) claim the foreign earned income or housing exclusion`,
        value: filers.length > 0 || waiting.length > 0,
        triggeredByFactKeys: facts.map((fact) => fact.key),
      },
    ],
  });
  const files = mustFile.value === true;
  const noFact = files && facts.length === 0 ? [makeForeignEarnedIncomeFactKey("taxpayer")] : [];
  return {
    mustFile: { "form-2555": mustFile },
    missingInputs: { "form-2555": files ? [...new Set([...waiting, ...noFact])] : [] },
    form2555Filers: files ? filers : undefined,
  };
}
