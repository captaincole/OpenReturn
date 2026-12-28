import type { AppModel } from "../core/state/appModel";
import type { StateCell } from "../core/state/readable";
import { askScreen } from "../viewModels/askScreen";
import { AskIntro, EarlierQuestions } from "./ask/AskStart";
import { QuestionForm } from "./ask/QuestionForm";
import { QuestionProgress } from "./ask/QuestionProgress";
import { AskAnswer } from "./AskAnswer";
import { IconPlus } from "./Icons";
import { useViewModel } from "./useViewModel";

function ThreadHeader({ onStartNew }: { onStartNew: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        onClick={onStartNew}
        className="text-[13.5px] hover:underline"
        style={{ color: "var(--text-secondary)" }}
      >
        ← All questions
      </button>
      <button onClick={onStartNew} className="desktop-btn h-8 px-2.5 text-[12.5px]">
        <IconPlus className="h-3.5 w-3.5" />
        <span>New question</span>
      </button>
    </div>
  );
}

export function AskView(props: {
  model: AppModel;
  /** The open question. The app keeps it, so it is still open after a look at the law. */
  openThread: StateCell<string | null>;
  onOpenLaw: (blockId: string) => void;
}) {
  const [state, actions] = useViewModel(() => askScreen(props.model, props.openThread));
  const { threads, isOpen, turns, running, problem } = state;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-7">
          {isOpen && <ThreadHeader onStartNew={actions.startNew} />}

          {problem && (
            <div
              className="rounded-xl border px-4 py-3 text-[14px]"
              style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
            >
              {problem}
            </div>
          )}

          {!isOpen && <AskIntro canonReady={state.canonReady} onSample={actions.write} />}
          {!isOpen && threads.length > 0 && (
            <EarlierQuestions threads={threads} onOpen={actions.open} />
          )}

          {turns.map((turn) => (
            <AskAnswer
              key={turn.id}
              turn={turn}
              onOpenLaw={props.onOpenLaw}
              chartOf={state.chartOf}
            />
          ))}

          {running && <QuestionProgress running={running} />}
        </div>
      </div>

      <QuestionForm state={state} actions={actions} />
    </div>
  );
}
