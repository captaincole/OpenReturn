import { z } from "zod";
import type { Catalog, FieldInventory } from "./catalog.js";
import { isCatalogFieldId } from "./catalogFieldIds.js";
import type { MustFileResolution } from "./filingInfo.js";
import { withGapsOnRead } from "./gapsOnRead.js";
import { isPendingResult, pendingResult, trackPendingReads } from "./pendingReads.js";
import { assertNoPlaceholderValue } from "./placeholders.js";
import {
  blocked,
  ok,
  type AnyFormField,
  type DerivationContext,
  type DerivationResult,
  type EvaluatedForm,
} from "./types.js";

export interface Rule<Params = unknown, V = unknown> {
  name: string;
  paramsSchema: z.ZodType<Params>;
  evaluate: (params: Params, ctx: EngineContext) => DerivationResult<V>;
}

export interface EngineContext extends DerivationContext {
  fieldResult: (fieldId: string) => DerivationResult<unknown> | undefined;
  formMustFile: (formId: string) => DerivationResult<boolean> | undefined;
  field?: FieldInventory;
  /** Final fixpoint pass: cross-form reads stop waiting (pendingReads.ts). */
  settling?: boolean;
  /** Marks a line read with readPastGap(): its gap does not pass on (gapsOnRead.ts). */
  readPastGap?: (fieldId: string) => void;
  /** True when a catalog has the field: a binding's read of any other id is an error. */
  isCatalogField?: (fieldId: string) => boolean;
}

interface FieldBinding {
  formId: string;
  fieldId: string;
  rule: Rule;
  params: unknown;
}

const fieldBindings = new Map<string, FieldBinding>(); // keyed by fieldId

export function bindField<P>(formId: string, fieldId: string, ruleDef: Rule<P>, params: P): void {
  ruleDef.paramsSchema.parse(params);
  fieldBindings.set(fieldId, {
    formId,
    fieldId,
    rule: ruleDef as Rule,
    params,
  });
}

export const UNSUPPORTED_RULE_NAME = "typed-unsupported";

export function bindingKind(fieldId: string): "binding" | "unsupported" | undefined {
  const binding = fieldBindings.get(fieldId);
  if (!binding) return undefined;
  return binding.rule.name === UNSUPPORTED_RULE_NAME ? "unsupported" : "binding";
}

/*
 * A form that files only when a line holds an amount above 0 or a box is
 * checked (Form 8888 splits a refund, so it needs Form 1040 line 35a; Form 2210
 * files only with a Part II box). Who files is
 * decided from facts before any line is computed; this check runs after the
 * lines settle and takes the form off the return.
 */
const amountLineByForm = new Map<string, readonly string[]>(); // formId → full field ids
const parentByForm = new Map<string, string>(); // formId → parent formId

export function fileOnlyWithAmountOn(formId: string, fieldIds: string | readonly string[]): void {
  amountLineByForm.set(formId, typeof fieldIds === "string" ? [fieldIds] : fieldIds);
}

export function fileOnlyWith(formId: string, parentFormId: string): void {
  parentByForm.set(formId, parentFormId);
}

let bindingResetCount = 0;

export function bindingRegistryEpoch(): number {
  return bindingResetCount;
}

export function _resetBindingRegistryForTests(): void {
  fieldBindings.clear();
  amountLineByForm.clear();
  parentByForm.clear();
  bindingResetCount += 1;
}

/*
 * Infinite-loop guard: a later pass never changes a field that is already
 * `ok`. The pass loop stops only when a pass changes nothing, so without
 * this rule two fields could flip each other forever.
 */
export interface EvaluateFormSharedState {
  fieldResults: Map<string, DerivationResult<unknown>>;
  formMustFiles: Map<string, DerivationResult<boolean>>;
  settling?: boolean;
}

/*
 * Catalog ordinal order drives intra-form arithmetic. Cross-form reads
 * resolve only through evaluateAllForms.
 */
