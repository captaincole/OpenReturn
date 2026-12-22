import { agentUrl } from "@/lib/agentBase";
import { type ReturnAttachment } from "@/lib/attachments";
import { authHeaders } from "@/lib/auth";
import { type DeductionsView } from "@/lib/deductions";
import { type PriorYearState } from "@/lib/priorYear";

export type PlanItemStatus = "todo" | "doing" | "done";

export interface PlanItem {
  id: string;
  title: string;
  status: PlanItemStatus;
  note?: string;
}

/* Keep in sync by hand with EvaluatedFormSummary in cade/src/mastra/tools/core/caseState.ts. */
export interface FormSummary {
  formId: string;
  jurisdiction: string;
  displayName: string;
  title: string;
  mustFile:
    | { ok: true; value: boolean; rationale: string }
    | { ok: false; reason: string; missingDecisionKey: string | null };
  fieldCount: number;
  blockedFieldCount: number;
  unsupportedFieldCount: number;
  blockers: Array<{
    fieldId: string;
    reason: string;
    missingDecisionKey: string | null;
    missingFactKeys: string[] | null;
  }>;
}

export interface IncomeSoFar {
  wages: number;
  interest: number;
  dividends: number;
  capitalGains: number;
  other: number;
  total: number;
}

export interface CaseState {
  taxpayerFirstName: string | null;
  authEmail: string | null;
  /** REDACT_IDS is on: a file is read before Cade answers. Optional: an older Cade sends none. */
  redacting?: boolean;
  plan: PlanItem[];
  factCount: number;
  decisionCount: number;
  pendingDecisions: string[];
  pendingFacts: string[];
  forms: FormSummary[];
  /** null while anything is pending. A null field = the line is blank on the form. */
  money: {
    totalWages: number | null;
    federalAgi: number | null;
    federalTaxableIncome: number | null;
    federalTax: number | null;
    federalWithholding: number | null;
    federalRefund: number | null;
    federalAppliedToNextYear: number | null;
    federalOwed: number | null;
    stateTax: number | null;
    stateWithholding: number | null;
    stateRefund: number | null;
    stateAppliedToNextYear: number | null;
    stateOwed: number | null;
  } | null;
  /** A running total from the draft Form 1040, also while questions are open. Not final. */
  incomeSoFar: IncomeSoFar;
  /** The deductions conversation: its step, the comparison, the items and the records. */
  deductions: DeductionsView;
  /** Prior-year (2024) return workpaper and background ingest runs. */
  priorYear?: PriorYearState;
  /** Documents the return must include that are not forms. Optional: an older Cade sends none. */
  attachments?: ReturnAttachment[];
  documents: {
    form1040Url: string | null;
    form540Url: string | null;
    sidecarUrl: string | null;
  };
}

export class UnauthorizedError extends Error {
  constructor() {
    super("unauthorized");
    this.name = "UnauthorizedError";
  }
}

export async function fetchState(): Promise<CaseState> {
  const res = await fetch(agentUrl("/app/state"), { headers: await authHeaders() });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`State fetch failed: ${res.status}`);
  return res.json();
}

export interface CreatedFiling {
  filing: { id: string; taxYear: number; status: string };
  created: boolean;
}

export async function createFiling(taxYear: number): Promise<CreatedFiling> {
  const headers = await authHeaders();
  const res = await fetch(agentUrl("/app/filings"), {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ taxYear }),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Create filing failed (${res.status}): ${text}`);
  }
  return res.json();
}

export async function deleteFiling(filingId: string): Promise<void> {
  const res = await fetch(agentUrl(`/app/filings/${filingId}`), {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Delete filing failed (${res.status}): ${text}`);
  }
}

export async function startPriorYearIngest(
  documentId: string,
): Promise<{ runId: string; status: "running" }> {
  const headers = await authHeaders();
  const res = await fetch(agentUrl("/app/prior-year/ingest"), {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ documentId }),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    let message = `Could not start prior-year ingest (HTTP ${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      /* keep default */
    }
    throw new Error(message);
  }
  return res.json();
}
