/*
 * Pure converter: turns vision-extracted prior-year form bundles into typed
 * `prior_year_return.*` TaxFact rows (cleaning empty strings/unknowns/nulls,
 * converting `{ line, amount }[]` arrays into line records, and citing
 * filename + pages in sourceNote). Every row writes straight into `tax_facts`.
 */

import {
  PRIOR_YEAR_RETURN_CATEGORY,
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearDependent,
  type PriorYearForm1040FactValue,
  type PriorYearPersonInfo,
} from "@openreturn/engine/facts";
import type { Scope } from "../../db/appDb";
import type { TaxFact } from "../../db/taxFacts";
import type { ExtractedGroupBundle } from "./extractors";
import type { TriBool } from "./schemas";
import {
  addCalifornia,
  addEntityCarryovers,
  addFederalAmt,
  addFederalOtherCarryovers,
  addRecurringSources,
} from "./toFactsSecondary";
import type { ExtractionGroup, ExtractionGroupKind } from "./triage";

export interface FactCollector {
  scope: Scope;
  filingTaxYear: number;
  filename: string;
  groups: readonly ExtractionGroup[];
  out: TaxFact[];
}

export const tri = (flag: TriBool): boolean | undefined =>
  flag === "yes" ? true : flag === "no" ? false : undefined;

export const str = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export const num = (value: number | null): number | undefined =>
  value === null ? undefined : value;

export function linesToRecord<Key extends string>(
  entries: ReadonlyArray<{ line: Key; amount: number }>,
): Partial<Record<Key, number>> | undefined {
  if (entries.length === 0) return undefined;
  const out: Partial<Record<Key, number>> = {};
  for (const entry of entries) out[entry.line] = entry.amount;
  return out;
}

export function cleanObj<Obj extends object>(obj: Obj): Partial<Obj> | undefined {
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(obj)) {
    if (entry !== undefined && entry !== null) out[key] = entry;
  }
  return Object.keys(out).length > 0 ? (out as Partial<Obj>) : undefined;
}

export function noteFor(ctx: FactCollector, kind: ExtractionGroupKind, label: string): string {
  const pages = ctx.groups.filter((group) => group.kind === kind).flatMap((group) => group.pages);
  const suffix = pages.length > 0 ? `pp. ${pages.join(", ")}` : "uploaded return";
  return `${label} — ${ctx.filename} (${suffix})`;
}

export function push(ctx: FactCollector, key: string, value: unknown, note: string): void {
  if (value === undefined) return;
  ctx.out.push({
    id: crypto.randomUUID(),
    userId: ctx.scope.userId,
    filingId: ctx.scope.filingId,
    taxYear: ctx.filingTaxYear,
    category: PRIOR_YEAR_RETURN_CATEGORY,
    key,
    value,
    sourceNote: note,
  });
}

function mapPerson(raw: {
  firstName: string;
  lastName: string;
  ssn: string;
  occupation: string;
  bornBeforeThreshold: TriBool;
  blind: TriBool;
}): PriorYearPersonInfo | undefined {
  return cleanObj({
    firstName: str(raw.firstName),
    lastName: str(raw.lastName),
    ssn: str(raw.ssn),
    occupation: str(raw.occupation),
    bornBeforeThreshold: tri(raw.bornBeforeThreshold),
    blind: tri(raw.blind),
  });
}

function mapDependents(
  list: ReadonlyArray<{
    firstName: string;
    lastName: string;
    ssn: string;
    relationship: string;
    childTaxCredit: TriBool;
    creditForOtherDependents: TriBool;
  }>,
): PriorYearDependent[] | undefined {
  const mapped = list
    .map((dep) =>
      cleanObj({
        firstName: str(dep.firstName),
        lastName: str(dep.lastName),
        ssn: str(dep.ssn),
        relationship: str(dep.relationship),
        childTaxCredit: tri(dep.childTaxCredit),
        creditForOtherDependents: tri(dep.creditForOtherDependents),
      }),
    )
    .filter((dep): dep is PriorYearDependent => dep !== undefined);
  return mapped.length > 0 ? mapped : undefined;
}

