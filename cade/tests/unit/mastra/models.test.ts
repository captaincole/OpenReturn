import { afterEach, describe, expect, it } from "vitest";
import { redactIds } from "../../../src/mastra/models";

/* REDACT_IDS is opt-in: off unless set to 1, true or on, in any case. */

const saved = process.env.REDACT_IDS;
afterEach(() => {
  if (saved === undefined) delete process.env.REDACT_IDS;
  else process.env.REDACT_IDS = saved;
});

describe("redactIds", () => {
  it.each([
    [undefined, false],
    ["", false],
    ["0", false],
    ["off", false],
    ["yes", false],
    ["1", true],
    ["true", true],
    ["TRUE", true],
    [" On ", true],
  ])("REDACT_IDS=%j → %s", (flag, expected) => {
    if (flag === undefined) delete process.env.REDACT_IDS;
    else process.env.REDACT_IDS = flag;
    expect(redactIds()).toBe(expected);
  });
});
