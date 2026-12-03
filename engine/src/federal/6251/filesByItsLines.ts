/*
 * Who files Form 6251 by its own lines (irs-6251-inst-2025::sec::who-must-file::b01):
 * statement 1, "Form 6251, line 7, is greater than line 10", and statement 4, "The
 * total of Form 6251, lines 2c through 3, is negative and line 7 would be greater
 * than line 10 if you didn't take into account lines 2c through 3". The tax is "the
 * excess (if any) of ... the tentative minimum tax ... over ... the regular tax"
 * (usc-26-2025::sec::s55::a), so a return can owe it with no other reason to file.
 *
 * The resolver decides who files before any line is known. So when the form does
 * not file, evaluateForms figures its lines alone on the settled return, as if it
 * files. When those lines file it, when line 7 or 10 has a gap (the engine cannot
 * tell, so the gap shows), or when they wait on an answer only this form asks, the
 * forms run a second time with FORM_6251_BY_ITS_LINES: the return with the form,
 * where Schedule 2 and Form 1040 read its line 11 as for any filer. Otherwise the
 * first pass stands, so a return that owes no minimum tax is unchanged and gets no
 * new question. An explicit decision (decisions.scope.must_file_6251) is never
 * probed.
 */

import type { MustFileResolution } from "../../baseFilingInfo.js";
import type { Catalog } from "../../catalog.js";
import { lookupPreferentialBrackets } from "../../data/preferentialBrackets.js";
import { evaluateAllForms } from "../../engine.js";
import type { FilingInfo } from "../../filingInfo.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import type {
  AnyFormField,
  DerivationContext,
  DerivationResult,
  EvaluatedForm,
} from "../../types.js";
import type { FilingStatus } from "../../values.js";
import { files2555 } from "../2555/results.js";
import { excessInclusionFloor } from "../schedule-e/excessInclusion.js";
import { partILines, type AmtInfo } from "./adjustments.js";
import {
  amtTaxAtRates,
  exemptionAmount,
  FIFTEEN_PERCENT,
  TAX_YEAR,
  TWENTY_FIVE_PERCENT,
  TWENTY_PERCENT,
  withMfsAddOn,
} from "./bindings.js";
import {
  completesPartIII,
  partIIIGap,
  regularWorksheet,
  type WorksheetAmounts,
} from "./partIII.js";
import { FORM_6251_BY_ITS_LINES } from "./resolveInfo.js";

const FORM_ID = "form-6251";
const EXPLICIT_KEY = "decisions.scope.must_file_6251";
const line = (short: string) => `${FORM_ID}.${short}`;
const LINE_1B = line("0.line.1b_taxable_income_start");
const LINE_2A = line("0.line.2a_taxes_or_standard_deduction");
const LINE_2B = line("0.line.2b_tax_refund");
const LINE_6 = line("0.line.6_amti_less_exemption");
const LINE_7 = line("0.line.7_tax_on_line_6");
const LINE_10 = line("0.line.10_regular_tax_less_credits");
const SCHEDULE_D_LINE_19 = "schedule-d.1.line.19_unrecaptured_sec1250_gain";
const BEFORE_LINE_2C = new Set([LINE_1B, LINE_2A, LINE_2B]);
const LINES_2C_TO_3 = partILines()
  .map(line)
  .filter((fieldId) => !BEFORE_LINE_2C.has(fieldId));

export type LinesVerdict = "files" | "does_not_file" | "waits" | "gap";
type Lookup = (fieldId: string) => DerivationResult<unknown> | undefined;
type Accessor = { readonly [fieldId: string]: unknown };
/* A line's amount; "gap" for an engine gap; undefined while it waits or is blank. */
type Amount = number | "gap" | undefined;

function amountOf(result: DerivationResult<unknown> | undefined): Amount {
  if (result === undefined) return undefined;
  if (result.ok) return numberOrBlank(result.value);
  return result.unsupported === true ? "gap" : undefined;
}

/* The ok values by field id, with some lines replaced: what the Part III helpers read. */
function viewOf(lookup: Lookup, replaced: Record<string, number>): Accessor {
  return new Proxy(
    {},
    {
      get(_target, key) {
        if (typeof key !== "string") return undefined;
        if (Object.hasOwn(replaced, key)) return replaced[key];
        const result = lookup(key);
        return result?.ok ? result.value : undefined;
      },
    },
  );
}

