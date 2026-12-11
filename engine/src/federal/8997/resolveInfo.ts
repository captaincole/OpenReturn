import {
  getQofInvestmentFacts,
  getQofPeriodStarts,
  getQofYearEndGains,
  qofPeriodStartKeyOf,
  qofYearEndGainKeyOf,
} from "../../facts/index.js";
import { formatDollars } from "../../money.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8997FilingInfo } from "./filingInfo.js";
import {
  deferralYearOf,
  form8997Lines,
  qofInvestmentGap,
  TAX_YEAR,
  waitsForYearEnd,
  type Form8949Amounts,
  type Form8997Lines,
  type GainColumns,
  type QofInvestment,
} from "./lines.js";
import { lacksPeriodStart } from "./period.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8997";

const NO_FACTS =
  "Form 8997 files by decision, but no qualified opportunity fund investment fact gives its rows.";

type Term = keyof GainColumns;

const TERMS = {
  shortTerm: { words: "short-term", boxes: "Part I, box C or I", line: "3" },
  longTerm: { words: "long-term", boxes: "Part II, box F or L", line: "10" },
} as const;

/*
 * Schedule D lines 3 and 10, column (g): code Z removes a deferred gain and
 * code Y adds an included one, each on its own Form 8949 row with box C or I
 * (Part I) or box F or L (Part II) checked
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01, b02;
 * how-to-report-gain-previously-deferred-in-a::b01). Present only with such a row.
 */
function columnG({ deferred, included }: Form8949Amounts) {
  const net = (term: Term) =>
    deferred[term] || included[term] ? (included[term] ?? 0) - (deferred[term] ?? 0) : undefined;
  const out = { shortTerm: net("shortTerm"), longTerm: net("longTerm") };
  return out.shortTerm === undefined && out.longTerm === undefined ? undefined : out;
}

/*
 * Line 1 of the 28% Rate Gain Worksheet: the code D rows in Form 8949 Part II,
 * the inclusion less the deferral, long-term only (a collectibles gain "is any
 * long-term gain", irs-1040sd-inst-2025::sec::line-18::b01). Absent with no such row.
 */
function collectiblesGain({ collectibles }: Form8997Lines): number | undefined {
  return columnG(collectibles)?.longTerm;
}

/* The rows Form 8949 does not print yet: the reason on its column (g) total. */
function form8949Gap(lines: Form8997Lines, term: Term): string | undefined {
  const { deferred, included } = lines.form8949;
  const section1231 = term === "longTerm" ? section1231Total(lines) : 0;
  const parts = [
    deferred[term] ? `$${formatDollars(deferred[term])} of gain deferred into a QOF (code Z)` : "",
    included[term]
      ? `$${formatDollars(included[term])} of deferred gain now included (code Y)`
      : "",
    section1231 ? `$${formatDollars(section1231)} of section 1231 gain (code O with Z or Y)` : "",
  ].filter((part) => part !== "");
  if (parts.length === 0) return undefined;
  const { words, boxes, line } = TERMS[term];
  return (
    `Form 8997 reports ${words} ${parts.join(", ")}. Each is its own Form 8949 row in ${boxes}, ` +
    `which the engine does not print yet; Schedule D line ${line}, column (g), carries the amounts.`
  );
}

const section1231Total = ({ section1231: { deferred, included } }: Form8997Lines) =>
  [deferred, included].reduce(
    (total, each) => total + (each.shortTerm ?? 0) + (each.longTerm ?? 0),
    0,
  );

/*
 * A section 1231 gain (code B) is deferred by a negative row, and included by a
 * positive row, on Form 4797 line 2
 * (irs-4797-inst-2025::sec::deferral-of-gain-invested-in-a-qualified::b02, b03).
 * The engine does not print these rows, so Form 4797 line 7 and on and Schedule
 * D line 11 are a gap.
 */
function section1231Gap(lines: Form8997Lines): string | undefined {
  const { deferred, included } = lines.section1231;
  const sumOf = (columns: GainColumns) => (columns.shortTerm ?? 0) + (columns.longTerm ?? 0);
  const parts = [
    sumOf(deferred) ? `$${formatDollars(sumOf(deferred))} deferred into a QOF` : "",
    sumOf(included) ? `$${formatDollars(sumOf(included))} of deferred gain now included` : "",
  ].filter((part) => part !== "");
  if (parts.length === 0) return undefined;
  return (
    `Form 8997 reports section 1231 gain (code B): ${parts.join(" and ")}. Each is its own row ` +
    "on Form 4797 line 2, which the engine does not print, so Form 4797 line 7 and Schedule D line 11 are not figured."
  );
}

const hasSection1231 = (investments: readonly QofInvestment[]) =>
  investments.some((each) => each.value.specialGainCode === "B");

/*
 * Form 6781 lines 8 and 9: "If you are not deferring any of this amount due to
 * an investment in a QOF, include this amount on Schedule D (Form 1040), line
 * 4 [line 11]. If you are deferring any of this amount due to an investment in
 * a QOF, follow the instructions in the next paragraph": a "Form 6781, Part I"
 * row in Form 8949 Part I, box B or C, and Part II, box E or F
 * (irs-6781-form-2025::sec::line-8::b01, ::line-9::b01). A deferral of this
 * year's section 1256 gain is code A (irs-8997-inst-2025, part-ii). Schedule D
 * lines 2 or 3 and 9 or 10 then carry the amounts (schedule-d/form6781Rows.ts);
 * Form 8949 does not print the row, so its totals name it, as the QOF rows.
 */
