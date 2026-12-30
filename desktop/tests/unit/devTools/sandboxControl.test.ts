/* How a restart finds the sandbox that runs, and how the sandbox takes the request. */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sandboxControl } from "../../../scripts/sandboxControl";

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "sandbox-control-"));
});
afterEach(() => rmSync(folder, { recursive: true }));

describe("the control files of the sandbox", () => {
  it("finds no sandbox in a folder where none ran", () => {
    expect(sandboxControl(folder).read()).toBeNull();
  });

  it("reads the state that a running sandbox writes", () => {
    const control = sandboxControl(folder);
    control.write({ attempts: 2, problem: "The Rust build failed." });
    expect(control.read()).toEqual({ attempts: 2, problem: "The Rust build failed." });
  });

  it("does not take the old state of a sandbox that was killed for one that runs", () => {
    const control = sandboxControl(folder);
    control.write({ attempts: 0, problem: null });
    expect(control.read(Date.now() + 60_000)).toBeNull();
  });

  it("gives a request to restart once", () => {
    const control = sandboxControl(folder);
    control.write({ attempts: 0, problem: null });
    control.askForRestart();
    expect(control.takeRestartRequest()).toBe(true);
    expect(control.takeRestartRequest()).toBe(false);
  });
});
