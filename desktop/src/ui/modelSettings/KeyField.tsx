/* The key of one provider. A typed key goes to the kernel's key store and stays nowhere else. */
import { useEffect, useState } from "react";
import type { DesktopKernel, KeySource, ProviderId } from "../../kernel/types";
import { HINT, LABEL } from "./styles";

/** Where this computer keeps a saved key, in the words its owner knows. */
function keyStoreName(): string {
  const platform = navigator.userAgent;
  if (platform.includes("Mac")) return "your Mac's Keychain";
  if (platform.includes("Windows")) return "Windows Credential Manager";
  return "this computer's keyring";
}

/** The key of one provider: saved or not, with the one action that fits. */
export function KeyField(props: {
  kernel: DesktopKernel;
  provider: ProviderId;
  source: KeySource;
  optional: boolean;
  onChanged: () => void;
}) {
  const { kernel, provider, source, optional } = props;
  const saved = source === "keychain";
  const [value, setValue] = useState("");
  const [replacing, setReplacing] = useState(false);

  useEffect(() => {
    setValue("");
    setReplacing(false);
  }, [provider]);

  async function saveKey() {
    if (!value.trim()) return;
    await kernel.keychain.setKey(provider, value.trim());
    setValue("");
    setReplacing(false);
    props.onChanged();
  }

  async function removeKey() {
    await kernel.keychain.deleteKey(provider);
    props.onChanged();
  }

  if (source === "environment") {
    return (
      <div className="text-[13.5px]" style={{ color: "var(--positive-fg)" }}>
        ✓ Key taken from the environment this app was started with
      </div>
    );
  }

  if (saved && !replacing) {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-[13.5px]" style={{ color: "var(--positive-fg)" }}>
          ✓ Key saved in {keyStoreName()}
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
          onClick={() => void removeKey()}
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
          onClick={() => void saveKey()}
          className="desktop-btn desktop-btn-primary"
        >
          Save key
        </button>
        {replacing && (
          <button type="button" onClick={() => setReplacing(false)} className="desktop-btn">
            Cancel
          </button>
        )}
      </div>
      <div className={HINT} style={{ color: "var(--text-tertiary)" }}>
        The key is stored in {keyStoreName()}, not in a file.
      </div>
    </div>
  );
}
