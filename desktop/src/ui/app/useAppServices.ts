/* The Model, the stores and the engine workers. Each is made once for the life of the window. */
import { useMemo } from "react";
import type { FilingStore } from "../../core/filingStore";
import { createAppModel, type AppModel } from "../../core/state/appModel";
import { ProtectedEngineClient } from "../../engine/engineClient";
import { createMemoryKernel } from "../../kernel/nodeKernel";
import { createTauriKernel, isTauriRuntime } from "../../kernel/tauriKernel";
import type { DesktopKernel } from "../../kernel/types";
import { createNavigation, type Navigation } from "../../viewModels/navigation";

export interface AppServices {
  model: AppModel;
  nav: Navigation;
  /** The kernel and the store of the Model, for the screens that have no view model yet. */
  kernel: DesktopKernel;
  store: FilingStore;
  engineClient: ProtectedEngineClient;
  /**
   * The home cards, and the forms that Cade makes, have a worker of their own: the return on
   * the screen does not wait for them.
   */
  cardEngine: ProtectedEngineClient;
}

export function useAppServices(): AppServices {
  const engineClient = useMemo(() => new ProtectedEngineClient(), []);
  const cardEngine = useMemo(() => new ProtectedEngineClient(), []);
  const model = useMemo(() => {
    const kernel = isTauriRuntime() ? createTauriKernel() : createMemoryKernel();
    return createAppModel(kernel, engineClient, cardEngine);
  }, [engineClient, cardEngine]);
  const nav = useMemo(() => createNavigation(), []);
  return { model, nav, kernel: model.kernel, store: model.store, engineClient, cardEngine };
}
