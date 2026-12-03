/*
 * A form that files when its own lines say so: the mirror of
 * filesOnlyWithAmountOn. A resolver decides who files before any line is known,
 * so a rule such as "line 7 is greater than line 10" (Form 6251) cannot live in
 * it. The form's spec names the rule in `filesWhenItsLines`, a test over the
 * form's own computed lines; this module applies it.
 *
 * When no fact or decision files such a form, its lines are figured alone on the
 * settled return, as if it files. The return runs once more, with every form
 * whose test files it, has a gap on the lines that decide, or waits on an answer
 * that only that form asks. Its resolver files it on that pass through
 * filesByItsLinesFallback (resolverInputs.ts), so the forms that read it (Schedule
 * 2 for Form 6251) file too. A return that no such form files runs once and gets
 * no new question. An explicit decision is never tested.
 */

import type { MustFileResolution } from "./baseFilingInfo.js";
import type { Catalog } from "./catalog.js";
import { evaluateAllForms } from "./engine.js";
import type { FilingInfo } from "./filingInfo.js";
import { filesByItsLinesKey } from "./resolverInputs.js";
import type { AnyFormField, DerivationContext, DerivationResult, EvaluatedForm } from "./types.js";

/* What a form's lines say: it files, it does not, they wait, or they have a gap. */
export type LinesVerdict = "files" | "does_not_file" | "waits" | "gap";
/* A line's result by full field id: the form's own lines and every other form's. */
export type LineLookup = (fieldId: string) => DerivationResult<unknown> | undefined;

/* The part of a form's spec this module reads. */
export interface FiledByItsLines {
  formId: string;
  filesWhenItsLines?(lines: LineLookup, info: FilingInfo): LinesVerdict;
}

/* One pass of the forms, as evaluateForms and the scenario runners make it. */
export interface FormsRun {
  filingInfo: FilingInfo;
  ctx: DerivationContext;
  forms: Map<string, EvaluatedForm<AnyFormField>>;
}

/* The decisions a pass adds to the resolvers' inputs (never to ctx.decisions). */
export const probeDecisions = (formIds: readonly string[]) =>
  formIds.map((formId) => ({ decisionKey: filesByItsLinesKey(formId), decision: true }));

/* The form is on the pass, does not file, and no explicit decision settled that. */
function isProbed(run: FormsRun, formId: string): boolean {
  const form = run.forms.get(formId);
  const resolution = run.filingInfo.mustFile?.[formId];
  if (!form?.mustFile.ok || form.mustFile.value !== false || !resolution) return false;
  return !(resolution.derivation?.triggeredByDecisionKeys ?? []).includes(resolution.decisionKey);
}

/* The settled results of a pass, less one form: every line of the forms it files, and who files. */
function settledWithout(run: FormsRun, formId: string) {
  const fieldResults = new Map<string, DerivationResult<unknown>>();
  const formMustFiles = new Map<string, DerivationResult<boolean>>();
  for (const [otherId, form] of run.forms) {
    if (otherId === formId) continue;
    formMustFiles.set(otherId, form.mustFile);
    for (const field of form.fields) fieldResults.set(field.fieldId, field.result);
  }
  return { fieldResults, formMustFiles };
}

/*
 * The form's lines on the settled return, figured alone as if it files. A form
 * that declares the rule must not read a line that its own filing changes, so
 * these are the lines the further pass prints.
 */
function linesAsIfFiled(first: FormsRun, formId: string, catalog: Catalog): LineLookup {
  const seed = settledWithout(first, formId);
  const resolution = first.filingInfo.mustFile?.[formId];
  const files: MustFileResolution = {
    decisionKey: resolution?.decisionKey ?? formId,
    value: true,
    derivation: undefined,
  };
  const filingInfo = {
    ...first.filingInfo,
    mustFile: { ...first.filingInfo.mustFile, [formId]: files },
  };
  const { forms } = evaluateAllForms([formId], { ...first.ctx, filingInfo }, catalog, seed);
  for (const field of forms.get(formId)?.fields ?? []) {
    seed.fieldResults.set(field.fieldId, field.result);
  }
  return (fieldId) => seed.fieldResults.get(fieldId);
}

/* The answers the pass already asks for, on the forms it files. */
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
function filesByItsLines(first: FormsRun, spec: FiledByItsLines, catalog: Catalog): boolean {
  const lines = linesAsIfFiled(first, spec.formId, catalog);
  const verdict = spec.filesWhenItsLines?.(lines, first.filingInfo) ?? "does_not_file";
  if (verdict !== "waits") return verdict !== "does_not_file";
  const asked = askedKeys(first);
  const own = first.filingInfo.missingInputs?.[spec.formId] ?? [];
  return own.some((key) => !asked.has(key));
}

/*
 * run([]) is the return as the resolvers decide it; run(formIds) adds those
 * forms. The further pass runs only when a form's lines file it.
 */
export function withFormsFiledByTheirLines<R extends FormsRun>(
  run: (formIds: readonly string[]) => R,
  catalog: Catalog,
  specs: readonly FiledByItsLines[],
): R {
  const first = run([]);
  const added = specs
    .filter((spec) => spec.filesWhenItsLines !== undefined && isProbed(first, spec.formId))
    .filter((spec) => filesByItsLines(first, spec, catalog))
    .map((spec) => spec.formId);
  return added.length === 0 ? first : run(added);
}
