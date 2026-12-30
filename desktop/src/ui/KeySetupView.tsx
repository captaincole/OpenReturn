/*
 * The first screen of the desktop app: the person enters the key of their model
 * provider (or the address of their own Ollama server) and chooses whether to save
 * the key in a private local file (keys.json) or hold it in memory for this session
 * only. Keys never return to this WebView: the Rust kernel adds them to each request.
 */
import { useState, type ReactNode } from "react";
import type { AppModel } from "../core/state/appModel";
import type { ProviderId } from "../kernel/types";
import { setupScreen, type KeyStorageMode, type SetupChoice } from "../viewModels/setupScreen";
import { DevPresetButtons } from "./ModelSettings";
import { useViewModel } from "./useViewModel";

function SetupCard(props: { children: ReactNode }) {
  return (
    <div
      className="flex h-screen items-center justify-center p-8"
      style={{ background: "var(--bg-canvas)" }}
    >
      <div
        className="w-full max-w-[540px] space-y-5 rounded-2xl border p-7"
        style={{ background: "var(--bg-panel)" }}
      >
        <div>
          <h1 className="text-[22px] font-semibold">Set up OpenReturn</h1>
          <p className="mt-1.5 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Cade needs a model to talk to. Your key stays on this computer and is only sent to the
            provider you pick. You can change it later in Settings.
          </p>
        </div>

        {props.children}
      </div>
    </div>
  );
}

function ProviderPicker(props: {
  choices: SetupChoice[];
  picked: ProviderId;
  onPick: (id: ProviderId) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border p-1 text-[14px]">
      {props.choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          onClick={() => props.onPick(choice.id)}
          className="rounded-md px-4 py-1.5 font-medium"
          style={
            props.picked === choice.id
              ? { background: "var(--accent)", color: "var(--accent-text)" }
              : { color: "var(--text-secondary)" }
          }
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

function KeyStoragePicker(props: {
  storage: KeyStorageMode;
  envVar: string;
  onPick: (mode: KeyStorageMode) => void;
}) {
  const options: Array<{ id: KeyStorageMode; title: string; detail: ReactNode }> = [
    {
      id: "file",
      title: "Save on this computer",
      detail: (
        <>
          Saved in a private file (<code>keys.json</code>, readable only by your user) in
          OpenReturn&apos;s app folder, next to your returns.
        </>
      ),
    },
    {
      id: "session",
      title: "Use for this session only (don't save on disk)",
      detail: (
        <>
          Kept in memory until you quit. To avoid pasting it next time, launch OpenReturn with{" "}
          <code>{props.envVar}</code> in your environment (for example via 1Password{" "}
          <code>op run</code>).
        </>
      ),
    },
  ];
  return (
    <fieldset className="space-y-2">
      <legend className="text-[13.5px] font-medium">How to store this key</legend>
      <div className="space-y-2">
        {options.map((option) => {
          const active = props.storage === option.id;
          return (
            <label
              key={option.id}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3"
              style={
                active
                  ? { borderColor: "var(--accent)", background: "var(--bg-subtle)" }
                  : undefined
              }
            >
              <input
                type="radio"
                name="key-storage"
                value={option.id}
                checked={active}
                onChange={() => props.onPick(option.id)}
                className="mt-1"
              />
              <span className="space-y-0.5 text-[13px]">
                <span className="block font-medium">{option.title}</span>
                <span className="block" style={{ color: "var(--text-secondary)" }}>
                  {option.detail}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function ModelNameField(props: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[13.5px] font-medium" htmlFor="model">
        Model
      </label>
      <input
        id="model"
        className="desktop-input w-full"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </div>
  );
}

function SetupButtons(props: { saving: boolean; onSave: () => void; onSkip: () => void }) {
  const { saving } = props;
  return (
    <>
      <button
        type="button"
        onClick={props.onSave}
        disabled={saving}
        className="w-full rounded-lg py-2.5 text-[15px] font-semibold"
        style={{ background: "var(--accent)", color: "var(--accent-text)" }}
      >
        {saving ? "Saving…" : "Continue"}
      </button>
      <button
        type="button"
        onClick={props.onSkip}
        className="w-full text-center text-[13.5px] hover:underline"
        style={{ color: "var(--text-secondary)" }}
      >
        Skip for now. You can read your data without a model.
      </button>
    </>
  );
}

export function KeySetupView({ model }: { model: AppModel }) {
  const [state, actions] = useViewModel(() => setupScreen(model));
  const { picked, problem } = state;
  /* The typed key stays here until the person continues, and is handed over once. */
  const [apiKey, setApiKey] = useState("");

  return (
    <SetupCard>
      <DevPresetButtons presets={state.presets} onPick={actions.pickPreset} />

      <ProviderPicker choices={state.choices} picked={picked.id} onPick={actions.pick} />
      <p className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
        {picked.hint}
      </p>

      {!picked.needsKey ? (
        <div className="space-y-1.5">
          <label className="text-[13.5px] font-medium" htmlFor="ollama-url">
            Ollama address
          </label>
          <input
            id="ollama-url"
            className="desktop-input w-full"
            value={state.ollamaUrl}
            onChange={(event) => actions.writeAddress(event.target.value)}
            placeholder="http://127.0.0.1:11434/v1"
          />
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <label className="text-[13.5px] font-medium" htmlFor="api-key">
              API key
            </label>
            <input
              id="api-key"
              type="password"
              autoComplete="off"
              className="desktop-input w-full"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
            />
          </div>
          <KeyStoragePicker
            storage={state.storage}
            envVar={picked.envVar}
            onPick={actions.pickStorage}
          />
        </>
      )}

      <ModelNameField value={state.model} onChange={actions.writeModel} />

      {problem && (
        <div className="text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
          {problem}
        </div>
      )}

      <SetupButtons
        saving={state.saving}
        onSave={() => actions.finish(apiKey)}
        onSkip={actions.skip}
      />
    </SetupCard>
  );
}
