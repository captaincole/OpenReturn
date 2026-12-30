/*
 * The key of one provider. A typed key stays in this field, and nowhere else in the page: it is
 * handed over once, for the kernel's local key store (private keys.json or session memory).
 */
import { useState } from "react";
import type { KeySource } from "../../kernel/types";
import { HINT, LABEL } from "./styles";

/** The key of one provider: configured or not, with the one action that fits. */
export function KeyField(props: {
  source: KeySource;
  optional: boolean;
  onSave: (apiKey: string, options?: { persist?: boolean }) => void;
  onRemove: () => void;
}) {
  const { source, optional } = props;
  const configured = source === "file" || source === "session";
  const [value, setValue] = useState("");
  const [persist, setPersist] = useState(source !== "session");
  const [replacing, setReplacing] = useState(false);

  function saveKey() {
    props.onSave(value, { persist });
    setValue("");
    setReplacing(false);
  }

  if (source === "environment") {
    return (
      <div className="text-[13.5px]" style={{ color: "var(--positive-fg)" }}>
        ✓ Key taken from the environment this app was started with
      </div>
    );
  }

  if (configured && !replacing) {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-[13.5px]" style={{ color: "var(--positive-fg)" }}>
          {source === "session"
            ? "✓ Key active for this session only (not saved on disk)"
            : "✓ Key saved in private local file (keys.json)"}
        </span>
        <button
          type="button"
          onClick={() => setReplacing(true)}
          className="desktop-btn h-8 px-3 text-[12.5px]"
        >
          Replace
        </button>
        <button
          type="button"
          onClick={props.onRemove}
          className="desktop-btn h-8 px-3 text-[12.5px]"
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label className={LABEL}>
        {optional ? "API key (only if the server needs one)" : "API key"}
      </label>
      <div className="flex gap-2.5">
        <input
          type="password"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste the key"
          className="desktop-input flex-1 font-mono"
        />
        <button
          type="button"
          disabled={!value.trim()}
          onClick={saveKey}
          className="desktop-btn desktop-btn-primary"
        >
          {persist ? "Save key" : "Use for session"}
        </button>
        {replacing && (
          <button type="button" onClick={() => setReplacing(false)} className="desktop-btn">
            Cancel
          </button>
        )}
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-[12.5px]">
        <input
          type="checkbox"
          checked={persist}
          onChange={(event) => setPersist(event.target.checked)}
        />
        <span>Save on this computer</span>
      </label>
      <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
        {persist
          ? "Saved in a private file (keys.json, mode 0600) inside OpenReturn's app folder, or inject via environment variable (e.g. 1Password op run)."
          : "Kept in memory for this session only and forgotten when you quit."}
      </div>
    </div>
  );
}
