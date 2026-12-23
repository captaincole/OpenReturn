/*
 * Shared catalog-validated field readers and fail-closed sweep tracker for
 * live OpenReturn engine sweeps (`sweepIrs.ts`, `sweepCa.ts`).
 *
 * Importing `engine/src/registry.js` populates `catalogFieldIds` so every
 * field read in a sweep script is checked against the real OpenReturn form
 * catalog. A misspelled or renamed field ID throws immediately instead of
 * silently reading `0`.
 */

import catalogFieldIdsMod from "../../../engine/src/catalogFieldIds.js";
import "../../../engine/src/registry.js";

const { isCatalogFieldId } =
  catalogFieldIdsMod as typeof import("../../../engine/src/catalogFieldIds.js");

export function assertCatalogFieldId(fieldId: string): void {
  if (!isCatalogFieldId(fieldId)) {
    throw new Error(
      `Unknown OpenReturn catalog fieldId "${fieldId}". ` +
        `Check the form catalog in engine/src/ — sweep readers refuse unrecognized field IDs.`,
    );
  }
}

/*
 * Multi-instance forms (257 of 259 forms in the catalog) register template IDs
 * under instance index 0 (`<formId>.0.<suffix>`), while single-instance root
 * returns (`form-1040`, `form-540`) register `<formId>.<suffix>`. Accept either
 * canonical template ID so `inst*` / `sumInstNum` work for all catalog forms
 * while still rejecting any unknown suffix immediately.
 */
function assertInstanceCatalogFieldId(formId: string, suffix: string): void {
  const zeroId = `${formId}.0.${suffix}`;
  const flatId = `${formId}.${suffix}`;
  if (!isCatalogFieldId(zeroId) && !isCatalogFieldId(flatId)) {
    assertCatalogFieldId(zeroId);
  }
}

function toOptNumber(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function toBool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.trim().toLowerCase() === "true";
  if (typeof value === "number") return value !== 0;
  return false;
}

function toStr(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "";
  return String(value);
}

function isPresent(value: unknown): boolean {
  return value !== undefined && value !== null && value !== "";
}

export function num(fields: Record<string, unknown>, id: string): number {
  assertCatalogFieldId(id);
  return toOptNumber(fields[id]) ?? 0;
}

export function optNum(fields: Record<string, unknown>, id: string): number | undefined {
  assertCatalogFieldId(id);
  return toOptNumber(fields[id]);
}

export function bool(fields: Record<string, unknown>, id: string): boolean {
  assertCatalogFieldId(id);
  return toBool(fields[id]);
}

export function str(fields: Record<string, unknown>, id: string): string {
  assertCatalogFieldId(id);
  return toStr(fields[id]);
}

export function hasField(fields: Record<string, unknown>, id: string): boolean {
  assertCatalogFieldId(id);
  return isPresent(fields[id]);
}

export function instNum(
  fields: Record<string, unknown>,
  formId: string,
  idx: number,
  suffix: string,
): number {
  assertInstanceCatalogFieldId(formId, suffix);
  return toOptNumber(fields[`${formId}.${idx}.${suffix}`]) ?? 0;
}

export function instOptNum(
  fields: Record<string, unknown>,
  formId: string,
  idx: number,
  suffix: string,
): number | undefined {
  assertInstanceCatalogFieldId(formId, suffix);
  return toOptNumber(fields[`${formId}.${idx}.${suffix}`]);
}

export function instBool(
  fields: Record<string, unknown>,
  formId: string,
  idx: number,
  suffix: string,
): boolean {
  assertInstanceCatalogFieldId(formId, suffix);
  return toBool(fields[`${formId}.${idx}.${suffix}`]);
}

export function instStr(
  fields: Record<string, unknown>,
  formId: string,
  idx: number,
  suffix: string,
): string {
  assertInstanceCatalogFieldId(formId, suffix);
  return toStr(fields[`${formId}.${idx}.${suffix}`]);
}

export function instHasField(
  fields: Record<string, unknown>,
  formId: string,
  idx: number,
  suffix: string,
): boolean {
  assertInstanceCatalogFieldId(formId, suffix);
  return isPresent(fields[`${formId}.${idx}.${suffix}`]);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function sumInstNum(
  fields: Record<string, unknown>,
  formId: string,
  suffix: string,
): number {
  const baseId = `${formId}.${suffix}`;
  assertInstanceCatalogFieldId(formId, suffix);
  const indexedRe = new RegExp(`^${escapeRegExp(formId)}\\.\\d+\\.${escapeRegExp(suffix)}$`);
  let foundIndexed = false;
  let sum = 0;
  for (const [key, value] of Object.entries(fields)) {
    if (indexedRe.test(key)) {
      foundIndexed = true;
      sum += toOptNumber(value) ?? 0;
    }
  }
  if (foundIndexed) return sum;
  return toOptNumber(fields[baseId]) ?? 0;
}

export class SweepTracker {
  passed = 0;
  failed = 0;
  negCaught = 0;
  negMissed = 0;
  violations: string[] = [];

  recordPass(): void {
    this.passed += 1;
  }

  recordFail(msg: string): void {
    this.failed += 1;
    this.violations.push(`FAIL: ${msg}`);
  }

  recordNeg(caught: boolean, msg: string): void {
    if (caught) {
      this.negCaught += 1;
    } else {
      this.negMissed += 1;
      this.violations.push(`NEG-MISSED: ${msg}`);
    }
  }

  finish(label: string): void {
    console.log(
      `\n[${label}] Sweep summary: ${this.passed} passed, ${this.failed} failed, ` +
        `negative tests: ${this.negCaught} caught, ${this.negMissed} missed`,
    );
    if (this.violations.length > 0) {
      console.error(`\n[${label}] Violations (${this.violations.length}):`);
      for (const violation of this.violations) {
        console.error(`  - ${violation}`);
      }
    }
    if (this.failed > 0 || this.negMissed > 0) {
      process.exit(1);
    }
  }
}