function addFederalCore(ctx: FactCollector, bundle: ExtractedGroupBundle): number {
  const core = bundle.federalCore;
  if (!core) return ctx.filingTaxYear - 1;
  const year = core.returnYear;
  const address = cleanObj({
    street: str(core.address.street),
    apt: str(core.address.apt),
    city: str(core.address.city),
    state: str(core.address.state),
    zip: str(core.address.zip),
  });
  const form1040 = cleanObj<PriorYearForm1040FactValue>({
    returnYear: year,
    filingStatus: core.filingStatus === "unknown" ? undefined : core.filingStatus,
    taxpayer: mapPerson(core.taxpayer),
    spouse: mapPerson(core.spouse),
    address,
    dependents: mapDependents(core.dependents),
    spouseItemizesSeparate: tri(core.spouseItemizesSeparate),
    digitalAssets: tri(core.digitalAssets),
    itemized: tri(core.itemized),
    filedForm2555: tri(core.filedForm2555),
    preparerName: str(core.preparerName),
    lines: linesToRecord(core.form1040Lines) ?? {},
  });
  push(
    ctx,
    PRIOR_YEAR_RETURN_KEYS.form1040,
    form1040,
    noteFor(ctx, "federal_core", `${year} Form 1040`),
  );
  addFederalCoreSchedules(ctx, year, core, bundle.federalSchedule1);
  return year;
}

function addFederalCoreSchedules(
  ctx: FactCollector,
  year: number,
  core: NonNullable<ExtractedGroupBundle["federalCore"]>,
  schedule1: ExtractedGroupBundle["federalSchedule1"],
): void {
  const sched1 = schedule1 ? linesToRecord(schedule1.schedule1Lines) : undefined;
  if (sched1) {
    push(
      ctx,
      PRIOR_YEAR_RETURN_KEYS.schedule1,
      { returnYear: year, ...sched1 },
      noteFor(ctx, "federal_schedule_1", `${year} Schedule 1`),
    );
  }
  const entries: Array<[string, string, Array<{ line: string; amount: number }> | undefined]> = [
    [PRIOR_YEAR_RETURN_KEYS.schedule2, `${year} Schedule 2`, core.schedule2Lines],
    [PRIOR_YEAR_RETURN_KEYS.schedule3, `${year} Schedule 3`, core.schedule3Lines],
  ];
  for (const [key, label, rawLines] of entries) {
    const rec = rawLines ? linesToRecord(rawLines) : undefined;
    if (rec) push(ctx, key, { returnYear: year, ...rec }, noteFor(ctx, "federal_core", label));
  }
}

function addFederalItemized(ctx: FactCollector, year: number, bundle: ExtractedGroupBundle): void {
  const item = bundle.federalItemized;
  if (!item) return;
  const note = noteFor(ctx, "federal_itemized", `${year} Schedule A`);
  const schedALines = linesToRecord(item.scheduleALines);
  if (item.hasScheduleA && schedALines) {
    const val = cleanObj({
      returnYear: year,
      electedGeneralSalesTax: tri(item.electedGeneralSalesTax),
      ...schedALines,
    });
    push(ctx, PRIOR_YEAR_RETURN_KEYS.scheduleA, val, note);
  }
  if (item.form4952Line7 && item.form4952Line7 > 0) {
    push(
      ctx,
      PRIOR_YEAR_RETURN_KEYS.form4952,
      { returnYear: year, line7: item.form4952Line7 },
      note,
    );
  }
  if (item.charitableCarryoverTotal && item.charitableCarryoverTotal > 0) {
    const val = cleanObj({
      returnYear: year,
      totalCarryover: item.charitableCarryoverTotal,
      fromForm8283Gift: tri(item.charitableCarryoverFromForm8283),
    });
    push(ctx, PRIOR_YEAR_RETURN_KEYS.charitableCarryover, val, note);
  }
}

function addFederalCapGains(ctx: FactCollector, year: number, bundle: ExtractedGroupBundle): void {
  const cap = bundle.federalCapitalGains;
  if (!cap) return;
  const schedD = cap.hasScheduleD ? linesToRecord(cap.scheduleDLines) : undefined;
  const printed = cleanObj({
    shortTerm: num(cap.printedShortTermCarryover),
    longTerm: num(cap.printedLongTermCarryover),
  });
  if (!schedD && !printed) return;
  const val = { returnYear: year, ...schedD, ...(printed ? { printedCarryover: printed } : {}) };
  push(
    ctx,
    PRIOR_YEAR_RETURN_KEYS.scheduleD,
    val,
    noteFor(ctx, "federal_capital_gains", `${year} Schedule D`),
  );
}

export function buildPriorYearTaxFacts(
  scope: Scope,
  filingTaxYear: number,
  filename: string,
  bundle: ExtractedGroupBundle,
  groups: readonly ExtractionGroup[],
  formsDetected: readonly string[],
): TaxFact[] {
  const ctx: FactCollector = { scope, filingTaxYear, filename, groups, out: [] };
  const year = addFederalCore(ctx, bundle);
  addFederalItemized(ctx, year, bundle);
  addFederalCapGains(ctx, year, bundle);
  addFederalAmt(ctx, year, bundle);
  addFederalOtherCarryovers(ctx, year, bundle);
  addEntityCarryovers(ctx, year, bundle);
  addRecurringSources(ctx, year, bundle, formsDetected);
  addCalifornia(ctx, bundle);
  return ctx.out;
}
