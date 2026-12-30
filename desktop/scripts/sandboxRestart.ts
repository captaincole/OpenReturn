/*
 * Builds the Rust side again and opens a new window in the sandbox that runs from this folder.
 * The sandbox keeps the environment it started in, so no model key is asked for again.
 *
 *   npm run sandbox:restart
 *
 * The data of the sandbox is emptied, as at each start. If the build fails, the old window stays.
 */
import { sandboxControlDir } from "../tests/e2e/support/paths.ts";
import { sandboxControl } from "./sandboxControl.ts";

const control = sandboxControl(sandboxControlDir);
const before = control.read();
if (!before) {
  console.error("No sandbox runs from this folder. Start one with `npm run sandbox`.");
  process.exit(1);
}

control.askForRestart();
let state: typeof before | null = before;
while (state && state.attempts === before.attempts) {
  await new Promise((done) => setTimeout(done, 500));
  state = control.read();
}
if (!state) {
  console.error("The sandbox stopped before it opened a new window.");
  process.exit(1);
}
if (state.problem) {
  console.error(state.problem);
  process.exit(1);
}
console.log("The sandbox has a new window, with empty data.");
