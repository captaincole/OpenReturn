/* The start of the app: the database, the settings and the libraries, and then the returns. */
import { setFormFiller, type FormFiller } from "../../../../cade/src/fillForms";
import { connectCade } from "../cade";
import type { AppModel } from "./appModel";
import { keepCanonConnected } from "./canonLink";
import { StateCell, type Readable } from "./readable";

export interface Startup {
  /** False until everything is read: no screen has a button before that. */
  ready: boolean;
  /** Why the app could not open its database. */
  problem: string | null;
}

export interface Start {
  state: Readable<Startup>;
  /** Starts the app. A second call does nothing. */
  run(): void;
}

/** `fillForms` makes the forms that Cade asks for, away from the open return. */
export function startOf(model: AppModel, fillForms: FormFiller): Start {
  const state = new StateCell<Startup>({ ready: false, problem: null });
  let started = false;

  async function start(): Promise<void> {
    const { kernel, store, appSettings, returnList } = model;
    await connectCade(kernel);
    setFormFiller(fillForms);
    await store.deleteEvalReturns();
    await Promise.all([appSettings.load(), returnList.load()]);
    keepCanonConnected(kernel, appSettings, returnList);
    state.set({ ready: true, problem: null });
  }

  return {
    state,
    run() {
      if (started) return;
      started = true;
      start().catch((err: unknown) =>
        state.set({ ready: false, problem: err instanceof Error ? err.message : String(err) }),
      );
    },
  };
}
