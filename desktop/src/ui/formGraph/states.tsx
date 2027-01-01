/* The four states of a field, as a color and always with its words or number next to it. */
import type { FieldState, StateCounts } from "../../core/formGraph";
import { FIELD_STATES } from "../../viewModels/formGraphScreen";

export const STATE_LABELS: Record<FieldState, string> = {
  verified: "Verified",
  locked: "Locked",
  not_run: "Not run",
  unsupported: "Unsupported",
};

export const STATE_MEANINGS: Record<FieldState, string> = {
  verified: "A test return with an answer key gives the line a value.",
  locked: "Only a test return with no answer key gives it a value.",
  not_run: "The line has a rule, and no test return gives it a value.",
  unsupported: "The engine leaves the line blank.",
};

export const STATE_COLOR: Record<FieldState, string> = {
  verified: "var(--positive-fg)",
  locked: "var(--warning-fg)",
  not_run: "var(--accent)",
  unsupported: "var(--text-tertiary)",
};

export function StateDot({ state }: { state: FieldState }) {
  return (
    <span
      className="inline-block h-2 w-2 shrink-0 rounded-[2px]"
      style={{ background: STATE_COLOR[state] }}
    />
  );
}

export function StateCountsLine({ states }: { states: StateCounts }) {
  return (
    <span className="flex flex-wrap gap-x-5 gap-y-1">
      {FIELD_STATES.map((state) => (
        <span key={state} className="flex items-center gap-1.5">
          <StateDot state={state} />
          <span className="tabular-nums">{states[state].toLocaleString("en-US")}</span>
          {STATE_LABELS[state].toLowerCase()}
        </span>
      ))}
    </span>
  );
}

export function StateBar({ states }: { states: StateCounts }) {
  return (
    <div className="flex h-2.5 w-full gap-0.5" aria-hidden>
      {FIELD_STATES.filter((state) => states[state] > 0).map((state) => (
        <div
          key={state}
          className="min-w-1 rounded-[2px]"
          style={{ background: STATE_COLOR[state], flexGrow: states[state], flexBasis: 0 }}
        />
      ))}
    </div>
  );
}
