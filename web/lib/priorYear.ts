/*
 * Client types and helpers for background prior-year return ingestion and the
 * consolidated prior-year workpaper. Keep in sync by hand with:
 *   - engine/src/worksheets/priorYear/workpaper.ts
 *   - cade/src/mastra/db/priorYearIngestRuns.ts
 */

export type PriorYearRunStatus = "running" | "completed" | "failed";
export type PriorYearRunStage = "inspecting" | "triaging" | "extracting" | "saving";

export interface PriorYearIngestRun {
  id: string;
  documentId: string;
  filename: string;
  status: PriorYearRunStatus;
  stage: PriorYearRunStage | null;
  pageCount: number | null;
  pagesTriaged: number | null;
  groupsTotal: number | null;
  groupsCompleted: number | null;
  formsDetected: string[];
  factsWritten: string[];
  warnings: string[];
  error: string | null;
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
}

export type CarryforwardStatus = "unconfirmed" | "matches_current" | "changed_in_current";

export interface CarryforwardCandidate {
  field: string;
  label: string;
  priorValue: string;
  currentValue: string | null;
  status: CarryforwardStatus;
}

export interface DerivedPriorYearFact {
  key: string;
  value: unknown;
  sourceNote: string;
  overriddenByCurrentYear: boolean;
}

export interface PriorYearRecurringSources {
  employers?: string[];
  interestPayers?: string[];
  dividendPayers?: string[];
  brokers?: string[];
  k1Entities?: string[];
  rentalProperties?: string[];
  businesses?: string[];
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
  dependentsFromPriorYear: Array<{
    firstName: string;
    lastName: string;
    relationship?: string;
  }>;
  entityCarryovers: {
    k1s: Array<{ entityName: string; ein?: string }>;
    rentals: Array<{ propertyAddress: string }>;
    businesses: Array<{ businessName: string }>;
  };
  recurringSources: PriorYearRecurringSources | null;
  warnings: string[];
}

export interface PriorYearState {
  workpaper: PriorYearWorkpaper;
  runs: PriorYearIngestRun[];
}

export function stageLabel(run: PriorYearIngestRun): string {
  if (run.stage === "inspecting") return "Inspecting PDF…";
  if (run.stage === "triaging") {
    if (run.pageCount && run.pagesTriaged !== null) {
      return `Scanning pages (${run.pagesTriaged} / ${run.pageCount})…`;
    }
    return "Scanning pages…";
  }
  if (run.stage === "extracting") {
    if (run.groupsTotal && run.groupsCompleted !== null) {
      return `Reading forms (${run.groupsCompleted} / ${run.groupsTotal})…`;
    }
    return "Reading forms…";
  }
  if (run.stage === "saving") return "Saving prior-year facts…";
  return "Processing return…";
}
