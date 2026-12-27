import type { ReasoningEffort } from "../../core/filingStore";
import { HINT, LABEL } from "./styles";

export function ThinkingField(props: {
  value: ReasoningEffort;
  onChange: (effort: ReasoningEffort) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className={LABEL}>How long the model thinks</label>
      <div>
        <select
          value={props.value}
          onChange={(event) => props.onChange(event.target.value as ReasoningEffort)}
          className="desktop-input w-56"
        >
          <option value="">The model&apos;s default</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
        For a model on your own server. Ollama takes the context size from the model, so choose a
        model tag that was built with the size you want.
      </div>
    </div>
  );
}
