/* The panel on the right: the selected decision, the open form, or the state of the return. */
import type { OpenQuestionRecord, ReviewRunRecord, StoredDecisionRow } from "../core/filingStore";
import type { PlanItem } from "../core/memory";
import { displayPlan } from "../core/readHere";
import type { AppModel } from "../core/state/appModel";
import type { ConversationState } from "../core/state/conversations";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import type { EngineEvaluationSummary, SerializedFormSummary } from "../engine/engineClient";
import type { Navigation } from "./navigation";
import type { ViewModel } from "./viewModel";

export type InspectorState =
  | {
      kind: "decision";
      decision: StoredDecisionRow;
      /** The log of its last review. */
      steps: ReviewRunRecord["steps"];
      reviewing: boolean;
      canReview: boolean;
    }
  | { kind: "form"; form: SerializedFormSummary | undefined }
  | {
      kind: "return";
      summary: EngineEvaluationSummary | null;
      /** Cade's plan in the conversation on the screen; elsewhere, in the return's. */
      plan: PlanItem[];
      openQuestions: OpenQuestionRecord[];
    };

export interface InspectorActions {
  review(): void;
  openLaw(blockId: string): void;
}

const NO_RUNS: Readable<ReviewRunRecord[]> = new StateCell<ReviewRunRecord[]>([]);
const NO_CONVERSATION: Readable<ConversationState> = new StateCell<ConversationState>({
  messages: [],
  plan: [],
  busy: false,
  problem: null,
  show: (text) => text,
});

/* The decision that the person selected, or the newest one. */
function selectedDecision({ returnList, returns }: AppModel, nav: Navigation) {
  const saved = following(returnList.state, ({ open }) => returns.of(open));
  return derived(
    [saved, nav.selectedDecision],
    ({ decisions }, id) => decisions.find((one) => one.id === id) ?? decisions[0] ?? null,
  );
}

function shownPlan({ returnList, conversations }: AppModel, nav: Navigation) {
  const place = derived([returnList.state, nav.section], ({ open }, section) => ({
    open,
    conversation: section === "deductions" ? ("deductions" as const) : ("return" as const),
  }));
  const thread = following(place, ({ open, conversation }) =>
    open ? conversations.of(open, conversation) : NO_CONVERSATION,
  );
  const plan = derived([thread], (said) => said.plan);
  const show = derived([thread], (said) => said.show);
  return derived([plan, show], displayPlan);
}

export function inspector(
  model: AppModel,
  nav: Navigation,
): ViewModel<InspectorState, InspectorActions> {
  const { returnList, returns, reviews, connection } = model;
  const saved = following(returnList.state, ({ open }) => returns.of(open));
  const selected = selectedDecision(model, nav);
  const runs = following(selected, (decision) => (decision ? reviews.of(decision.id) : NO_RUNS));

  const state = derived(
    [
      nav.section,
      saved,
      selected,
      runs,
      reviews.asked,
      nav.selectedForm,
      connection,
      shownPlan(model, nav),
    ],
    (section, { summary, openQuestions }, decision, log, asked, formId, { canonReady }, plan) => {
      if (section === "ledger" && decision) {
        const reviewing = asked.has(decision.id);
        const canReview = canonReady && !reviewing && decision.verdict !== "pending";
        const steps = log[0]?.steps ?? [];
        return { kind: "decision", decision, steps, reviewing, canReview } as const;
      }
      if (section === "forms") {
        const form = summary?.forms.find((one) => one.formId === formId);
        return { kind: "form", form } as const;
      }
      const waiting = openQuestions.filter((question) => question.status === "open");
      return { kind: "return", summary, plan, openQuestions: waiting } as const;
    },
  );

  return {
    state,
    actions: {
      review() {
        const { open } = returnList.state.get();
        const decision = selected.get();
        if (open && decision) void reviews.request(open, decision.id);
      },
      openLaw: (blockId) => nav.openLaw("ledger", blockId),
    },
  };
}
