/*
 * The Model of the app: what is saved, what the engine computes from it, and the work that
 * runs now. It is made once for the life of the window, and no screen owns a part of it.
 */
import type { ProtectedEngineClient } from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";
import { FilingStore, type FilingRecord } from "../filingStore";
import type { ModelConfig } from "../llm";
import { Conversations } from "./conversations";
import { DatabaseWrites } from "./databaseWrites";
import { FormFills } from "./formFills";
import { StateCell } from "./readable";
import { ReturnStates, type Evaluator } from "./returnStates";

/** The model that Cade runs on. */
export interface Connection {
  /** Null until the settings are read. */
  cadeModel: ModelConfig | null;
  /** False when the chosen provider has no key or address yet. */
  ready: boolean;
}

export type AppModel = ReturnType<typeof createAppModel>;

export function createAppModel(
  hostKernel: DesktopKernel,
  engine: Evaluator & Pick<ProtectedEngineClient, "fillForms">,
) {
  const writes = new DatabaseWrites();
  const kernel: DesktopKernel = { ...hostKernel, db: writes.watch(hostKernel.db) };
  const store = new FilingStore(kernel);
  const returns = new ReturnStates(store, engine, writes);
  const fills = new FormFills(kernel, store, engine);
  const conversations = new Conversations(kernel, store);

  return {
    kernel,
    store,
    returns,
    fills,
    conversations,
    connection: new StateCell<Connection>({ cadeModel: null, ready: true }),
    /** Deletes a return, and what the app remembers of it, also when the delete stops halfway. */
    async deleteReturn(filing: FilingRecord): Promise<void> {
      try {
        await store.deleteFiling(filing.id);
      } finally {
        returns.forget(filing);
        fills.forget(filing.id);
        conversations.forget(filing.id);
      }
    },
  };
}
