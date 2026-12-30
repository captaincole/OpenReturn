import type { ProviderId } from "../../kernel/types";
import type { ProviderChoice } from "../../viewModels/modelSettings";
import { HINT, LABEL } from "./styles";

/** One agent's model: who provides it, its name, and only what that provider needs. */
export function ModelBlock(props: {
  title: string;
  what: string;
  providers: ProviderChoice[];
  provider: ProviderId;
  model: string;
  sharedWith: string | null;
  onProvider: (provider: ProviderId) => void;
  onModel: (model: string) => void;
  onCommit: () => void;
  connection: React.ReactNode;
}) {
  return (
    <div className="space-y-3.5 rounded-lg border p-4" style={{ background: "var(--bg-canvas)" }}>
      <div>
        <div className="text-[15px] font-semibold">{props.title}</div>
        <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
          {props.what}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className={LABEL}>Provider</label>
          <select
            value={props.provider}
            onChange={(event) => props.onProvider(event.target.value as ProviderId)}
            className="desktop-input w-full"
          >
            {props.providers.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className={LABEL}>Model name</label>
          <input
            value={props.model}
            onChange={(event) => props.onModel(event.target.value)}
            onBlur={props.onCommit}
            placeholder="the name the server knows the model by"
            className="desktop-input w-full font-mono"
          />
        </div>
      </div>
      {props.sharedWith ? (
        <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
          Uses the same connection as {props.sharedWith}.
        </div>
      ) : (
        props.connection
      )}
    </div>
  );
}
