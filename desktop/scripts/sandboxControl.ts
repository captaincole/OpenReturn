/*
 * How `npm run sandbox` and `npm run sandbox:restart` talk to each other: two files in the
 * folder of the sandbox. The sandbox writes its state each second, so a state that is not
 * new means that no sandbox runs.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export interface SandboxState {
  /** How many restarts have ended, well or badly. */
  attempts: number;
  /** Why the last restart failed, else null. */
  problem: string | null;
}

const RUNS_IF_NEWER_THAN_MS = 5_000;

export function sandboxControl(folder: string) {
  const stateFile = join(folder, "state.json");
  const requestFile = join(folder, "restart");

  return {
    write(state: SandboxState): void {
      mkdirSync(folder, { recursive: true });
      writeFileSync(stateFile, JSON.stringify(state));
    },
    /** The state of the sandbox that runs in this folder, or null when none does. */
    read(now = Date.now()): SandboxState | null {
      if (!existsSync(stateFile)) return null;
      if (now - statSync(stateFile).mtimeMs > RUNS_IF_NEWER_THAN_MS) return null;
      return JSON.parse(readFileSync(stateFile, "utf8")) as SandboxState;
    },
    askForRestart(): void {
      writeFileSync(requestFile, "");
    },
    /** True once for each request. */
    takeRestartRequest(): boolean {
      if (!existsSync(requestFile)) return false;
      rmSync(requestFile);
      return true;
    },
    clear(): void {
      rmSync(stateFile, { force: true });
      rmSync(requestFile, { force: true });
    },
  };
}
