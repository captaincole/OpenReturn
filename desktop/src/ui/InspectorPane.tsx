import type { AppModel } from "../core/state/appModel";
import { inspector } from "../viewModels/inspector";
import type { Navigation } from "../viewModels/navigation";
import { DecisionInspector } from "./inspector/DecisionInspector";
import { FormInspector } from "./inspector/FormInspector";
import { ReturnInspector } from "./inspector/ReturnInspector";
import { useViewModel } from "./useViewModel";

export function InspectorPane(props: { model: AppModel; nav: Navigation }) {
  const [state, actions] = useViewModel(() => inspector(props.model, props.nav));
  const width = state.kind === "return" ? "w-84 gap-6" : "w-88";
  return (
    <aside
      className={`flex ${width} shrink-0 flex-col overflow-y-auto border-l p-5`}
      style={{ background: "var(--bg-inspector)" }}
    >
      {state.kind === "decision" && (
        <DecisionInspector shown={state} onReview={actions.review} onOpenLaw={actions.openLaw} />
      )}
      {state.kind === "form" && <FormInspector form={state.form} />}
      {state.kind === "return" && <ReturnInspector shown={state} />}
    </aside>
  );
}
