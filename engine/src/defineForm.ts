/*
 * Binding contract: return undefined or null to block the field; the
 * engine retries on the next pass. A returned value commits, and the cache
 * locks it. To write an explicit 0 or "", return it, not undefined.
 * Return unsupported(reason) for a case the engine does not handle, and
 * askAgain(reason, factKeys) for recorded answers that contradict each other.
 */

import { z } from "zod";
import {
  _resetBindingRegistryForTests,
  bindField,
  fileOnlyWith,
  fileOnlyWithAmountOn,
  UNSUPPORTED_RULE_NAME,
  type EngineContext,
  type Rule,
} from "./engine.js";
import type { BaseFilingInfo } from "./filingInfo.js";
import { blocked, type AskAgain, type DerivationResult, type Unsupported } from "./types.js";

export type BindingFn<TForm, TInfo extends BaseFilingInfo, K extends keyof TForm> = (
  f: FormAccessor<TForm>,
  info: TInfo,
) => TForm[K] | Unsupported | AskAgain | undefined;

export type FormatterFn<V> = (value: NonNullable<V>) => string;

export interface FormSpec<TForm extends object, TInfo extends BaseFilingInfo> {
  bindings: Partial<{ [K in keyof TForm]: BindingFn<TForm, TInfo, K> }>;
  formatters?: Partial<{ [K in keyof TForm]: FormatterFn<TForm[K]> }>;
  unsupported?: Partial<{ [K in keyof TForm]: string }>;
  /**
   * The form files only when one of these full field ids holds an amount above 0
   * or a checked box (Form 8888: Form 1040 line 35a; Form 2210: its Part II boxes).
   */
  filesOnlyWithAmountOn?: string | readonly string[];
  /**
   * The form files only when this parent form stays on the return (Schedule A
   * (Form 8911): follows Form 8911 off when Form 8911 leaves with no credit).
   */
  filesOnlyWith?: string;
}

// Also indexable by a full cross-form field id ("form-1040.line.11b").
export type FormAccessor<TForm> = {
  readonly [K in keyof TForm]: TForm[K] | undefined;
} & {
  readonly [crossFormFieldId: string]: unknown;
};

function registerEntries<V>(
  entries: object | undefined,
  register: (shortKey: string, value: NonNullable<V>) => void,
): void {
  for (const [shortKey, value] of Object.entries(entries ?? {}) as Array<[string, V]>) {
    if (value === undefined || value === null) continue;
    register(shortKey, value as NonNullable<V>);
  }
}

export function defineForm<TForm extends object, TInfo extends BaseFilingInfo>(
  formId: string,
  spec: FormSpec<TForm, TInfo>,
): void {
  registerEntries<BindingFn<TForm, TInfo, keyof TForm>>(spec.bindings, (shortKey, fn) => {
    const fullId = `${formId}.${shortKey}`;
    bindField(
      formId,
      fullId,
      makeBindingRule(formId, fullId, fn as BindingFn<unknown, BaseFilingInfo, never>),
      null,
    );
  });

  registerEntries<string>(spec.unsupported, (shortKey, reason) => {
    bindField(formId, `${formId}.${shortKey}`, makeUnsupportedRule(reason), null);
  });

  registerEntries<FormatterFn<unknown>>(spec.formatters, (shortKey, formatter) => {
    formatterRegistry.set(`${formId}.${shortKey}`, formatter);
  });

  if (spec.filesOnlyWithAmountOn) fileOnlyWithAmountOn(formId, spec.filesOnlyWithAmountOn);
  if (spec.filesOnlyWith) fileOnlyWith(formId, spec.filesOnlyWith);
}

