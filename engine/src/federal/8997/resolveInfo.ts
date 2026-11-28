import {
  getQofInvestmentFacts,
  getQofYearEndGains,
  qofYearEndGainKeyOf,
} from "../../facts/index.js";
import { formatDollars } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8997FilingInfo } from "./filingInfo.js";
import {
  form8997Lines,
  qofInvestmentGap,
  waitsForYearEnd,
  type Form8997Lines,
  type QofInvestment,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8997";

const NO_FACTS =
  "Form 8997 files by decision, but no qualified opportunity fund investment fact gives its rows.";

/*
 * The Form 8949 rows the engine does not print. Code Z removes a deferred gain
 * and code Y adds an included one, each on its own row with box C or I (Part I)
 * or box F or L (Part II) checked
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01, b02;
 * how-to-report-gain-previously-deferred-in-a::b01). Form 8949 has no column (g)
 * in the engine yet, so Schedule D line 3 or 10 is a gap. A section 1231 gain
 * (code B) also needs its Form 4797 line 2 row
 * (irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02).
 */
function scheduleDGap(term: "short-term" | "long-term", deferred?: number, included?: number) {
  if (!deferred && !included) return undefined;
  const parts = [
    deferred ? `$${formatDollars(deferred)} of ${term} gain deferred into a QOF (code Z)` : "",
    included ? `$${formatDollars(included)} of ${term} deferred gain now included (code Y)` : "",
  ].filter((part) => part !== "");
  const boxes = term === "short-term" ? "Part I, box C or I" : "Part II, box F or L";
  return (
    `Form 8997 reports ${parts.join(" and ")}. Each needs its own Form 8949 row in ${boxes}, ` +
    "with the amount in column (g); the engine does not print these rows or model column (g) yet."
  );
}

function scheduleDGaps(lines: Form8997Lines | undefined, gap: string | undefined) {
  if (gap !== undefined) return { shortTerm: gap, longTerm: gap };
  if (lines === undefined) return undefined;
  const { deferred, included } = lines.form8949;
  const gaps = {
    shortTerm: scheduleDGap("short-term", deferred.shortTerm, included.shortTerm),
    longTerm: scheduleDGap("long-term", deferred.longTerm, included.longTerm),
  };
  return gaps.shortTerm || gaps.longTerm ? gaps : undefined;
}

/*
 * Schedule D's question (irs-1040sd-inst-2025::sec::disposal-of-qof::b01): Yes
 * when an event of the year disposed of an investment. With no investment fact,
 * the explicit decision that the form does not file means no investment was
 * held, so No; otherwise nothing answers it.
 */
function qofDisposal(inputs: ResolverInputs, lines: Form8997Lines | undefined, factCount: number) {
  if (factCount > 0) return lines?.disposed;
  return inputs.decisionByKey.get(MUST_FILE_KEY) === false ? false : undefined;
}

/*
 * Who files: "An eligible taxpayer holding a QOF investment at any point during
 * the tax year must file Form 8997" (irs-8997-form-2025::sec::c-straddle-s::b01).
 * Each investment fact is one held during the year, so a fact files the form;
 * the explicit decision still wins.
 */
export function resolve8997Info(inputs: ResolverInputs): Form8997FilingInfo {
  const facts = getQofInvestmentFacts(inputs.facts);
  const yearEnd = getQofYearEndGains(inputs.facts);
  const investments: QofInvestment[] = facts.map((fact) => ({
    ...fact,
    yearEnd: yearEnd.get(fact.key),
  }));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${facts.length} qualified opportunity fund investment fact(s)`,
        value: facts.length > 0,
        triggeredByFactKeys: facts.map((fact) => fact.key),
      },
    ],
  });
  const gap =
    investments.map(qofInvestmentGap).find((each) => each !== undefined) ??
    (mustFile.value === true && facts.length === 0 ? NO_FACTS : undefined);
  const lines = gap === undefined && facts.length > 0 ? form8997Lines(investments) : undefined;
  const files = mustFile.value === true;
  return {
    mustFile: { "form-8997": mustFile },
    form8997: files ? lines : undefined,
    form8997Gap: files ? gap : undefined,
    qofDisposal: qofDisposal(inputs, gap === undefined ? lines : undefined, facts.length),
    qofScheduleDGaps: scheduleDGaps(lines, facts.length > 0 ? gap : undefined),
    missingInputs: {
      "form-8997": files
        ? investments.filter(waitsForYearEnd).map((each) => qofYearEndGainKeyOf(each.key))
        : [],
    },
  };
}
