/* The Ledger's Activity tab: each turn of Cade in this return, and what he did in it. */
import { useEffect, useState } from "react";
import { listTurns, type TraceStep, type TraceTurn } from "../core/trace";
import type { DesktopKernel } from "../kernel/types";

const REFRESH_MS = 2000;

const seconds = (ms: number | null) => (ms === null ? "running…" : `${(ms / 1000).toFixed(1)} s`);

const tokensOf = (steps: TraceStep[]) =>
  steps.reduce((sum, step) => sum + (step.tokens?.input ?? 0) + (step.tokens?.output ?? 0), 0);

function Content(props: { title: string; value: unknown }) {
  if (props.value === null) return null;
  return (
    <div className="mt-2">
      <div className="text-[11.5px] font-semibold" style={{ color: "var(--text-tertiary)" }}>
        {props.title}
      </div>
      <pre
        className="mt-1 max-h-72 overflow-auto rounded-md border p-2.5 text-[12px] break-words whitespace-pre-wrap"
        style={{ background: "var(--bg-subtle)" }}
      >
        {JSON.stringify(props.value, null, 2)}
      </pre>
    </div>
  );
}

/* What a step was, in words: the model answered or asked for tools, or a tool ran. */
function stepTitle(step: TraceStep): string {
  if (step.kind === "tool") return step.name;
  if (step.error) return "The model failed";
  const asked = (step.output as { toolCalls?: string[] } | null)?.toolCalls ?? [];
  return asked.length > 0 ? `The model asked for ${asked.join(", ")}` : "The model answered";
}

function Step(props: { step: TraceStep }) {
  const { step } = props;
  return (
    <details className="border-t py-2 first:border-t-0">
      <summary className="flex cursor-pointer items-baseline justify-between gap-4 text-[13px]">
        <span className={`min-w-0 truncate ${step.kind === "tool" ? "font-mono" : ""}`}>
          {stepTitle(step)}
        </span>
        <span className="shrink-0 tabular-nums" style={{ color: "var(--text-tertiary)" }}>
          {step.tokens &&
            `${step.tokens.input.toLocaleString("en-US")} tokens in, ${step.tokens.output.toLocaleString("en-US")} out · `}
          {seconds(step.durationMs)}
        </span>
      </summary>
      {step.error && (
        <div className="mt-1.5 text-[13px]" style={{ color: "var(--danger-fg)" }}>
          {step.error}
        </div>
      )}
      <Content title={step.kind === "tool" ? "Input" : "What it could use"} value={step.input} />
      <Content title="Output" value={step.output} />
    </details>
  );
}

function Turn(props: { turn: TraceTurn }) {
  const { turn } = props;
  const failedSteps = turn.steps.filter((step) => step.error).length;
  const started = new Date(turn.startedAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const parts = [
    started,
    turn.conversation === "deductions" ? "Deductions" : "Talk to Cade",
    `${turn.steps.length} ${turn.steps.length === 1 ? "step" : "steps"}`,
    `${tokensOf(turn.steps).toLocaleString("en-US")} tokens`,
    seconds(turn.durationMs),
    turn.model,
  ];
  return (
    <details
      className="rounded-xl border px-4 py-3"
      style={{ background: "var(--bg-panel)" }}
      data-testid="trace-turn"
    >
      <summary className="cursor-pointer">
        <span className="text-[14px] font-medium">{turn.message.slice(0, 160)}</span>
        <div className="mt-1 text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
          {parts.join(" · ")}
          {failedSteps > 0 && turn.status !== "failed" && (
            <span style={{ color: "var(--warning-fg)" }}>
              {` · ${failedSteps} ${failedSteps === 1 ? "step" : "steps"} with an error`}
            </span>
          )}
        </div>
        {turn.error && (
          <div className="mt-1 text-[13px]" style={{ color: "var(--danger-fg)" }}>
            {turn.error}
          </div>
        )}
      </summary>
      <div className="mt-3">
        {turn.steps.map((step) => (
          <Step key={step.id} step={step} />
        ))}
      </div>
    </details>
  );
}

export function ActivityTab(props: { kernel: DesktopKernel; filingId: string; filter: string }) {
  const { kernel, filingId } = props;
  const [turns, setTurns] = useState<TraceTurn[] | null>(null);

  /* Nothing tells the page about a new step, so it asks again while the tab is open. */
  useEffect(() => {
    let active = true;
    const load = async () => {
      const found = await listTurns(kernel.db, filingId);
      if (active) setTurns(found);
    };
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [kernel, filingId]);

  if (turns === null) return null;
  const shown = turns.filter((turn) =>
    `${turn.message} ${turn.error ?? ""} ${turn.steps.map((step) => step.name).join(" ")}`
      .toLowerCase()
      .includes(props.filter),
  );
  return (
    <div className="space-y-3 p-5">
      <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
        What Cade did after each of your messages: each call of the model, each tool, its input and
        its output. This stays on your computer and is deleted with the return.
      </p>
      {shown.length === 0 && (
        <div className="py-8 text-center text-[14px]" style={{ color: "var(--text-tertiary)" }}>
          {turns.length === 0 ? "No turn of Cade in this return yet." : "No turn matches."}
        </div>
      )}
      {shown.map((turn) => (
        <Turn key={turn.id} turn={turn} />
      ))}
    </div>
  );
}
