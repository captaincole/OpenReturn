import {
  foreignPartnershipScheduleGOf,
  makeForeignPartnershipScheduleGKey,
  missingScheduleGAnswers,
  readForeignPartnershipFacts,
  type ForeignPartnershipFact,
  type ForeignPartnershipFactValue,
  type ForeignPartnershipScheduleGFactValue,
} from "../../facts/index.js";
import { missingInputs, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { filesForm8865 } from "../8865/categories.js";
import { isOwnedOnReturn } from "../8865/ownership.js";
import type { Form8865ScheduleGFilingInfo, ScheduleGCopy, ScheduleGLines } from "./filingInfo.js";
import {
  TAX_YEAR,
  filingYearBoxes,
  inLineOrder,
  partIITotals,
  partVIRows,
  statementLine,
} from "./lines.js";

const DECISION_KEY = "decisions.scope.must_file_8865_schedule_g";

const NO_PARTNERSHIP =
  "Schedule G (Form 8865) files by decision, but no foreign_partnership fact names a U.S. " +
  "transferor that applies the gain deferral method this year.";

const noGainGap = (lineNumbers: number[]): string =>
  `The property on line ${lineNumbers.join(", ")} has no built-in gain (its basis is at least its ` +
  "fair market value), so it is not section 721(c) property: Schedule G cannot be filled.";

/*
 * "If the gain deferral method is applied to section 721(c) property, a U.S.
 * transferor must file Schedule G for the tax year of a gain deferral
 * contribution, as well as for each subsequent tax year to which the gain
 * deferral method is applied" (irs-8865-inst-2025::sec::schedule-g-form-8865-statement::b01);
 * "A U.S. transferor should complete and file only one Schedule G for each
 * partnership" (part-i::b02). The parent's answers say it: the filer is the
 * U.S. transferor (section721cTransferor), item H6 is "Yes", and a gain
 * deferral contribution occurred or the method applies this year; and the
 * partnership files Form 8865, to which the schedule is attached.
 */
export function needsScheduleG(partnership: ForeignPartnershipFactValue): boolean {
  const gainDeferral = partnership.gainDeferral;
  return (
    filesForm8865(partnership) &&
    partnership.interest.section721cTransferor === true &&
    partnership.section721cPartnership &&
    gainDeferral !== undefined &&
    (gainDeferral.contributionThisYear || gainDeferral.methodAppliedThisYear)
  );
}

/* The computed lines of complete answers. */
export function scheduleGLines(answers: ForeignPartnershipScheduleGFactValue): ScheduleGLines {
  const lines = inLineOrder(answers.properties);
  const statement = statementLine(lines);
  return {
    answers,
    lines,
    statement,
    totals: partIITotals(lines),
    filingYear: filingYearBoxes(answers.properties),
    partVI: partVIRows(answers, statement !== undefined),
  };
}

/* One partnership's copy: its lines, or blank lines while an answer is missing. */
function copyOf(fact: ForeignPartnershipFact, facts: ResolverInputs["facts"]): ScheduleGCopy {
  const factKey = makeForeignPartnershipScheduleGKey(fact.slug);
  const base = { slug: fact.slug, partnership: fact.value, factKey };
  const recorded = foreignPartnershipScheduleGOf(facts, fact.slug);
  if (recorded === undefined || missingScheduleGAnswers(recorded.value, TAX_YEAR).length > 0) {
    return base;
  }
  const schedule = scheduleGLines(recorded.value as ForeignPartnershipScheduleGFactValue);
  const noGain = schedule.lines
    .map((line, index) => ({ gain: line.builtInGain, number: index + 1 }))
    .filter((line) => line.gain <= 0)
    .map((line) => line.number);
  return noGain.length > 0 ? { ...base, gap: noGainGap(noGain) } : { ...base, schedule };
}

/*
 * Who files: one copy for each partnership that needs the schedule
 * (needsScheduleG); the explicit decision still wins, both ways. What it
 * reads: the partnership's Form 8865 fact (the header) and its Schedule G fact
 * (foreign_partnership.<slug>.schedule_g). A copy whose fact is absent or
 * lacks an answer leaves its lines blank and lists the fact as missing.
 *
 * What it sends: nothing. A gain the transferor recognizes (Part II columns
 * (d) and (e)) is reported where a sale is reported, from its own facts (Form
 * 4797, Form 8949); remedial income reaches Form 1040 only through the
 * partner's Schedule K-1 fact. No second source: this schedule only prints them.
 */
export function resolve8865ScheduleGInfo(inputs: ResolverInputs): Form8865ScheduleGFilingInfo {
  const { partnerships: allPartnerships } = readForeignPartnershipFacts(inputs.facts);
  const partnerships = allPartnerships.filter((fact) => isOwnedOnReturn(fact.value.owner, inputs));
  const needing = partnerships.filter((fact) => needsScheduleG(fact.value));
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: DECISION_KEY,
    fallbacks: [
      {
        rule: "fact: a U.S. transferor applies the gain deferral method to a foreign partnership",
        value: needing.length > 0,
        triggeredByFactKeys: needing.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { "form-8865-schedule-g": mustFile } };
  if (mustFile.value !== true) return filed;
  if (needing.length === 0) return { ...filed, form8865ScheduleGGap: NO_PARTNERSHIP };
  const copies = needing.map((fact) => copyOf(fact, inputs.facts));
  const waiting = copies.filter((copy) => copy.schedule === undefined && copy.gap === undefined);
  return {
    ...filed,
    form8865ScheduleGCopies: copies,
    missingInputs: {
      "form-8865-schedule-g": missingInputs(
        Object.fromEntries(waiting.map((copy) => [copy.factKey, undefined])),
      ),
    },
  };
}
