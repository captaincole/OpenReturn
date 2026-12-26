import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  StoredDecisionRow,
} from "../core/filingStore";
import type { PlanItem } from "../core/memory";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { NavSection } from "./App";
import { DecisionInspector } from "./inspector/DecisionInspector";
import { FormInspector } from "./inspector/FormInspector";
import { ReturnInspector } from "./inspector/ReturnInspector";
import { useDecisionReview } from "./inspector/useDecisionReview";

/** Each <aside> stays in this component: React then keeps one element, with its scroll position. */
export function InspectorPane(props: {
  section: NavSection;
  store: FilingStore;
  filing: FilingRecord | null;
  summary: EngineEvaluationSummary | null;
  plan: PlanItem[];
  openQuestions: OpenQuestionRecord[];
  decisions: StoredDecisionRow[];
  selectedDecisionId: string | null;
  selectedFormId: string;
  /** Canon has a judge model and the reference library. */
  canonReady: boolean;
  onOpenLaw: (blockId: string) => void;
  onMutated: () => Promise<void>;
}) {
  const {
    section,
    store,
    filing,
    summary,
    plan,
    openQuestions,
    decisions,
    selectedDecisionId,
    selectedFormId,
    canonReady,
    onOpenLaw,
    onMutated,
  } = props;

  const selectedDecision =
    decisions.find((decision) => decision.id === selectedDecisionId) ?? decisions[0] ?? null;
  const { reviewRuns, reviewing, triggerCanonReview } = useDecisionReview(
    store,
    filing,
    selectedDecision,
    onMutated,
  );

  if (section === "ledger" && selectedDecision) {
    return (
      <aside
        className="flex w-88 shrink-0 flex-col overflow-y-auto border-l p-5"
        style={{ background: "var(--bg-inspector)" }}
      >
        <DecisionInspector
          decision={selectedDecision}
          reviewRuns={reviewRuns}
          reviewing={reviewing}
          canonReady={canonReady}
          onReview={() => void triggerCanonReview()}
          onOpenLaw={onOpenLaw}
        />
      </aside>
    );
  }

  if (section === "forms") {
    const form = summary?.forms.find((form) => form.formId === selectedFormId);
    return (
      <aside
        className="flex w-88 shrink-0 flex-col overflow-y-auto border-l p-5"
        style={{ background: "var(--bg-inspector)" }}
      >
        <FormInspector form={form} />
      </aside>
    );
  }

  return (
    <aside
      className="flex w-84 shrink-0 flex-col gap-6 overflow-y-auto border-l p-5"
      style={{ background: "var(--bg-inspector)" }}
    >
      <ReturnInspector summary={summary} plan={plan} openQuestions={openQuestions} />
    </aside>
  );
}