/* "left is more than right", when both are known; a left of 0 is never more. */
function isMore(left: Amount, right: Amount): LinesVerdict {
  if (left === "gap") return "gap";
  if (left === undefined) return "waits";
  if (left <= 0) return "does_not_file";
  if (right === "gap") return "gap";
  if (right === undefined) return "waits";
  return left > right ? "files" : "does_not_file";
}

/*
 * Part III lines 16 to 40 with line 12 given (irs-6251-face-2025::sec::face-part-iii):
 * the same arithmetic as the bindings, for a line 12 the form does not print.
 * Lines 33 to 37 count as 0 when line 32 equals line 12; lines 35 to 37 also when
 * line 14 is 0.
 */
export function partIIITax(
  line12: number,
  worksheet: WorksheetAmounts,
  line14: number,
  status: FilingStatus,
): number {
  const brackets = lookupPreferentialBrackets(TAX_YEAR, status);
  const line16 = Math.min(line12, worksheet.line15);
  const line17 = line12 - line16;
  const line18 = amtTaxAtRates(line17, status);
  const line21 = atLeast(0, brackets.zeroRateCeiling - worksheet.line20);
  const line22 = Math.min(line12, worksheet.line13);
  const line23 = Math.min(line21, line22);
  const line24 = line22 - line23;
  const line28 = line21 + worksheet.line27;
  const line29 = atLeast(0, brackets.fifteenRateCeiling - line28);
  const line30 = Math.min(line24, line29);
  const line31 = roundDollars(line30 * FIFTEEN_PERCENT);
  const line32 = line23 + line30;
  const skipsLines33To37 = line32 === line12;
  const line33 = skipsLines33To37 ? 0 : line22 - line32;
  const line34 = roundDollars(line33 * TWENTY_PERCENT);
  const skipsLines35To37 = skipsLines33To37 || line14 <= 0;
  const line36 = skipsLines35To37 ? 0 : line12 - (line17 + line32 + line33);
  const line37 = roundDollars(line36 * TWENTY_FIVE_PERCENT);
  const line38 = sum(line18, line31, line34, line37);
  const line39 = amtTaxAtRates(line12, status);
  return Math.min(line38, line39);
}

/*
 * Line 7 figured from lines 1b, 2a and 2b alone (statement 4): line 4 with the
 * married-filing-separately add-on and the REMIC floor, the exemption, then the
 * 26%/28% rates or Part III, as line 7 itself is figured.
 */
function line7WithoutLines2cTo3(lookup: Lookup, info: AmtInfo): Amount {
  const status = info.filingStatus;
  const before = [LINE_1B, LINE_2A, LINE_2B].map((fieldId) => amountOf(lookup(fieldId)));
  if (before.includes("gap")) return "gap";
  const line1b = before[0];
  const floor = excessInclusionFloor(info);
  if (status === undefined || line1b === undefined || floor === "waits") return undefined;
  const combined = withMfsAddOn(sum(...before), status);
  const line4 = floor === undefined ? combined : atLeast(floor, combined);
  const line6 = atLeast(0, line4 - exemptionAmount(line4, status));
  if (line6 === 0) return 0;
  if (files2555(info)) return "gap";
  const form = viewOf(lookup, { [LINE_6]: line6 });
  if (!completesPartIII(form)) return amtTaxAtRates(line6, status);
  if (partIIIGap(form, info)) return "gap";
  const worksheet = regularWorksheet(form, status);
  if (worksheet === undefined) return undefined;
  return partIIITax(line6, worksheet, atLeast(0, form[SCHEDULE_D_LINE_19]), status);
}

/* Statement 4, read once statement 1 is known not to hold: every line 2c to 3 is settled. */
function statement4(lookup: Lookup, info: AmtInfo): LinesVerdict {
  const adjustments = LINES_2C_TO_3.map((fieldId) => amountOf(lookup(fieldId)));
  if (adjustments.includes("gap")) return "gap";
  if (sum(...adjustments) >= 0) return "does_not_file";
  return isMore(line7WithoutLines2cTo3(lookup, info), amountOf(lookup(LINE_10)));
}

