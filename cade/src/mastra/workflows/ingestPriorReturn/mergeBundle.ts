/* Merge helpers for multi-chunk extraction groups (never overwrite an earlier chunk). */

import type { z } from "zod";
import type {
  californiaCoreExtractSchema,
  federalAmtCarryoversExtractSchema,
  federalCapitalGainsExtractSchema,
  federalCoreExtractSchema,
  federalEntitiesExtractSchema,
  federalItemizedExtractSchema,
  federalSchedule1ExtractSchema,
  TriBool,
} from "./schemas";
import type { ExtractionGroupKind } from "./triage";

export type FederalCoreData = z.infer<typeof federalCoreExtractSchema>;
export type FederalSchedule1Data = z.infer<typeof federalSchedule1ExtractSchema>;
export type FederalItemizedData = z.infer<typeof federalItemizedExtractSchema>;
export type FederalCapGainsData = z.infer<typeof federalCapitalGainsExtractSchema>;
export type FederalAmtData = z.infer<typeof federalAmtCarryoversExtractSchema>;
export type FederalEntitiesData = z.infer<typeof federalEntitiesExtractSchema>;
export type CaliforniaCoreData = z.infer<typeof californiaCoreExtractSchema>;

export interface ExtractedGroupBundle {
  federalCore?: FederalCoreData;
  federalSchedule1?: FederalSchedule1Data;
  federalItemized?: FederalItemizedData;
  federalCapitalGains?: FederalCapGainsData;
  federalAmtCarryovers?: FederalAmtData;
  federalEntities: FederalEntitiesData[];
  californiaCore?: CaliforniaCoreData;
  tokens: { input: number; output: number };
}

const pickStr = (prev: string, next: string): string => (prev.trim() ? prev : next);
const pickTri = (prev: TriBool, next: TriBool): TriBool => (prev !== "unknown" ? prev : next);
const pickNum = (prev: number | null, next: number | null): number | null => prev ?? next;

function mergeLines<Key extends string>(
  prev: ReadonlyArray<{ line: Key; amount: number }>,
  next: ReadonlyArray<{ line: Key; amount: number }>,
): Array<{ line: Key; amount: number }> {
  const byLine = new Map<Key, number>();
  for (const item of prev) byLine.set(item.line, item.amount);
  for (const item of next) if (!byLine.has(item.line)) byLine.set(item.line, item.amount);
  return Array.from(byLine, ([line, amount]) => ({ line, amount }));
}

function mergePerson(prev: FederalCoreData["taxpayer"], next: FederalCoreData["taxpayer"]) {
  return {
    firstName: pickStr(prev.firstName, next.firstName),
    lastName: pickStr(prev.lastName, next.lastName),
    ssn: pickStr(prev.ssn, next.ssn),
    occupation: pickStr(prev.occupation, next.occupation),
    bornBeforeThreshold: pickTri(prev.bornBeforeThreshold, next.bornBeforeThreshold),
    blind: pickTri(prev.blind, next.blind),
  };
}

function mergeFederalCore(
  prev: FederalCoreData | undefined,
  next: FederalCoreData,
): FederalCoreData {
  if (!prev) return next;
  return {
    returnYear: prev.returnYear || next.returnYear,
    filingStatus: prev.filingStatus !== "unknown" ? prev.filingStatus : next.filingStatus,
    taxpayer: mergePerson(prev.taxpayer, next.taxpayer),
    spouse: mergePerson(prev.spouse, next.spouse),
    address: {
      street: pickStr(prev.address.street, next.address.street),
      apt: pickStr(prev.address.apt, next.address.apt),
      city: pickStr(prev.address.city, next.address.city),
      state: pickStr(prev.address.state, next.address.state),
      zip: pickStr(prev.address.zip, next.address.zip),
    },
    dependents: prev.dependents.length > 0 ? prev.dependents : next.dependents,
    spouseItemizesSeparate: pickTri(prev.spouseItemizesSeparate, next.spouseItemizesSeparate),
    digitalAssets: pickTri(prev.digitalAssets, next.digitalAssets),
    itemized: pickTri(prev.itemized, next.itemized),
    filedForm2555: pickTri(prev.filedForm2555, next.filedForm2555),
    preparerName: pickStr(prev.preparerName, next.preparerName),
    form1040Lines: mergeLines(prev.form1040Lines, next.form1040Lines),
    schedule2Lines: mergeLines(prev.schedule2Lines, next.schedule2Lines),
    schedule3Lines: mergeLines(prev.schedule3Lines, next.schedule3Lines),
  };
}

