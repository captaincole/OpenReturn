/*
 * Form 3800 Part II's inputs from the rest of the return (src/federal/3800/tax.ts).
 */

import { describe, expect, it } from "vitest";
import { line10bOf, type Form3800Info } from "../../../../src/federal/3800/tax.js";

const files = (...ids: string[]) =>
  Object.fromEntries(
    ids.map((id) => [id, { decisionKey: "test", value: true, derivation: undefined }]),
  );

const isGap = (value: unknown) => (value as { unsupported?: boolean })?.unsupported === true;

describe("line 10b with Form 8978 (3800-F15, line-10b::b01)", () => {
  /* A partner's Form 8978 with a -$1,000 line 14: a $1,000 credit on Schedule 3 line 6l. */
  const info = (gap?: string) =>
    ({
      filingStatus: "single",
      mustFile: files("form-8978"),
      form8978: { copies: [{ totals: { line14: -1_000 } }], ...(gap ? { gap } : {}) },
    }) as unknown as Form3800Info;

  it("adds Schedule 3 line 6l as the engine computes it", () => {
    expect(line10bOf({ "schedule-3.0.line.6l": 1_000 }, info())).toBe(1_000);
  });

  it("a Form 8978 gap is the gap of line 10b", () => {
    expect(isGap(line10bOf({}, info("test gap")))).toBe(true);
  });
});
