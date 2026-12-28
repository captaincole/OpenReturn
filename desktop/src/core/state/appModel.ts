/*
 * The Model of the app: what is saved, what the engine computes from it, and the work that
 * runs now. It is made once for the life of the window, and no screen owns a part of it.
 */
import type { ProtectedEngineClient } from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";
import { DocumentShelf } from "../documentShelf";
import { FilingStore, type FilingRecord } from "../filingStore";
import type { ModelConfig } from "../llm";
import { activityOf } from "./activity";
import { Conversations } from "./conversations";
import { DatabaseWrites } from "./databaseWrites";
import { DocumentWork } from "./documentWork";
import { FormFills } from "./formFills";
import { libraryOf } from "./library";
import { Questions } from "./questions";
import { StateCell, type Readable } from "./readable";
import { ReturnList } from "./returnList";
import { ReturnStates, type Evaluator } from "./returnStates";
import { Reviews } from "./reviews";
import { ShelfStates } from "./shelfStates";
import { Studies } from "./studies";

/** The models of Cade and of Canon. */
export interface Connection {
  /** Null until the settings are read. */
  cadeModel: ModelConfig | null;
  /** False when the chosen provider has no key or address yet. */
  ready: boolean;
  /** Canon has a model and the reference library. */
  canonReady: boolean;
}

/** Cade's model when it can answer now, else null. */
export function connectedModel(connection: Readable<Connection>): ModelConfig | null {
  const { cadeModel, ready } = connection.get();
  return ready ? cadeModel : null;
}

export type AppModel = ReturnType<typeof createAppModel>;

export function createAppModel(
  hostKernel: DesktopKernel,
  engine: Evaluator & Pick<ProtectedEngineClient, "fillForms">,
  /** Computes the returns on Home, so the open return does not wait for them. */
  homeEngine: Evaluator = engine,
) {
  const writes = new DatabaseWrites();
  const kernel: DesktopKernel = { ...hostKernel, db: writes.watch(hostKernel.db) };
  const store = new FilingStore(kernel);
  const returnList = new ReturnList(store, writes);
  const returns = new ReturnStates(store, engine, writes);
  const homeReturns = new ReturnStates(store, homeEngine, writes);
  const fills = new FormFills(kernel, store, engine);
  const conversations = new Conversations(kernel, store);
  const shelf = new DocumentShelf(kernel);
  const shelves = new ShelfStates(shelf, writes);

  return {
    kernel,
    store,
    /** Names the tables of each write, for a state that a screen keeps. */
    writes,
    returnList,
    returns,
    homeReturns,
    fills,
    conversations,
    reviews: new Reviews(store, writes),
    activity: activityOf(kernel.db, writes),
    library: libraryOf(kernel),
    shelves,
    documentWork: new DocumentWork(kernel, store, shelf, shelves),
    questions: new Questions(store, writes),
    studies: new Studies(kernel, shelf, shelves),
    connection: new StateCell<Connection>({ cadeModel: null, ready: true, canonReady: false }),
    /** Deletes a return, and what the app remembers of it, also when the delete stops halfway. */
    async deleteReturn(filing: FilingRecord): Promise<void> {
      try {
        await store.deleteFiling(filing.id);
      } finally {
        returns.forget(filing);
        homeReturns.forget(filing);
        fills.forget(filing.id);
        conversations.forget(filing.id);
        await returnList.forget(filing);
      }
    },
  };
}
