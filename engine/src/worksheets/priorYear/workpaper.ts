/*
 * Consolidated Prior-Year Workpaper: a pure derived view over EvaluatedScenario
 * (same pattern as deductionsView and incomeSoFar) that gives Cade and the UI a
 * clean summary of what was pulled from last year's return:
 *   1. Ingested 2024 forms & headline numbers
 *   2. Derived 2025 facts currently feeding the 2025 engine
 *   3. Mutable carryforward candidates (filing status, address, occupation,
 *      dependents) with automatic 2024-vs-2025 diff status
 *   4. Pending entity-scoped carryovers (K-1s, rentals, Schedule C businesses)
 *   5. Recurring 2024 payers/activities for the 2025 intake checklist
 *   6. Cross-check warnings
 */

import {
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearBusinessCarryover,
  type PriorYearDependent,
  type PriorYearEntityCarryoversFactValue,
  type PriorYearForm1040FactValue,
  type PriorYearForm540FactValue,
  type PriorYearK1Carryover,
  type PriorYearRecurringSourcesFactValue,
  type PriorYearRentalCarryover,
  type TaxFactRow,
} from "../../facts/index.js";
import type { FilingInfo } from "../../filingInfo.js";
import { resolvePriorYearFacts, type DerivedPriorYearFact } from "./resolvePriorYearFacts.js";

export type CarryforwardStatus = "unconfirmed" | "matches_current" | "changed_in_current";

export interface CarryforwardCandidate {
  field: string;
  label: string;
  priorValue: string;
  currentValue: string | null;
  status: CarryforwardStatus;
}

export interface PriorYearWorkpaper {
  hasPriorYearReturn: boolean;
  returnYear: number | null;
  jurisdictions: Array<"federal" | "CA">;
  formsIngested: Array<{ key: string; sourceNote: string | null }>;
  headline: {
    federalAgi: number | null;
    federalTotalTax: number | null;
    federalOverpaymentApplied: number | null;
    federalItemized: boolean | null;
    caAgi: number | null;
    caTotalTax: number | null;
    caOverpaymentApplied: number | null;
  };
  derivedFacts: DerivedPriorYearFact[];
  carryforwardCandidates: CarryforwardCandidate[];
  dependentsFromPriorYear: PriorYearDependent[];
  entityCarryovers: {
    k1s: PriorYearK1Carryover[];
    rentals: PriorYearRentalCarryover[];
    businesses: PriorYearBusinessCarryover[];
  };
  recurringSources: PriorYearRecurringSourcesFactValue | null;
  warnings: string[];
}

function formatAddress(address: PriorYearForm1040FactValue["address"]): string | null {
  if (!address) return null;
  const parts = [address.street, address.apt, address.city, address.state, address.zip].filter(
    (part): part is string => Boolean(part && part.trim()),
  );
  return parts.length > 0 ? parts.join(", ") : null;
}

function currentAddressFromInfo(filingInfo: FilingInfo): string | null {
  const parts = [
    filingInfo.homeAddressLine1,
    filingInfo.homeAddressApt,
    filingInfo.homeAddressCity,
    filingInfo.homeAddressState,
    filingInfo.homeAddressZip,
  ].filter((part): part is string => Boolean(part && part.trim()));
  return parts.length > 0 ? parts.join(", ") : null;
}

function compareText(
  field: string,
  label: string,
  priorValue: string | null | undefined,
  currentValue: string | null | undefined,
): CarryforwardCandidate | null {
  if (!priorValue) return null;
  const normalizedPrior = priorValue.trim().toLowerCase();
  const current = currentValue?.trim() || null;
  if (!current) {
    return { field, label, priorValue, currentValue: null, status: "unconfirmed" };
  }
  const status: CarryforwardStatus =
    current.toLowerCase() === normalizedPrior ? "matches_current" : "changed_in_current";
  return { field, label, priorValue, currentValue: current, status };
}

function buildCandidates(
  form1040: PriorYearForm1040FactValue | undefined,
  filingInfo: FilingInfo,
): CarryforwardCandidate[] {
  if (!form1040) return [];
  const raw = [
    compareText("filing_status", "Filing status", form1040.filingStatus, filingInfo.filingStatus),
    compareText(
      "address",
      "Home address",
      formatAddress(form1040.address),
      currentAddressFromInfo(filingInfo),
    ),
    compareText(
      "taxpayer_occupation",
      "Taxpayer occupation",
      form1040.taxpayer?.occupation,
      filingInfo.taxpayerOccupation,
    ),
    compareText(
      "spouse_occupation",
      "Spouse occupation",
      form1040.spouse?.occupation,
      filingInfo.spouseOccupation,
    ),
  ];
  return raw.filter((item): item is CarryforwardCandidate => item !== null);
}

export function priorYearWorkpaper(scenario: {
  facts: readonly TaxFactRow[];
  filingInfo: FilingInfo;
}): PriorYearWorkpaper {
  const priorRows = scenario.facts.filter((fact) => fact.key.startsWith("prior_year_return."));
  const byKey = new Map<string, TaxFactRow>(priorRows.map((fact) => [fact.key, fact]));
  const form1040 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form1040)?.value as
    PriorYearForm1040FactValue | undefined;
  const form540 = byKey.get(PRIOR_YEAR_RETURN_KEYS.form540)?.value as
    PriorYearForm540FactValue | undefined;
  const entities = byKey.get(PRIOR_YEAR_RETURN_KEYS.entityCarryovers)?.value as
    PriorYearEntityCarryoversFactValue | undefined;
  const recurring = (byKey.get(PRIOR_YEAR_RETURN_KEYS.recurringSources)?.value ??
    null) as PriorYearRecurringSourcesFactValue | null;

  const resolved = resolvePriorYearFacts([...scenario.facts]);
  const jurisdictions: Array<"federal" | "CA"> = [];
  if (form1040) jurisdictions.push("federal");
  if (form540) jurisdictions.push("CA");

  return {
    hasPriorYearReturn: priorRows.length > 0,
    returnYear: form1040?.returnYear ?? form540?.returnYear ?? null,
    jurisdictions,
    formsIngested: priorRows.map((row) => ({ key: row.key, sourceNote: row.sourceNote })),
    headline: {
      federalAgi: form1040?.lines.line11 ?? null,
      federalTotalTax: form1040?.lines.line24 ?? null,
      federalOverpaymentApplied: form1040?.lines.line36 ?? null,
      federalItemized: form1040?.itemized ?? null,
      caAgi: form540?.lines.line17 ?? null,
      caTotalTax: form540?.lines.line64 ?? null,
      caOverpaymentApplied: form540?.lines.line98 ?? null,
    },
    derivedFacts: resolved.derived,
    carryforwardCandidates: buildCandidates(form1040, scenario.filingInfo),
    dependentsFromPriorYear: form1040?.dependents ?? [],
    entityCarryovers: {
      k1s: entities?.k1s ?? [],
      rentals: entities?.rentals ?? [],
      businesses: entities?.businesses ?? [],
    },
    recurringSources: recurring,
    warnings: resolved.warnings,
  };
}
