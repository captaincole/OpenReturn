/* Where the key of each provider comes from. The page learns that, never the key. */
import { useCallback, useEffect, useState } from "react";
import type { DesktopKernel, KeySource, ProviderId } from "../../kernel/types";

type KeyState = Partial<Record<ProviderId, KeySource>>;

const KEY_HOLDERS: ProviderId[] = ["anthropic", "openai", "custom"];

async function keySourceOf(kernel: DesktopKernel, provider: ProviderId): Promise<KeySource> {
  if (kernel.keychain.keySource)
    return kernel.keychain.keySource(provider).catch(() => "none" as const);
  const saved = await kernel.keychain.hasKey(provider).catch(() => false);
  return saved ? "keychain" : "none";
}

export function useKeySources(kernel: DesktopKernel) {
  const [hasKey, setHasKey] = useState<KeyState>({});

  const refreshKeys = useCallback(async () => {
    const pairs = await Promise.all(
      KEY_HOLDERS.map(async (id) => [id, await keySourceOf(kernel, id)] as const),
    );
    setHasKey(Object.fromEntries(pairs));
  }, [kernel]);

  useEffect(() => {
    void refreshKeys();
  }, [refreshKeys]);

  return { hasKey, refreshKeys };
}
