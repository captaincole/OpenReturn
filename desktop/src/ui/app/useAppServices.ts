/* The kernel, the stores and the engine workers. Each is made once for the life of the window. */
import { useMemo } from "react";
import { DocumentShelf } from "../../core/documentShelf";
import { FilingStore } from "../../core/filingStore";
import { ProtectedEngineClient } from "../../engine/engineClient";
import { createMemoryKernel } from "../../kernel/nodeKernel";
import { createTauriKernel, isTauriRuntime } from "../../kernel/tauriKernel";
import type { DesktopKernel } from "../../kernel/types";

export interface AppServices {
  kernel: DesktopKernel;
  store: FilingStore;
  shelf: DocumentShelf;
  engineClient: ProtectedEngineClient;
  /**
   * The home cards, and the forms that Cade makes, have a worker of their own: the main one
   * keeps the open return for its PDFs.
   */
  cardEngine: ProtectedEngineClient;
}

export function useAppServices(): AppServices {
  const kernel: DesktopKernel = useMemo(
    () => (isTauriRuntime() ? createTauriKernel() : createMemoryKernel()),
    [],
  );
  const store = useMemo(() => new FilingStore(kernel), [kernel]);
  const shelf = useMemo(() => new DocumentShelf(kernel), [kernel]);
  const engineClient = useMemo(() => new ProtectedEngineClient(), []);
  const cardEngine = useMemo(() => new ProtectedEngineClient(), []);
  return { kernel, store, shelf, engineClient, cardEngine };
}
