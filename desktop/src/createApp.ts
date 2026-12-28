/*
 * Puts the app together: the kernel, the engine workers, the Model and the navigation. Made once
 * for the life of the window. This is the one place that knows every layer.
 */
import { createAppModel, type AppModel } from "./core/state/appModel";
import { startOf, type Start } from "./core/state/startup";
import { ProtectedEngineClient } from "./engine/engineClient";
import { createMemoryKernel } from "./kernel/nodeKernel";
import { createTauriKernel, isTauriRuntime } from "./kernel/tauriKernel";
import { createNavigation, type Navigation } from "./viewModels/navigation";

export interface App {
  model: AppModel;
  nav: Navigation;
  start: Start;
}

function createApp(): App {
  /*
   * The returns on Home, and the forms that Cade makes, have a worker of their own: the return
   * on the screen does not wait for them.
   */
  const engine = new ProtectedEngineClient();
  const homeEngine = new ProtectedEngineClient();
  const kernel = isTauriRuntime() ? createTauriKernel() : createMemoryKernel();
  const model = createAppModel(kernel, engine, homeEngine);
  return { model, nav: createNavigation(), start: startOf(model, homeEngine.fillForCade) };
}

let app: App | null = null;
export const theApp = (): App => (app ??= createApp());
