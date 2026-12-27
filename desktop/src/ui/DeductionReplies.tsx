/*
 * The answers to tap in the deductions conversation, made from the step the engine's state
 * gives. A tap sends the answer as a user message, so Cade reads a tap and a typed answer
 * the same way.
 */
import { useState } from "react";
import type { EngineEvaluationSummary } from "../engine/engineClient";

type NextStep = EngineEvaluationSummary["deductions"]["next"];
type LifeQuestions = Extract<NextStep, { step: "ask_life_questions" }>["questions"];
type OnAnswers = (questions: LifeQuestions, answers: ReadonlyMap<string, boolean>) => void;

function ReplyButton(props: {
  label: string;
  onClick: () => void;
  picked?: boolean;
  /** The reply that ends the step. */
  strong?: boolean;
}) {
  const { label, onClick, picked = false, strong = false } = props;
  const colors = picked
    ? { background: "var(--accent)", color: "var(--accent-text)", borderColor: "transparent" }
    : strong
      ? { background: "var(--bg-active)", color: "var(--accent-fg)" }
      : undefined;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={picked}
      className="desktop-btn h-8 shrink-0 px-3 text-[13px]"
      style={colors}
    >
      {label}
    </button>
  );
}

const Row = (props: { children: React.ReactNode }) => (
  <div className="mb-2.5 flex flex-wrap gap-2">{props.children}</div>
);

/* One open question: a tap sends at once. Several: the taps pick, and one message sends them. */
function LifeQuestionReplies(props: { questions: LifeQuestions; onAnswers: OnAnswers }) {
  const { questions, onAnswers } = props;
  const [answers, setAnswers] = useState<ReadonlyMap<string, boolean>>(new Map());
  const single = questions.length === 1;
  const picked = questions.filter((question) => answers.has(question.id)).length;

  function answer(id: string, value: boolean) {
    const next = new Map(answers).set(id, value);
    if (single) onAnswers(questions, next);
    else setAnswers(next);
  }

  return (
    <div className="mb-2.5">
      <ul className="max-h-[36vh] divide-y overflow-y-auto">
        {questions.map((question) => (
          <li key={question.id} className="flex items-center gap-2 py-2 text-[13.5px]">
            <span className="min-w-0 flex-1 leading-snug">{question.ask}</span>
            {[true, false].map((value) => (
              <ReplyButton
                key={String(value)}
                label={value ? "Yes" : "No"}
                picked={answers.get(question.id) === value}
                onClick={() => answer(question.id, value)}
              />
            ))}
          </li>
        ))}
      </ul>
      {!single && (
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={() => onAnswers(questions, answers)}
            disabled={picked === 0}
            className="desktop-btn desktop-btn-primary h-8 px-3 text-[13px]"
          >
            {picked === 0
              ? "Pick your answers"
              : `Send ${picked} ${picked === 1 ? "answer" : "answers"}`}
          </button>
        </div>
      )}
    </div>
  );
}

export function DeductionReplies(props: {
  next: NextStep;
  onSend: (text: string) => void;
  onAnswers: OnAnswers;
  onOpenReturn: () => void;
}) {
  const { next, onSend, onOpenReturn } = props;
  switch (next.step) {
    case "ask_life_questions":
      return <LifeQuestionReplies questions={next.questions} onAnswers={props.onAnswers} />;
    case "ask_anything_else":
      return (
        <Row>
          {next.suggestions.map((suggestion) => (
            <ReplyButton key={suggestion} label={suggestion} onClick={() => onSend(suggestion)} />
          ))}
          <ReplyButton label={next.done} strong onClick={() => onSend(next.done)} />
        </Row>
      );
    /* The comparison waits for answers that the return's conversation asks for. */
    case "wait_for_return":
      return (
        <Row>
          <ReplyButton label="Go to the return" strong onClick={onOpenReturn} />
        </Row>
      );
    case "closed":
      return (
        <Row>
          <ReplyButton label="Back to the return" strong onClick={onOpenReturn} />
        </Row>
      );
    default:
      return null;
  }
}