function mergeItemized(
  prev: FederalItemizedData | undefined,
  next: FederalItemizedData,
): FederalItemizedData {
  if (!prev) return next;
  return {
    hasScheduleA: prev.hasScheduleA || next.hasScheduleA,
    electedGeneralSalesTax: pickTri(prev.electedGeneralSalesTax, next.electedGeneralSalesTax),
    scheduleALines: mergeLines(prev.scheduleALines, next.scheduleALines),
    form4952Line7: pickNum(prev.form4952Line7, next.form4952Line7),
    charitableCarryoverTotal: pickNum(prev.charitableCarryoverTotal, next.charitableCarryoverTotal),
    charitableCarryoverFromForm8283: pickTri(
      prev.charitableCarryoverFromForm8283,
      next.charitableCarryoverFromForm8283,
    ),
  };
}

function mergeAmt(prev: FederalAmtData | undefined, next: FederalAmtData): FederalAmtData {
  if (!prev) return next;
  return {
    hasForm6251: prev.hasForm6251 || next.hasForm6251,
    form6251Lines: mergeLines(prev.form6251Lines, next.form6251Lines),
    form8801Line26: pickNum(prev.form8801Line26, next.form8801Line26),
    form8606: [...prev.form8606, ...next.form8606],
    form8995Kind: prev.form8995Kind !== "none" ? prev.form8995Kind : next.form8995Kind,
    qbiLossCarryforward: pickNum(prev.qbiLossCarryforward, next.qbiLossCarryforward),
    reitPtpLossCarryforward: pickNum(prev.reitPtpLossCarryforward, next.reitPtpLossCarryforward),
    foreignTaxPassiveCarryover: pickNum(
      prev.foreignTaxPassiveCarryover,
      next.foreignTaxPassiveCarryover,
    ),
    foreignTaxGeneralCarryover: pickNum(
      prev.foreignTaxGeneralCarryover,
      next.foreignTaxGeneralCarryover,
    ),
    nolCarryovers: [...prev.nolCarryovers, ...next.nolCarryovers],
  };
}

function mergeCalifornia(
  prev: CaliforniaCoreData | undefined,
  next: CaliforniaCoreData,
): CaliforniaCoreData {
  if (!prev) return next;
  return {
    returnYear: prev.returnYear || next.returnYear,
    returnForm: prev.returnForm,
    filingStatus: prev.filingStatus !== "unknown" ? prev.filingStatus : next.filingStatus,
    form540Lines: mergeLines(prev.form540Lines, next.form540Lines),
    caCapitalLossCarryover: pickNum(prev.caCapitalLossCarryover, next.caCapitalLossCarryover),
    ftb3526Line7: pickNum(prev.ftb3526Line7, next.ftb3526Line7),
    caAmt: pickNum(prev.caAmt, next.caAmt),
    caAmtCreditCarryover: pickNum(prev.caAmtCreditCarryover, next.caAmtCreditCarryover),
    ftb3805vCarryovers: [...prev.ftb3805vCarryovers, ...next.ftb3805vCarryovers],
  };
}

export function mergeIntoBundle(
  bundle: ExtractedGroupBundle,
  kind: ExtractionGroupKind,
  data: unknown,
): void {
  if (kind === "federal_core") {
    bundle.federalCore = mergeFederalCore(bundle.federalCore, data as FederalCoreData);
  } else if (kind === "federal_schedule_1") {
    const next = data as FederalSchedule1Data;
    const prev = bundle.federalSchedule1;
    bundle.federalSchedule1 = prev
      ? { schedule1Lines: mergeLines(prev.schedule1Lines, next.schedule1Lines) }
      : next;
  } else if (kind === "federal_itemized") {
    bundle.federalItemized = mergeItemized(bundle.federalItemized, data as FederalItemizedData);
  } else if (kind === "federal_capital_gains") {
    const next = data as FederalCapGainsData;
    const prev = bundle.federalCapitalGains;
    bundle.federalCapitalGains = prev
      ? {
          hasScheduleD: prev.hasScheduleD || next.hasScheduleD,
          scheduleDLines: mergeLines(prev.scheduleDLines, next.scheduleDLines),
          printedShortTermCarryover: pickNum(
            prev.printedShortTermCarryover,
            next.printedShortTermCarryover,
          ),
          printedLongTermCarryover: pickNum(
            prev.printedLongTermCarryover,
            next.printedLongTermCarryover,
          ),
        }
      : next;
  } else if (kind === "federal_amt_carryovers") {
    bundle.federalAmtCarryovers = mergeAmt(bundle.federalAmtCarryovers, data as FederalAmtData);
  } else if (kind === "federal_entities") {
    bundle.federalEntities.push(data as FederalEntitiesData);
  } else if (kind === "california_core") {
    bundle.californiaCore = mergeCalifornia(bundle.californiaCore, data as CaliforniaCoreData);
  }
}
