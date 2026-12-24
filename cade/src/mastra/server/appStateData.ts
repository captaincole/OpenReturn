import type { PlanItem } from "../agents/cade.workingMemory";
import { resolveOwnerFilingForYear } from "../db/filings";
import { listPriorYearRuns } from "../db/priorYearIngestRuns";
import { listDocuments, uploadsById, type UserDocumentRow } from "../db/userDocuments";
import { deductionsView } from "../deductions/state";
import { loadAndEvaluateScenario } from "../loadScenario";
import { redactIds } from "../models";
import { attachedDocumentIds, attachmentForWeb } from "../tools/core/attachments";
import { buildCaseStateForScenario } from "../tools/core/caseState";
import { incomeSoFar } from "../tools/core/incomeSoFar";
import { workpaperOf } from "../workflows/ingestPriorReturn/workpaper";
import { DEMO_TAX_YEAR } from "./demoSession";

/*
 * Everything a return page shows, for one user's filing: the web app reads it
 * from /app/state (routes/appState.ts), and the desktop app calls it directly.
 * The plan comes from the caller: each keeps Cade's working memory its own way.
 */
export async function buildAppState(userId: string, authEmail: string | null, plan: PlanItem[]) {
  const filing = await resolveOwnerFilingForYear(userId, DEMO_TAX_YEAR);
  const scope = { userId, filingId: filing.id };
  /* One evaluation serves the return's state and the deductions conversation's. */
  const [scenario, drafts, priorYearRuns] = await Promise.all([
    loadAndEvaluateScenario(scope, { id: filing.id, taxYear: filing.taxYear }, authEmail),
    listDocuments(scope, { category: "drafts", taxYear: DEMO_TAX_YEAR }),
    listPriorYearRuns(scope, 5),
  ]);
  const caseState = buildCaseStateForScenario(scenario);
  /* The file name of each attached upload; scoped, so another filing's id shows as waiting. */
  const uploads = await uploadsById(scope, attachedDocumentIds(scenario.attachments));

  /* listDocuments returns newest first, so the first draft seen per formId is the latest. */
  const latestByForm = new Map<string, UserDocumentRow>();
  for (const draft of drafts) {
    const formId = (draft.metadata as { formId?: string } | null)?.formId;
    if (formId && !latestByForm.has(formId)) latestByForm.set(formId, draft);
  }
  const urlFor = (formId: string) => {
    const latest = latestByForm.get(formId);
    return latest ? `/documents/${latest.id}` : null;
  };

  return {
    taxpayerFirstName: caseState.filingInfo.taxpayerFirstName ?? null,
    authEmail: caseState.authEmail,
    redacting: redactIds(),
    plan,
    factCount: caseState.factCount,
    decisionCount: caseState.decisionRows.length,
    pendingDecisions: caseState.pendingDecisions,
    pendingFacts: caseState.pendingFacts,
    forms: caseState.summaries,
    money: caseState.money,
    incomeSoFar: incomeSoFar(scenario),
    deductions: deductionsView(scenario),
    priorYear: {
      workpaper: workpaperOf(scenario, priorYearRuns),
      runs: priorYearRuns,
    },
    attachments: scenario.attachments.map((attachment) => attachmentForWeb(attachment, uploads)),
    documents: {
      form1040Url: urlFor("1040"),
      form540Url: urlFor("540"),
      sidecarUrl: urlFor("sidecar"),
    },
  };
}

export type AppState = Awaited<ReturnType<typeof buildAppState>>;
