import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleLogger } from "../../../../src/mastra/server/consoleLogger";
import { createObservability } from "../../../../src/mastra/server/observability";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Cade logging with REDACT_IDS", () => {
  it.each(["true", "false"])("skips trace exports with MASTRA_DEV=%s", (dev) => {
    vi.stubEnv("REDACT_IDS", "1");
    vi.stubEnv("MASTRA_DEV", dev);
    expect(createObservability()).toBeUndefined();
  });

  it("withholds both message and metadata, leaving ordinary diagnostics available when off", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const logger = new ConsoleLogger({ name: "openreturn", level: "debug" });
    vi.stubEnv("REDACT_IDS", "1");
    logger.error("ID 666-87-3210", { err: new Error("account 00771234") });
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0][0]).not.toMatch(/666|00771234/);
    expect(log.mock.calls[0][0]).toContain("REDACT_IDS");
    vi.stubEnv("REDACT_IDS", "0");
    logger.error("ordinary error", { step: "init" });
    expect(log.mock.calls[1][0]).toContain("ordinary error");
    expect(log.mock.calls[1][0]).toContain("init");
  });

  class LibsqlError extends Error {
    name = "LibsqlError";
  }
  const named = (name: string) => Object.assign(new Error("account 00771234"), { name });

  /* How Mastra and the server hand the logger an error: as the argument, or in the metadata object. */
  it.each<[string, unknown[], string | undefined]>([
    [
      "an error in the metadata",
      [{ path: "/app/x/666873210", err: new TypeError("7") }],
      "TypeError",
    ],
    ["an error as the argument", [new RangeError("ID 666-87-3210")], "RangeError"],
    ["an error class of a library", [{ error: new LibsqlError("row 00771234") }], "LibsqlError"],
    ["a plain error", [{ err: new Error("account 00771234") }], "Error"],
    ["a name with digits in it", [{ err: named("Http404Error") }], undefined],
    ["a name that is a sentence", [{ err: named("SSN 666-87-3210") }], undefined],
    ["metadata with no error", [{ step: "init 666-87-3210" }], undefined],
    ["no metadata", [], undefined],
  ])("keeps the error's class and nothing else: %s", (_, args, kept) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("REDACT_IDS", "1");
    new ConsoleLogger({ name: "openreturn", level: "debug" }).error("ID 666-87-3210", ...args);
    const { time, level, ...said } = JSON.parse(log.mock.calls[0][0]);
    expect([typeof time, level]).toEqual(["number", 50]);
    expect(said).toEqual({
      name: "openreturn",
      msg: "Details withheld (REDACT_IDS)",
      ...(kept ? { error: kept } : {}),
    });
    expect(JSON.stringify(said)).not.toMatch(/\d/);
  });
});
