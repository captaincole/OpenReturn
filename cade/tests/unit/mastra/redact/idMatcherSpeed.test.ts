import { describe, expect, it } from "vitest";
import { findAllIds, findIds, maskIds } from "../../../../src/mastra/redact/find";
import { heldIdsIn } from "../../../../src/mastra/redact/outboundCheck";

/*
 * With attachments withheld, pasting a year of trades is the way to give Cade
 * a 1099-B, and the redactor reads every message several times a turn. The
 * matcher's time must grow with the text, not with its square, and not with
 * the number of IDs the filing holds. The bounds are loose on purpose: the old
 * matcher took 2 s for 374 KB and 9 s for 750 KB; this one takes tens of
 * milliseconds.
 */

const lots = (count: number, acquired = "2023-01-15", sold = "2024-11-05") =>
  Array.from(
    { length: count },
    (_, index) =>
      `Lot ${index + 1}: 100.${String(index).padStart(4, "0")} sh AAPL acquired ${acquired} sold ${sold} ` +
      `proceeds 1${String((index * 7) % 100000).padStart(5, "0")}.${String(index % 100).padStart(2, "0")} ` +
      `cost 9${String((index * 3) % 10000).padStart(4, "0")}.00`,
  ).join("\n");

/* The processor time of this thread, not the clock's: other work on the machine must not fail a test. */
function timed(run: () => unknown): number {
  const start = process.threadCpuUsage();
  run();
  const { user, system } = process.threadCpuUsage(start);
  return (user + system) / 1000;
}

/* The best of three runs: one slow run on a busy machine says nothing about the matcher. */
const best = (run: () => unknown) => Math.min(timed(run), timed(run), timed(run));

/* A filing with many numbers on file: tax IDs, long and short accounts, accounts with letters. */
const vault = Array.from({ length: 300 }, (_, index) => {
  const serial = String(1000 + index);
  return [
    { kind: "SSN" as const, value: `666-12-${serial}` },
    { kind: "ACCT" as const, value: `44556677${serial}` },
    { kind: "ACCT" as const, value: `AB-${serial}` },
  ];
}).flat();

describe("matcher time on a long paste", () => {
  it("grows with the text, not with its square", () => {
    findIds(lots(200));
    const small = best(() => findIds(lots(2000)));
    const large = best(() => findIds(lots(8000)));
    /* Four times the text: about 4 when it grows with the text, 16 with its square. */
    expect(large / small).toBeLessThan(10);
  });

  it.each([
    ["100 KB", 1070],
    ["374 KB", 4000],
    ["1 MB", 11200],
  ])("reads %s of number-dense text well within a second", (_size, count) => {
    const text = lots(count);
    expect(best(() => findIds(text))).toBeLessThan(1000);
    expect(best(() => maskIds([text]))).toBeLessThan(1000);
    expect(best(() => findAllIds(text, vault))).toBeLessThan(1000);
  });

  /* A broker's export writes 20230115: eight digits, which could be an account number. */
  /* Each label may stand over all that comes after it. */
  it("reads many labels as fast, over names and over nothing", () => {
    for (const label of ["Name\n", "names\n", "employees\nDana\n", "Trades: ", "Re: "]) {
      const text = label.repeat(20_000 / label.length);
      expect(
        best(() => findIds(text)),
        label,
      ).toBeLessThan(1500);
    }
  });

  it("reads dates without separators as fast, under the word account", () => {
    const text = `Brokerage account, all trades\n${lots(4000, "20230115", "20241105")}`;
    expect(best(() => findIds(text))).toBeLessThan(1000);
    expect(findIds(text)).toEqual([]);
  });

  it("does not slow down with the number of IDs on file", () => {
    const text = lots(4000);
    const none = best(() => findAllIds(text, [{ kind: "SSN", value: "666-12-0001" }]));
    const many = best(() => findAllIds(text, vault));
    expect(many).toBeLessThan(none * 3 + 50);
  });

  it("finds the same IDs in a long text as in its lines", () => {
    const lines = [lots(50), "SSN 666-12-3456, routing 011000015 / 4455667788", lots(50)];
    const found = findIds(lines.join("\n")).map((match) => match.value);
    expect(found).toEqual(lines.flatMap((line) => findIds(line).map((match) => match.value)));
    expect(found).toEqual(["666-12-3456", "011000015", "4455667788"]);
  });

  /* 80,000 characters in which a rule may begin at every place. They took 5 to 60 seconds. */
  it.each([" ", "\t", "Mr. ", "Dr. J. "])("does not read %j over and over", (part) => {
    const text = `My name is ${part.repeat(80_000 / part.length)} 666-12-0001 !`;
    const known = [...vault, { kind: "ADDR" as const, value: "88 Larkspur Lane" }];
    expect(best(() => findAllIds(text, known))).toBeLessThan(1500);
    expect(best(() => heldIdsIn(text, known))).toBeLessThan(500);
  });

  it("costs little for a text with no digit, which may hold names", () => {
    const words = "The taxpayer asked about the standard deduction. ".repeat(20000);
    expect(best(() => findAllIds(words, vault))).toBeLessThan(1000);
    expect(findAllIds(words, vault)).toEqual([]);
  });
});
