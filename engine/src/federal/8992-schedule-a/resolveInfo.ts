import { nineDigitsOf } from "../../facts/index.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { EIN } from "../../values.js";
import type {
  Form8992ScheduleACfcRow,
  Form8992ScheduleAFigures,
  Form8992ScheduleAFilingInfo,
} from "./filingInfo.js";
import { continuationSheetCount } from "./lines.js";
import { isCfcRowComplete, type ScheduleARowValue } from "./rows.js";
import { computeScheduleA } from "./schedule.js";
import { scheduleARowSources } from "./sources.js";

const FORM_ID = "form-8992-schedule-a";
const MUST_FILE_KEY = "decisions.scope.must_file_8992_schedule_a";
const FORM_8992_MUST_FILE_KEY = "decisions.scope.must_file_8992";

const TWO_SHAREHOLDERS =
  "Both spouses own stock of a CFC: each spouse is a U.S. shareholder with an own GILTI inclusion amount (Regulations section 1.951A-1(c)(1)) and an own Form 8992 and Schedule A, and the engine prints one.";

const WITHOUT_FORM_8992 =
  "Schedule A (Form 8992) files by its own decision while Form 8992 is decided off: the schedule is attached to Form 8992 (irs-8992-inst-2025::sec::part-i::b01), and without Form 8992 the GILTI inclusion does not reach Schedule 1 line 8o.";

/* Column (a): "include the prior name(s) in parentheses after the current name" (schedule-a::b02). */
function nameText(value: ScheduleARowValue): string {
  const prior = (value.priorNames ?? []).map((name) => name.trim());
  const name = value.name.trim();
  return prior.length > 0 ? `${name} (${prior.join(", ")})` : name;
}

/* Column (b): the EIN when the CFC has one, else the reference ID (schedule-a::b02). */
function identifierText(value: ScheduleARowValue): string {
  const digits = nineDigitsOf(value.ein);
  return digits !== undefined
    ? EIN.format(digits as Parameters<typeof EIN.format>[0])
    : (value.referenceId ?? "").trim();
}

type CompleteRow = { key: string; value: ScheduleARowValue };

function figuresOf(facts: CompleteRow[]): Form8992ScheduleAFigures {
  const computed = computeScheduleA(facts.map((fact) => fact.value));
  const rows: Form8992ScheduleACfcRow[] = facts.map((fact, index) => ({
    key: fact.key,
    name: nameText(fact.value),
    identifier: identifierText(fact.value),
    ...computed.rows[index],
  }));
  return {
    shareholder: facts[0]?.value.owner ?? "taxpayer",
    rows,
    totals: computed.totals,
    sheetTotals: computed.sheetTotals,
    form8992: computed.form8992,
    copies: Math.max(1, continuationSheetCount(rows.length)),
  };
}

/*
 * Who files: "Generally, Schedule A (Form 8992) is also completed and attached
 * to Form 8992" (irs-8992-inst-2025::sec::general-instructions::b01) by a U.S.
 * shareholder that is not a member of a U.S. consolidated group (::schedule-a::b01);
 * the filer here is an individual. It files by its own decision; else when Form
 * 8992 files by its decision; else when a CFC's tested items are stated
 * (cfc_tested_item.*), unless Form 8992 is decided off. A CFC with Schedule
 * I-1 answers on this return takes line 6 and its name from there (sources.ts). Form 8992 files from
 * the same facts, so the schedule no longer waits for Form 8992's decision. It
 * sends no amount to Form 1040 itself: Form 8992 reads its figures, and Form
 * 8992, Part II, line 5 goes to Schedule 1 line 8o
 * (irs-8992-inst-2025::sec::part-ii::b01; federal/8992/receivers.ts).
 */
export function resolve8992ScheduleAInfo(inputs: ResolverInputs): Form8992ScheduleAFilingInfo {
  const facts = scheduleARowSources(inputs);
  const form8992Decision = inputs.decisionByKey.get(FORM_8992_MUST_FILE_KEY);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "Form 8992 files, and Schedule A is attached to it (general-instructions::b01)",
        value: form8992Decision === true,
        triggeredByDecisionKeys: [FORM_8992_MUST_FILE_KEY],
      },
      {
        rule: "a U.S. shareholder states a CFC's tested items for Schedule A (schedule-a::b01)",
        value: facts.length > 0 && form8992Decision !== false,
        triggeredByFactKeys: facts.map((fact) => fact.key),
      },
    ],
  });
  const filed = { mustFile: { [FORM_ID]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM_ID]: [] } };
  const jointReturn = filingStatusOf(inputs) === "married_filing_jointly";
  // A row whose source is a gap does not wait: the gap below names it.
  const waits = (fact: (typeof facts)[number]) =>
    fact.gap === undefined &&
    (fact.sharesExceedScheduleI1 || !isCfcRowComplete(fact.value, jointReturn));
  const waiting = facts.filter(waits).map((fact) => fact.key);
  const missingInputs = { [FORM_ID]: waiting };
  if (waiting.length > 0) return { ...filed, missingInputs };
  const sourceGap = facts.find((fact) => fact.gap !== undefined)?.gap;
  if (sourceGap !== undefined) return { ...filed, missingInputs, form8992ScheduleAGap: sourceGap };
  /*
   * Schedule A never files alone: "Include Form 8992 and Schedule A (Form 8992)
   * with your return" (irs-8992-inst-2025::sec::part-i::b01). Form 8992 files
   * with it from the same CFC facts (federal/8992/resolveInfo.ts); only its
   * decision of false keeps it off, and then the inclusion has no form.
   */
  if (form8992Decision === false) {
    return { ...filed, missingInputs, form8992ScheduleAGap: WITHOUT_FORM_8992 };
  }
  const owners = new Set(facts.map((fact) => fact.value.owner ?? "taxpayer"));
  if (owners.size > 1) return { ...filed, missingInputs, form8992ScheduleAGap: TWO_SHAREHOLDERS };
  const complete = facts.flatMap((fact) =>
    isCfcRowComplete(fact.value, jointReturn) ? [{ key: fact.key, value: fact.value }] : [],
  );
  return { ...filed, missingInputs, form8992ScheduleA: figuresOf(complete) };
}