const SECTION_1256_ROW =
  'Form 6781 line 8 (Part I) or line 9 (Part II) is a "Form 6781, Part I" row with box B or C (E or F), because section 1256 gain is deferred into a QOF this year (irs-6781-form-2025::sec::line-8::b01, ::line-9::b01); the engine does not print that row, and Schedule D carries its amount.';

const section1256Deferred = (investments: readonly QofInvestment[]): boolean =>
  investments.some(
    (each) => each.value.specialGainCode === "A" && deferralYearOf(each.value) === TAX_YEAR,
  );

/* Form 8949's unprinted rows of each term, with the Form 6781 row when section 1256 gain is deferred. */
function withSection1256Row(
  gaps: { shortTerm?: string; longTerm?: string } | undefined,
  deferred: boolean,
) {
  if (!deferred) return gaps;
  const add = (gap: string | undefined) =>
    gap === undefined ? SECTION_1256_ROW : `${gap} ${SECTION_1256_ROW}`;
  return { shortTerm: add(gaps?.shortTerm), longTerm: add(gaps?.longTerm) };
}

/* The Schedule D slots with the section 1256 deferral: Schedule D moves Form 6781's Part I, Form 8949 names the row. */
function withDeferredSection1256(info: ReturnType<typeof scheduleDInfo>, deferred: boolean) {
  const qofForm8949Gaps = withSection1256Row(info.qofForm8949Gaps, deferred);
  return { ...info, qofForm8949Gaps, qofSection1256Deferred: deferred || undefined };
}

/* A fact the form cannot read holds lines 3 and 10, and line 11 too when a fact is code B. */
function scheduleDInfo(
  investments: readonly QofInvestment[],
  lines: Form8997Lines | undefined,
  gap: string | undefined,
) {
  if (gap !== undefined) {
    return {
      qofScheduleDGaps: { shortTerm: gap, longTerm: gap },
      qofForm8949Gaps: { shortTerm: gap, longTerm: gap },
      qofSection1231Gap: hasSection1231(investments) ? gap : undefined,
    };
  }
  if (lines === undefined) return {};
  const gaps = {
    shortTerm: form8949Gap(lines, "shortTerm"),
    longTerm: form8949Gap(lines, "longTerm"),
  };
  return {
    qofColumnG: columnG(lines.form8949),
    qofCollectiblesGain: collectiblesGain(lines),
    qofForm8949Gaps: gaps.shortTerm || gaps.longTerm ? gaps : undefined,
    qofSection1231Gap: section1231Gap(lines),
  };
}

function investmentsOf(inputs: ResolverInputs): QofInvestment[] {
  const yearEnd = getQofYearEndGains(inputs.facts);
  const periodStart = getQofPeriodStarts(inputs.facts);
  return getQofInvestmentFacts(inputs.facts).map((fact) => ({
    ...fact,
    yearEnd: yearEnd.get(fact.key),
    periodStart: periodStart.get(fact.key),
  }));
}

/*
 * A deferral of the tax year (Part II) asks for the start of its 180-day
 * period (period.ts); an investment received from another taxpayer (code F)
 * defers no gain of the taxpayer's.
 */
function waitsForPeriodStart(investment: QofInvestment): boolean {
  const { value } = investment;
  return (
    value.specialGainCode !== "F" &&
    deferralYearOf(value) === TAX_YEAR &&
    lacksPeriodStart(value, investment.periodStart)
  );
}

/* Form 4797's summary gap (4797/resolveInfo.ts): a section 1231 deferral or inclusion of the year. */
export function qofSection1231GapOf(inputs: ResolverInputs): string | undefined {
  const investments = investmentsOf(inputs);
  if (!hasSection1231(investments)) return undefined;
  const gap = investments.map(qofInvestmentGap).find((each) => each !== undefined);
  return gap ?? section1231Gap(form8997Lines(investments));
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
  const investments = investmentsOf(inputs);
  const count = investments.length;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${count} qualified opportunity fund investment fact(s)`,
        value: count > 0,
        triggeredByFactKeys: investments.map((each) => each.key),
      },
    ],
  });
  const gap =
    investments.map(qofInvestmentGap).find((each) => each !== undefined) ??
    (mustFile.value === true && count === 0 ? NO_FACTS : undefined);
  const lines = gap === undefined && count > 0 ? form8997Lines(investments) : undefined;
  const files = mustFile.value === true;
  return {
    mustFile: { "form-8997": mustFile },
    form8997: files ? lines : undefined,
    form8997Gap: files ? gap : undefined,
    qofDisposal: qofDisposal(inputs, gap === undefined ? lines : undefined, count),
    ...withDeferredSection1256(
      scheduleDInfo(investments, lines, count > 0 ? gap : undefined),
      section1256Deferred(investments),
    ),
    missingInputs: {
      "form-8997": files
        ? [
            ...investments.filter(waitsForYearEnd).map((each) => qofYearEndGainKeyOf(each.key)),
            ...investments.filter(waitsForPeriodStart).map((each) => qofPeriodStartKeyOf(each.key)),
          ]
        : [],
    },
  };
}