/* Statements 1 and 4 read from the lines of a return that files the form. */
export function form6251LinesVerdict(lookup: Lookup, info: AmtInfo): LinesVerdict {
  const statement1 = isMore(amountOf(lookup(LINE_7)), amountOf(lookup(LINE_10)));
  return statement1 === "does_not_file" ? statement4(lookup, info) : statement1;
}

/* One pass of the forms, as evaluateForms and the scenario runners make it. */
export interface FormsRun {
  filingInfo: FilingInfo;
  ctx: DerivationContext;
  forms: Map<string, EvaluatedForm<AnyFormField>>;
}

/* The decision the second pass adds to the resolvers' inputs (never to ctx.decisions). */
export const probeDecisions = (probe: boolean) =>
  probe ? [{ decisionKey: FORM_6251_BY_ITS_LINES, decision: true }] : [];

/* The form is on the pass, does not file, and no explicit decision settled that. */
function probes(run: FormsRun): boolean {
  const form = run.forms.get(FORM_ID);
  if (!form?.mustFile.ok || form.mustFile.value !== false) return false;
  const decidedBy = run.filingInfo.mustFile?.[FORM_ID]?.derivation?.triggeredByDecisionKeys ?? [];
  return !decidedBy.includes(EXPLICIT_KEY);
}

/* The settled results of a pass: every line of the forms it files, and who files. */
function sharedOf(run: FormsRun) {
  const fieldResults = new Map<string, DerivationResult<unknown>>();
  const formMustFiles = new Map<string, DerivationResult<boolean>>();
  for (const [formId, form] of run.forms) {
    if (formId === FORM_ID) continue;
    formMustFiles.set(formId, form.mustFile);
    for (const field of form.fields) fieldResults.set(field.fieldId, field.result);
  }
  return { fieldResults, formMustFiles };
}

/*
 * The form's lines on the first pass's return, figured alone as if it files.
 * Nothing on the form reads a line that its own filing changes (line 10 reads
 * Form 1040 line 16 and Schedule 2 line 1z, not line 17), so these are the lines
 * the second pass would print, at the cost of one form.
 */
function linesAsIfFiled(first: FormsRun, catalog: Catalog): Lookup {
  const seed = sharedOf(first);
  const files: MustFileResolution = {
    decisionKey: EXPLICIT_KEY,
    value: true,
    derivation: undefined,
  };
  const filingInfo = {
    ...first.filingInfo,
    mustFile: { ...first.filingInfo.mustFile, [FORM_ID]: files },
  };
  const { forms } = evaluateAllForms([FORM_ID], { ...first.ctx, filingInfo }, catalog, seed);
  for (const field of forms.get(FORM_ID)?.fields ?? []) {
    seed.fieldResults.set(field.fieldId, field.result);
  }
  return (fieldId) => seed.fieldResults.get(fieldId);
}

/* The answers the first pass already asks for, on the forms it files. */
function askedKeys(run: FormsRun): Set<string> {
  const asked = new Set<string>();
  for (const form of run.forms.values()) {
    if (form.mustFile.ok && form.mustFile.value === true) {
      for (const key of form.missingInputs) asked.add(key);
    }
  }
  return asked;
}

/* Files, a gap, or lines that wait on an answer only this form asks. */
function filesByItsLines(first: FormsRun, catalog: Catalog): boolean {
  const verdict = form6251LinesVerdict(linesAsIfFiled(first, catalog), first.filingInfo);
  if (verdict !== "waits") return verdict !== "does_not_file";
  const asked = askedKeys(first);
  const own = first.filingInfo.missingInputs?.[FORM_ID] ?? [];
  return own.some((key) => !asked.has(key));
}

/*
 * run(false) is the return as the resolvers decide it; run(true) adds the probe
 * and is the return with the form. The second pass runs only when the lines
 * figured on the first one file the form.
 */
export function withForm6251ByItsLines<R extends FormsRun>(
  run: (probe: boolean) => R,
  catalog: Catalog,
): R {
  const first = run(false);
  return probes(first) && filesByItsLines(first, catalog) ? run(true) : first;
}
