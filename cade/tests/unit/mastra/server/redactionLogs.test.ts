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
});
