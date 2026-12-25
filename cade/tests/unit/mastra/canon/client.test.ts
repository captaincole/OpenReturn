import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  CanonUnreachableError,
  callCanon,
  isCanonUnreachable,
  setCanonTools,
} from "../../../../src/mastra/canon/client";

const failureOf = (call: Promise<unknown>) => call.catch((err: unknown) => err as Error);

afterEach(() => {
  setCanonTools({});
  vi.useRealTimers();
});

describe("callCanon", () => {
  it("parses the answer with the caller's schema", async () => {
    setCanonTools({ run_ground: async () => ({ status: "ok", verdict: "accurate" }) });
    const out = await callCanon("run_ground", {}, z.object({ verdict: z.string() }));
    expect(out).toEqual({ verdict: "accurate" });
  });

  it("reports an answer of another shape as a tool error", async () => {
    setCanonTools({ run_ground: async () => ({ verdict: 7 }) });
    const err = await failureOf(callCanon("run_ground", {}, z.object({ verdict: z.string() })));
    expect(err).toMatchObject({ name: "CanonToolError" });
    expect(err).toMatchObject({ message: expect.stringContaining("unexpected shape") });
  });

  it("reports a call that fails in Canon as a tool error, not an unreachable one", async () => {
    setCanonTools({
      run_ground: async () => {
        throw new Error("rule: no structured output");
      },
    });
    const err = await failureOf(callCanon("run_ground", {}, z.unknown()));
    expect(err).toMatchObject({ name: "CanonToolError" });
    expect(err).toMatchObject({ message: expect.stringContaining("rule: no structured output") });
    expect(isCanonUnreachable(err)).toBe(false);
  });

  it("is unreachable while no Canon is connected, and works after one is", async () => {
    expect(isCanonUnreachable(await failureOf(callCanon("run_ask", {}, z.unknown())))).toBe(true);
    setCanonTools({ run_ask: async () => ({ ok: 1 }) });
    await expect(callCanon("run_ask", {}, z.object({ ok: z.number() }))).resolves.toEqual({
      ok: 1,
    });
  });

  it("is unreachable when the call does not answer in 5 minutes", async () => {
    vi.useFakeTimers();
    setCanonTools({ run_ask: () => new Promise(() => {}) });
    const failure = failureOf(callCanon("run_ask", {}, z.unknown()));
    await vi.advanceTimersByTimeAsync(300_000);
    expect(isCanonUnreachable(await failure)).toBe(true);
  });

  it("tells Canon to stop at the time limit, and not before", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const run = (_input: unknown, given: AbortSignal) => {
      signal = given;
      return new Promise(() => {});
    };
    setCanonTools({ run_ask: run });
    const failure = failureOf(callCanon("run_ask", {}, z.unknown()));
    await vi.advanceTimersByTimeAsync(299_999);
    expect(signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await failure;
    expect(signal?.aborted).toBe(true);
  });

  it("finds the unreachable error behind another one", () => {
    const cause = new CanonUnreachableError("no Canon");
    expect(isCanonUnreachable(new Error("the review failed", { cause }))).toBe(true);
  });
});
