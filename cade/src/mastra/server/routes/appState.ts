import { MASTRA_RESOURCE_ID_KEY } from "@mastra/core/request-context";
import { registerApiRoute } from "@mastra/core/server";
import { cade } from "../../agents/cade";
import { cadeWorkingMemorySchema, type PlanItem } from "../../agents/cade.workingMemory";
import { resolveOwnerFilingForYear } from "../../db/filings";
import { listPriorYearRuns } from "../../db/priorYearIngestRuns";
import { listDocuments, uploadsById, type UserDocumentRow } from "../../db/userDocuments";
import { deductionsView } from "../../deductions/state";
import { loadAndEvaluateScenario } from "../../loadScenario";
import { redactIds } from "../../models";
import { mainThreadId } from "../../threads";
import { attachedDocumentIds, attachmentForWeb } from "../../tools/core/attachments";
import { buildCaseStateForScenario } from "../../tools/core/caseState";
import { incomeSoFar } from "../../tools/core/incomeSoFar";
import { workpaperOf } from "../../workflows/ingestPriorReturn/workpaper";
import { DEMO_TAX_YEAR } from "../demoSession";
import { REQUEST_CONTEXT_KEYS } from "../requestContext";

async function readCadePlan(threadId: string): Promise<PlanItem[]> {
  /* A missing or malformed plan must never take down the whole /app/state response. */
  try {
    const memory = await cade.getMemory();
    if (!memory) return [];
    const raw = await memory.getWorkingMemory({ threadId });
    if (!raw) return [];
    const parsed = cadeWorkingMemorySchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.plan ?? [];
  } catch {
    return [];
  }
}

export const appStateRoute = registerApiRoute("/app/state", {
  method: "GET",
  handler: async (ctx) => {
    const requestContext = ctx.get("requestContext");
    const userId = requestContext?.get(MASTRA_RESOURCE_ID_KEY) as string | undefined;
    const authEmail =
      (requestContext?.get(REQUEST_CONTEXT_KEYS.userEmail) as string | undefined) ?? null;
    if (!userId) return ctx.json({ error: "unauthorized" }, 401);

    const filing = await resolveOwnerFilingForYear(userId, DEMO_TAX_YEAR);
    const scope = { userId, filingId: filing.id };
    /* One evaluation serves the return's state and the deductions conversation's. */
    const [scenario, plan, drafts, priorYearRuns] = await Promise.all([
      loadAndEvaluateScenario(scope, { id: filing.id, taxYear: filing.taxYear }, authEmail),
      readCadePlan(mainThreadId(userId, DEMO_TAX_YEAR)),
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

    return ctx.json({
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
    });
  },
});
