/*
 * The Model of the app: what is saved, what the engine computes from it, and the work that
 * runs now. It is made once for the life of the window, and no screen owns a part of it.
 */
import type { ProtectedEngineClient } from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";
import { DocumentShelf } from "../documentShelf";
import { FilingStore, type FilingRecord } from "../filingStore";
import { activityOf } from "./activity";
import { AppSettings } from "./appSettings";
import { Conversations } from "./conversations";
import { DatabaseWrites } from "./databaseWrites";
import { DocumentWork } from "./documentWork";
import { FormFills } from "./formFills";
import { libraryOf } from "./library";
import { Questions } from "./questions";
import { ReturnList } from "./returnList";
import { ReturnStates, type Evaluator } from "./returnStates";
import { Reviews } from "./reviews";
import { ShelfStates } from "./shelfStates";
import { Studies } from "./studies";

export { connectedModel, type Connection } from "./appSettings";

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
  const appSettings = new AppSettings(kernel);
  const returnList = new ReturnList(store, writes);
  const returns = new ReturnStates(store, engine, writes);
  const homeReturns = new ReturnStates(store, homeEngine, writes);
  const fills = new FormFills(kernel, store, engine);
  const shelf = new DocumentShelf(kernel);
  const conversations = new Conversations(kernel, store, shelf);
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
    appSettings,
    connection: appSettings.connection,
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
