import type { OwnServer } from "../../viewModels/modelSettings";
import { HINT, LABEL } from "./styles";

/** The address of a server the user runs or rents, with a test of the connection. */
export function AddressField(props: {
  provider: OwnServer;
  value: string;
  result: string | undefined;
  onChange: (value: string) => void;
  onCommit: () => void;
  onTest: () => void;
}) {
  const local = props.provider === "ollama";
  return (
    <div className="space-y-1.5">
      <label className={LABEL}>Server address</label>
      <div className="flex gap-2.5">
        <input
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          onBlur={props.onCommit}
          placeholder={local ? "http://127.0.0.1:11434/v1" : "https://host.example/v1"}
          className="desktop-input flex-1 font-mono"
        />
        <button
          type="button"
          disabled={!props.value.trim()}
          onClick={props.onTest}
          className="desktop-btn"
        >
          Test
        </button>
      </div>
      {props.result && (
        <div className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
          {props.result}
        </div>
      )}
      <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
        {local
          ? "The address ends in /v1. For Ollama on this computer, keep 127.0.0.1. For another computer on your network, use its address; its Ollama must listen on the network."
          : "Any server that speaks the OpenAI chat API. The address ends in /v1."}
      </div>
    </div>
  );
}