export function evaluateForm(
  formId: string,
  ctx: DerivationContext,
  catalog: Catalog,
  shared?: EvaluateFormSharedState,
): EvaluatedForm<AnyFormField> {
  const def = catalog.getForm(formId);
  if (!def) {
    throw new Error(
      `evaluateForm: no form "${formId}" in the Catalog. ` +
        `Did you forget to load its fixture / seed the DB?`,
    );
  }

  const fieldResults = shared?.fieldResults ?? new Map<string, DerivationResult<unknown>>();
  const formMustFiles = shared?.formMustFiles ?? new Map<string, DerivationResult<boolean>>();

  const engineCtx: EngineContext = {
    ...ctx,
    fieldResult: (id) => fieldResults.get(id),
    formMustFile: (id) => formMustFiles.get(id),
    settling: shared?.settling,
    isCatalogField: (id) => isCatalogFieldId(id) || catalog.getField(id) !== undefined,
  };

  const mustFile = resolveMustFile(formId, ctx, formMustFiles);
  const base = {
    formId: def.formId,
    jurisdiction: def.jurisdiction,
    title: def.title,
    taxYear: ctx.taxYear,
    mustFile,
    mustFileDerivation: ctx.filingInfo?.mustFile?.[formId]?.derivation,
    missingInputs: [...(ctx.filingInfo?.missingInputs?.[formId] ?? [])],
  };

  // Must-file blocked or false: no fields, so blocked results do not cascade.
  if (!mustFile.ok || !mustFile.value) {
    return { ...base, fields: [] };
  }

  return { ...base, fields: evaluateFields(formId, engineCtx, catalog, fieldResults) };
}

function resolveMustFile(
  formId: string,
  ctx: DerivationContext,
  formMustFiles: Map<string, DerivationResult<boolean>>,
): DerivationResult<boolean> {
  const cached = formMustFiles.get(formId);
  if (cached) return cached;
  const mustFile = mustFileResult(formId, ctx.filingInfo?.mustFile?.[formId], !!ctx.filingInfo);
  formMustFiles.set(formId, mustFile);
  return mustFile;
}

function mustFileResult(
  formId: string,
  resolution: MustFileResolution | undefined,
  hasFilingInfo: boolean,
): DerivationResult<boolean> {
  if (!hasFilingInfo) return blocked(`${formId} mustFile: ctx.filingInfo is missing.`);
  if (!resolution) return blocked(`No must-file rule resolved for ${formId}`);
  if (resolution.value === undefined) {
    return blocked(`${formId} mustFile: waiting on decision ${resolution.decisionKey}.`, {
      decisionKey: resolution.decisionKey,
    });
  }
  return ok(resolution.value, resolution.derivation?.rule ?? `must-file for ${formId}`, [
    ...(resolution.derivation?.triggeredByFactKeys ?? []),
  ]);
}

/*
 * A cached `ok` result is not evaluated again: ctx only grows. A settle-pass
 * result is the exception. It may predate an input, so it runs every pass.
 */
const settledResults = new WeakSet<object>();

// Keyed by the result object, so a cached ok result keeps the reads that produced it.
const readsByResult = new WeakMap<object, string[]>();

