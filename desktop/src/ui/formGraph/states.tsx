/* The four states of a field, as a color and always with its words or number next to it. */
import {
  FIELD_STATES,
  STATE_LABELS,
  type FieldState,
  type StateCounts,
} from "../../core/formGraph";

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