function makeBindingRule(
  formId: string,
  fieldFullId: string,
  fn: BindingFn<unknown, BaseFilingInfo, never>,
): Rule<unknown, unknown> {
  return {
    name: `typed-binding:${fieldFullId}`,
    paramsSchema: z.unknown(),
    evaluate: (_params, ctx) => {
      const info = ctx.filingInfo;
      if (!info) {
        return blocked(
          `${fieldFullId}: ctx.filingInfo is missing. defineForm bindings need resolveFilingInfo to populate ctx.filingInfo before evaluation.`,
        );
      }
      const accessor = makeFormAccessor(formId, ctx);
      let value: unknown;
      try {
        value = fn(accessor as never, info);
      } catch (err) {
        return blocked(
          `${fieldFullId}: binding threw: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      if (value === undefined || value === null) {
        return blocked(`${fieldFullId}: binding returned undefined (blocked).`);
      }
      if (isUnsupported(value) || isAskAgain(value)) return value;
      return {
        ok: true,
        value,
        rationale: `Typed binding ${fieldFullId}.`,
        supportingFactKeys: [],
      };
    },
  };
}

function isUnsupported(value: unknown): value is Unsupported {
  return typeof value === "object" && (value as Unsupported | null)?.unsupported === true;
}

function isAskAgain(value: unknown): value is AskAgain {
  return typeof value === "object" && (value as AskAgain | null)?.missingFactKeys !== undefined;
}

function makeUnsupportedRule(reason: string): Rule<unknown, unknown> {
  return {
    name: UNSUPPORTED_RULE_NAME,
    paramsSchema: z.unknown(),
    evaluate: () => ({
      ok: false as const,
      reason,
      unsupported: true,
    }),
  };
}

const READ_PAST_GAP = Symbol("readPastGap");

/*
 * Reads a line whose gap does not change this result, so the gap does not
 * pass on to the reader (gapsOnRead.ts): a comparison that is decided without
 * the line, or a line that only prints a neighbor. `why` says why in one line.
 * A gap still reads as undefined.
 */
export function readPastGap<TForm, K extends keyof TForm & string>(
  form: FormAccessor<TForm>,
  fieldId: K,
  why: string,
): TForm[K] | undefined;
export function readPastGap(form: object, fieldId: string, why: string): unknown;
export function readPastGap(form: object, fieldId: string, _why: string): unknown {
  const reader = (form as { [READ_PAST_GAP]?: (fieldId: string) => unknown })[READ_PAST_GAP];
  return reader ? reader(fieldId) : (form as Record<string, unknown>)[fieldId];
}

/*
 * The accessor reads a gap as undefined, like a blank line. A reader that
 * must tell them apart (a total of amounts from other forms) asks for the
 * field's result under this key, through valueOrGap. The reader then handles
 * the gap itself, so it does not pass on by the engine's rule (gapsOnRead.ts).
 */
const FIELD_RESULT = Symbol("fieldResult");

type ResultReader = (fieldId: string) => DerivationResult<unknown> | undefined;

/*
 * A field's value, its gap (the Unsupported result), or undefined when it is
 * blank or waits. A line blank behind a gap is undefined too, and the read is
 * an ordinary one: a value the binding figures from it is blank behind the
 * same gap (gapsOnRead.ts). A plain object (a unit test's accessor) holds the
 * value or the gap itself.
 */
export function valueOrGap(form: unknown, fieldId: string): unknown {
  const accessor = form as { readonly [key: string | symbol]: unknown };
  const read = accessor[FIELD_RESULT] as ResultReader | undefined;
  if (!read) return accessor[fieldId];
  const result = read(fieldId);
  if (!result) return undefined;
  if (result.ok) return result.value;
  return isUnsupported(result) ? result : undefined;
}

const READ_IF_PRINTED = Symbol("readIfPrinted");

/*
 * Reads a field that the form may not print: a reader of a grid of lines and
 * columns where some boxes are not on the form (Schedule CA line 1i has no
 * column A). An id that no catalog has reads as undefined, as a blank box.
 * Every other read of such an id is a wrong id, and blocks the line that made
 * it (makeFormAccessor). A plain object (a unit test's accessor) holds the value.
 */
export function readIfPrinted(form: unknown, fieldId: string): unknown {
  const accessor = form as { readonly [key: string | symbol]: unknown };
  const read = accessor[READ_IF_PRINTED] as ((fieldId: string) => unknown) | undefined;
  return read ? read(fieldId) : accessor[fieldId];
}

/*
 * A key is a full field id ("form-1040.line.11b") or a short key of the form's
 * own ("line.3"). A read of an id that no catalog has throws, so the binding
 * is blocked with the id (makeBindingRule): a wrong id must not read as blank.
 */
function makeFormAccessor(formId: string, ctx: EngineContext): unknown {
  const idOf = (key: string) => (isFullFieldId(formId, key) ? key : `${formId}.${key}`);
  const isPrinted = (key: string) => ctx.isCatalogField?.(idOf(key)) ?? true;
  const fullIdOf = (key: string) => {
    if (!isPrinted(key)) throw new Error(`reads ${idOf(key)} — no such field in the catalog`);
    return idOf(key);
  };
  const readResult: ResultReader = (key) => ctx.fieldResult(fullIdOf(key));
  const valueOf = (key: string) => {
    const result = readResult(key);
    return result?.ok ? result.value : undefined;
  };
  // A line read through valueOrGap or readPastGap: the binding handles its gap.
  const handled =
    <T>(read: (key: string) => T) =>
    (key: string): T => {
      ctx.readPastGap?.(fullIdOf(key));
      return read(key);
    };
  /*
   * valueOrGap hands the binding a gap, which it handles. A line blank behind
   * a gap reads as a blank, so that read stays ordinary and the mark passes
   * on (gapsOnRead.ts): the binding's value is blank behind the same root.
   */
  const readResultHandled: ResultReader = (key) => {
    const result = readResult(key);
    return result && !result.ok && result.behindGap ? result : handled(readResult)(key);
  };
  const readPast = handled(valueOf);
  const readIfOnForm = (key: string) => (isPrinted(key) ? valueOf(key) : undefined);
  return new Proxy(
    {},
    {
      get(_target, key) {
        if (key === READ_PAST_GAP) return readPast;
        if (key === FIELD_RESULT) return readResultHandled;
        if (key === READ_IF_PRINTED) return readIfOnForm;
        if (typeof key !== "string") return undefined;
        return valueOf(key);
      },
    },
  );
}

/* Every form id starts with "form-" or "schedule-": such a key is a full id. */
const FORM_ID_PREFIXES = ["form-", "schedule-"];

function isFullFieldId(formId: string, key: string): boolean {
  return key.startsWith(`${formId}.`) || FORM_ID_PREFIXES.some((prefix) => key.startsWith(prefix));
}

/*
 * Commits 0 when the source is not ingested yet but the value is 0 for
 * every modeled scenario. `unsupported` blocks instead (blank line). Grep
 * `stubZero` to audit these assumptions.
 */
export function stubZero(_until: string): () => number {
  return () => 0;
}

const formatterRegistry = new Map<string, FormatterFn<unknown>>();

export function getFormatter(fieldId: string): FormatterFn<unknown> | undefined {
  return formatterRegistry.get(fieldId);
}

export function _resetRegistryForTests(): void {
  _resetBindingRegistryForTests();
  formatterRegistry.clear();
}