function evaluateFields(
  formId: string,
  engineCtx: EngineContext,
  catalog: Catalog,
  fieldResults: Map<string, DerivationResult<unknown>>,
): AnyFormField[] {
  const fields: AnyFormField[] = [];
  for (const inv of catalog.getFields(formId)) {
    const cached = fieldResults.get(inv.fieldId);
    let result: DerivationResult<unknown>;
    if (cached && cached.ok && !settledResults.has(cached)) {
      result = cached;
    } else {
      const binding = fieldBindings.get(inv.fieldId);
      if (!binding) {
        result = blocked(
          `No binding registered for ${inv.fieldId}. ` +
            `Either remove it from the catalog or add an entry to the ` +
            `form's defineForm spec (bindings/unsupported).`,
        );
      } else {
        const reads = trackPendingReads({ ...engineCtx, field: inv }, formId);
        result = binding.rule.evaluate(binding.params, reads.ctx);
        result = reads.hadPendingRead()
          ? pendingResult(inv.fieldId)
          : withGapsOnRead(
              inv.fieldId,
              result,
              { readIds: reads.readIds(), readPastGap: reads.readPastGap() },
              engineCtx.fieldResult,
            );
        if (engineCtx.settling) settledResults.add(result);
        readsByResult.set(result, reads.readIds());
      }
    }
    if (result.ok) assertNoPlaceholderValue(result.value, "evaluateForm");
    fieldResults.set(inv.fieldId, result);
    fields.push({
      formFieldKind: `${formId}.${inv.valueType}`,
      fieldId: inv.fieldId,
      label: inv.label,
      category: inv.category,
      valueType: inv.valueType,
      result,
      reads: readsByResult.get(result),
    });
  }
  return fields;
}

// Each cross-form wait costs a pass. The cap turns a real cycle into an error.
const MAX_FIXPOINT_PASSES = 20;

/*
 * `seed` starts the run from the results of an earlier run: a form evaluated
 * alone then reads the other forms' settled lines (federal/6251/filesByItsLines.ts).
 */
export function evaluateAllForms(
  formIds: string[],
  ctx: DerivationContext,
  catalog: Catalog,
  seed?: Pick<EvaluateFormSharedState, "fieldResults" | "formMustFiles">,
): {
  forms: Map<string, EvaluatedForm<AnyFormField>>;
  passes: number;
  resolvedPerPass: number[];
} {
  // Fail loud: without filingInfo every binding blocks and the PDFs render blank.
  if (!ctx.filingInfo) {
    throw new Error(
      "evaluateAllForms: ctx.filingInfo is missing. " +
        "Call resolveFilingInfo({ facts, decisions }) and attach the result " +
        "to DerivationContext.filingInfo before invoking the engine.",
    );
  }

  const shared: EvaluateFormSharedState = {
    fieldResults: new Map(seed?.fieldResults),
    formMustFiles: new Map(seed?.formMustFiles),
  };

  const forms = new Map<string, EvaluatedForm<AnyFormField>>();
  const resolvedPerPass: number[] = [];
  const takenOff = new Set<string>();

  for (let pass = 1; pass <= MAX_FIXPOINT_PASSES; pass++) {
    const okBefore = countOk(shared.fieldResults) + countOk(shared.formMustFiles);
    const valuesBefore = okValues(shared.fieldResults);
    for (const formId of formIds) {
      const evaluated = evaluateForm(formId, ctx, catalog, shared);
      forms.set(formId, evaluated);
    }
    const okAfter = countOk(shared.fieldResults) + countOk(shared.formMustFiles);
    const delta = okAfter - okBefore;
    resolvedPerPass.push(delta);
    // A settle-pass value can change with no new ok result: wait until values are stable.
    if (delta === 0 && okValues(shared.fieldResults) === valuesBefore) {
      if (shared.settling || !hasPending(shared)) {
        // A form taken off the return: the lines that read it run again without it.
        if (takeOffFormsWithNoAmount(forms, shared, takenOff)) continue;
        clearMissingInputs(forms, takenOff);
        return { forms, passes: pass, resolvedPerPass };
      }
      shared.settling = true;
    }
  }

  throw nonConvergenceError(shared);
}

function takeOffForm(
  formId: string,
  reason: string,
  shared: EvaluateFormSharedState,
  takenOff: Set<string>,
): void {
  shared.formMustFiles.set(formId, ok(false, reason, []));
  for (const fieldId of [...shared.fieldResults.keys()]) {
    if (fieldId.startsWith(`${formId}.`)) shared.fieldResults.delete(fieldId);
  }
  takenOff.add(formId);
}

