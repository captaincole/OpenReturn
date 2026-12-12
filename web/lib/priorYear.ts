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

export interface PriorYearIncomeRow {
  line: string;
  label: string;
  amount: number;
}

export interface PriorYearActivitySignals {
  digitalAssets: boolean | null;
  foreignAccounts: boolean;
  householdEmployee: boolean;
  formsPresent: string[];
  suggestedTopics: string[];
}

export interface PriorYearRecurringSources {
  returnYear: number;
  w2Employers?: string[];
  interestPayers?: string[];
  dividendPayers?: string[];
  retirementPayers?: string[];
  childcareProviders?: string[];
  mortgageLenders?: string[];
  hasHouseholdEmployee?: boolean;
  hasForeignAccounts?: boolean;
  formsPresent?: string[];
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
  incomeBreakdown: PriorYearIncomeRow[];
  activitySignals: PriorYearActivitySignals;
  derivedFacts: DerivedPriorYearFact[];
  carryforwardCandidates: CarryforwardCandidate[];
  dependentsFromPriorYear: Array<{
    firstName?: string;
    lastName?: string;
    relationship?: string;
  }>;
  entityCarryovers: {
    k1s: Array<{ entityName: string; ein?: string }>;
    rentals: Array<{ description: string; address?: string }>;
    businesses: Array<{ name: string; principalBusiness?: string }>;
  };
  recurringSources: PriorYearRecurringSources | null;
  warnings: string[];
}

export interface PriorYearState {
  workpaper: PriorYearWorkpaper;
  runs: PriorYearIngestRun[];
}

const FORM_LABELS: Record<string, string> = {
  form_1040: "Form 1040",
  schedule_1: "Schedule 1",
  schedule_2: "Schedule 2",
  schedule_3: "Schedule 3",
  schedule_a: "Schedule A",
  schedule_b: "Schedule B",
  schedule_c: "Schedule C",
  schedule_d: "Schedule D",
  schedule_e: "Schedule E",
  schedule_h: "Schedule H",
  schedule_se: "Schedule SE",
  form_8949: "Form 8949",
  form_4562: "Form 4562",
  form_4952: "Form 4952",
  form_6251: "Form 6251",
  form_7203: "Form 7203",
  form_8582: "Form 8582",
  form_8606: "Form 8606",
  form_8801: "Form 8801",
  form_8829: "Form 8829",
  form_8995: "Form 8995",
  form_1116: "Form 1116",
  form_172: "Form 172",
  form_2441: "Form 2441",
  form_540: "CA Form 540",
  schedule_ca: "CA Schedule CA",
  schedule_d_ca: "CA Schedule D (540)",
  schedule_p_ca: "CA Schedule P (540)",
  ftb_3510: "FTB 3510",
  ftb_3526: "FTB 3526",
  ftb_3801: "FTB 3801",
  ftb_3805v: "FTB 3805V",
  ftb_3885a: "FTB 3885A",
  carryover_worksheet: "Carryover Worksheet",
  basis_worksheet: "Basis Worksheet",
  supporting_statement: "Supporting Statements",
};

export function formatFormCode(code: string): string {
  return (
    FORM_LABELS[code] ??
    code
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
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
