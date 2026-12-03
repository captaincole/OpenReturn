/*
 * Binding contract: return undefined or null to block the field; the
 * engine retries on the next pass. A returned value commits, and the cache
 * locks it. To write an explicit 0 or "", return it, not undefined.
 * Return unsupported(reason) for a case the engine does not handle.
 */

import { z } from "zod";
import {
  _resetBindingRegistryForTests,
  bindField,
  fileOnlyWithAmountOn,
  UNSUPPORTED_RULE_NAME,
  type EngineContext,
  type Rule,
} from "./engine.js";
import type { BaseFilingInfo } from "./filingInfo.js";
import { blocked, type Unsupported } from "./types.js";

export type BindingFn<TForm, TInfo extends BaseFilingInfo, K extends keyof TForm> = (
  f: FormAccessor<TForm>,
  info: TInfo,
) => TForm[K] | Unsupported | undefined;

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
      if (isUnsupported(value)) return value;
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

// A "form-" or "schedule-" prefix marks a cross-form full key.
function makeFormAccessor(formId: string, ctx: EngineContext): unknown {
  const fullIdOf = (key: string) =>
    key.startsWith(`${formId}.`) || isLikelyFullFieldId(key) ? key : `${formId}.${key}`;
  const valueOf = (fullId: string) => {
    const result = ctx.fieldResult(fullId);
    return result?.ok ? result.value : undefined;
  };
  const readPast = (key: string) => {
    ctx.readPastGap?.(fullIdOf(key));
    return valueOf(fullIdOf(key));
  };
  return new Proxy(
    {},
    {
      get(_target, key) {
        if (key === READ_PAST_GAP) return readPast;
        if (typeof key !== "string") return undefined;
        return valueOf(fullIdOf(key));
      },
    },
  );
}

function isLikelyFullFieldId(key: string): boolean {
  return /^(form-|schedule-)/.test(key);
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
