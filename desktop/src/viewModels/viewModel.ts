/*
 * What a screen gets: the state it shows, and the actions a person can take on it. A view
 * model lives as long as its screen. It starts work in the Model and never waits for it.
 */
import type { Readable } from "../core/state/readable";

export interface ViewModel<State, Actions> {
  state: Readable<State>;
  actions: Actions;
}
