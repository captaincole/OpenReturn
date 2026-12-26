/* The start of the app: opens the database, then reads the settings, the library and the returns. */
import { useEffect, useState } from "react";
import { setFormFiller } from "../../../../cade/src/mastra/fillForms";
import { connectCade } from "../../core/cade";
import {
  DEFAULT_DESKTOP_SETTINGS,
  type DesktopSettings,
  type FilingRecord,
  type FilingStore,
} from "../../core/filingStore";
import type { CorpusStatus, DesktopKernel } from "../../kernel/types";
import type { AppServices } from "./useAppServices";

/*
 * A key in the environment is the setup: the person who started the app gave it
 * on purpose, so the setup screen has nothing to ask.
 */
async function withKeyFromEnvironment(
  kernel: DesktopKernel,
  store: FilingStore,
  loaded: DesktopSettings,
): Promise<DesktopSettings> {
  const keyIsGiven =
    !loaded.setupDone &&
    (await kernel.keychain.keySource?.(loaded.provider).catch(() => "none")) === "environment";
  if (!keyIsGiven) return loaded;
  const startSettings = { ...loaded, setupDone: true };
  await store.saveSettings(startSettings).catch(() => undefined);
  return startSettings;
}

export type Startup = ReturnType<typeof useStartup>;

/** Both callbacks must keep their identity: a new one starts the app again. */
export function useStartup(
  services: AppServices,
  onSettings: (settings: DesktopSettings) => void,
  onReturns: (filings: FilingRecord[]) => void,
) {
  const { kernel, store, engineClient, cardEngine } = services;
  const [startupError, setStartupError] = useState<string | null>(null);
  const [corpusStatus, setCorpusStatus] = useState<CorpusStatus | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await connectCade(kernel);
        setFormFiller(cardEngine.fillForCade);
      } catch (err) {
        if (active) setStartupError(err instanceof Error ? err.message : String(err));
        return;
      }
      await store.deleteEvalReturns();
      const [loadedSettings, status, existingFilings] = await Promise.all([
        store.loadSettings().catch(() => DEFAULT_DESKTOP_SETTINGS),
        kernel.corpus.status().catch(() => null),
        store.listFilings(),
      ]);
      if (!active) return;
      const startSettings = await withKeyFromEnvironment(kernel, store, loadedSettings);
      if (!active) return;
      onSettings(startSettings);
      setCorpusStatus(status);
      onReturns(existingFilings);
    })();
    return () => {
      active = false;
      engineClient.terminate();
      cardEngine.terminate();
    };
  }, [kernel, store, engineClient, cardEngine, onSettings, onReturns]);

  async function refreshCorpusStatus() {
    setCorpusStatus(await kernel.corpus.status().catch(() => null));
  }

  return { startupError, corpusStatus, refreshCorpusStatus };
}