/*
 * Takes each form with no amount on its lines off the return, then any form
 * that files only with a parent form that is no longer on the return: it does
 * not file, and its lines leave the shared results, so a line that read one (a
 * gap, gapsOnRead.ts) is figured again. True when a form was taken off.
 */
function takeOffFormsWithNoAmount(
  forms: Map<string, EvaluatedForm<AnyFormField>>,
  shared: EvaluateFormSharedState,
  takenOff: Set<string>,
): boolean {
  const fieldResults = shared.fieldResults;
  const noAmount = [...amountLineByForm].filter(([formId, fieldIds]) => {
    const form = forms.get(formId);
    if (!form || !form.mustFile.ok || !form.mustFile.value) return false;
    const keeps = (fieldId: string) =>
      keepsFormOnReturn(fieldResults.get(fieldId), fieldId.startsWith(`${formId}.`));
    return !fieldIds.some(keeps);
  });
  for (const [formId, fieldIds] of noAmount) {
    const reason = `${formId} does not file: no amount or checked box on ${fieldIds.join(", ")}.`;
    takeOffForm(formId, reason, shared, takenOff);
  }
  const orphaned = [...parentByForm].filter(([formId, parentId]) => {
    const form = forms.get(formId);
    if (!form || !form.mustFile.ok || !form.mustFile.value) return false;
    const parentMustFile = shared.formMustFiles.get(parentId);
    return parentMustFile !== undefined && parentMustFile.ok && !parentMustFile.value;
  });
  for (const [formId, parentId] of orphaned) {
    const reason = `${formId} does not file: ${parentId} does not file.`;
    takeOffForm(formId, reason, shared, takenOff);
  }
  return noAmount.length > 0 || orphaned.length > 0;
}

/* A form taken off the return asks for nothing. */
function clearMissingInputs(
  forms: Map<string, EvaluatedForm<AnyFormField>>,
  takenOff: Set<string>,
): void {
  for (const formId of takenOff) {
    const form = forms.get(formId);
    if (form) forms.set(formId, { ...form, missingInputs: [], fields: [] });
  }
}

/*
 * An amount above 0 or a checked box keeps the form. A field of the form's own
 * that is blank or a gap keeps it too: such a form writes an unchecked box as
 * false, so a blank one waits on an answer, and its missing inputs and gaps
 * must stay in sight. Another form's field keeps it only with an amount
 * (Form 8888: Form 1040 line 35a).
 */
export function keepsFormOnReturn(
  result: DerivationResult<unknown> | undefined,
  own: boolean,
): boolean {
  if (!result || !result.ok) return own;
  return result.value === true || (typeof result.value === "number" && result.value > 0);
}

function nonConvergenceError(shared: EvaluateFormSharedState): Error {
  const stillBlocked: string[] = [];
  for (const [fieldId, result] of shared.fieldResults) {
    if (!result.ok) stillBlocked.push(fieldId);
  }
  return new Error(
    `evaluateAllForms: did not converge in ${MAX_FIXPOINT_PASSES} passes. ` +
      `Still-blocked fields (${stillBlocked.length}): ${stillBlocked.slice(0, 10).join(", ")}${stillBlocked.length > 10 ? "…" : ""}. ` +
      `Suspect a real binding cycle. Add intermediate decisions or split bindings to break it.`,
  );
}

function hasPending(shared: EvaluateFormSharedState): boolean {
  for (const result of shared.fieldResults.values()) if (isPendingResult(result)) return true;
  return false;
}

function countOk<V>(map: Map<string, DerivationResult<V>>): number {
  let count = 0;
  for (const result of map.values()) if (result.ok) count++;
  return count;
}

function okValues(map: Map<string, DerivationResult<unknown>>): string {
  const out: Array<[string, unknown]> = [];
  for (const [id, result] of map) if (result.ok) out.push([id, result.value]);
  return JSON.stringify(out);
}
