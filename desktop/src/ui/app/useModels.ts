/* The models that the settings name, and whether each one is connected. */
import { useEffect, useMemo, useState } from "react";
import type { DesktopSettings } from "../../core/filingStore";
import { cadeModelOf, judgeModelOf, PROVIDERS } from "../../core/modelConfig";
import type { AppModel } from "../../core/state/appModel";

export type Models = ReturnType<typeof useModels>;

export function useModels(
  { kernel, connection }: AppModel,
  settings: DesktopSettings,
  settingsLoaded: boolean,
) {
  const [keysVersion, setKeysVersion] = useState(0);
  const [modelReady, setModelReady] = useState(true);
  const [judgeReady, setJudgeReady] = useState(false);

  /* A model is connected when its provider has what it needs: a key, or an address. */
  useEffect(() => {
    let active = true;
    const ready = (provider: DesktopSettings["provider"]) => {
      const needsKey = PROVIDERS.find((known) => known.id === provider)?.needsKey ?? false;
      if (needsKey) return kernel.keychain.hasKey(provider).catch(() => false);
      return Promise.resolve(provider === "custom" ? settings.customUrl.trim() !== "" : true);
    };
    void Promise.all([ready(settings.provider), ready(settings.judgeProvider)]).then(
      ([cadeIsReady, judgeIsReady]) => {
        if (!active) return;
        setModelReady(cadeIsReady);
        setJudgeReady(judgeIsReady);
      },
    );
    return () => {
      active = false;
    };
  }, [kernel, settings.provider, settings.judgeProvider, settings.customUrl, keysVersion]);

  const cadeModel = useMemo(() => cadeModelOf(settings), [settings]);
  const judgeModel = useMemo(() => judgeModelOf(settings), [settings]);

  /* The screens with a view model read the connection from the Model. */
  useEffect(() => {
    const connected = { cadeModel: settingsLoaded ? cadeModel : null, ready: modelReady };
    connection.update((now) => ({ ...now, ...connected }));
  }, [connection, cadeModel, settingsLoaded, modelReady]);

  return {
    cadeModel,
    judgeModel,
    modelReady,
    judgeReady,
    /** A key was added or removed: look again which models are connected. */
    checkKeysAgain: () => setKeysVersion((previous) => previous + 1),
  };
}
