/* The one place where React meets the state that lives outside it. */
import { useState, useSyncExternalStore } from "react";
import type { Readable } from "../core/state/readable";
import type { ViewModel } from "../viewModels/viewModel";

/** The value now. The component is drawn again when it changes. */
export function useReadable<T>(readable: Readable<T>): T {
  /* The third is for a test that draws without a window. */
  return useSyncExternalStore(readable.subscribe, readable.get, readable.get);
}

/**
 * Makes the view model of a screen once, when the screen opens. A screen that can show another
 * return or conversation needs a React key that names it, so it opens again with its own.
 */
export function useViewModel<State, Actions>(
  make: () => ViewModel<State, Actions>,
): [State, Actions] {
  const [{ state, actions }] = useState(make);
  return [useReadable(state), actions];
}
