import { describe, expect, it } from "vitest";
import { findAllIds } from "../../../../src/mastra/redact/find";
import { heldIdsIn } from "../../../../src/mastra/redact/outboundCheck";

/*
 * The check on a request before it leaves: which numbers and streets of a vault it
 * looks for, and in which spellings. It knows no labels and no amounts, and the tokenizer's sweep for held numbers is as blunt for the same
 * numbers, so the check stops a request only when something is broken.
 */

const VAULT = [
  "666-12-3456",
  "98-7654321",
  "021000021",
  "666 12 3457",
  "4455667788",
  "12345678",
  /* Not looked for: a short account can equal an amount, and these two are not all digits. */
  "1234567",
  "A1234-56789",
  "4455-6677-99",
].map((value) => ({ value }));

describe("heldIdsIn", () => {
  it.each<[string, unknown, number]>([
    ["an SSN as written", "SSN 666-12-3456", 1],
    ["its digits run together", "666123456", 1],
    ["its digits grouped as an EIN", "66-6123456", 1],
    ["an EIN in all three spellings", "987654321, 98-7654321 and 987-65-4321", 3],
    ["a routing number", "routing 021000021", 1],
    ["a number first written with spaces", "666123457", 1],
    ["nine digits inside a word", "x021000021y and ssn_666-12-3456.pdf", 2],
    ["a longer number that contains one", "1021000021, 0210000219, 666-12-34567", 0],
    ["an account", "acct 4455667788", 1],
    ["an account written like an amount", "$4455667788.00", 1],
    ["an account inside a file name", "Statement_4455667788_2025.pdf", 1],
    ["an account in other groupings", "4455-6677-88 and 44 5566 7788", 0],
    ["an eight-digit account", "12345678", 1],
    ["an amount with commas", "$12,345,678", 0],
    ["a seven-digit account", "1234567", 0],
    ["an account with letters, and a grouped one", "A1234-56789, 123456789, 4455-6677-99", 0],
    ["tokens", "[SSN-1] paid into [ACCT-2] on 2025-04-15", 0],
    ["a number the provider is sent as digits", { ssn: 666123456, paid: 4455667788 }, 2],
    ["a key", { "w2.ein-987654321": true }, 1],
    [
      "every part of a prompt",
      [
        { role: "system", content: "Spouse 666-12-3456" },
        { role: "tool", content: [{ output: { type: "json", value: ["021000021", 12345678] } }] },
      ],
      3,
    ],
    ["file bytes", { data: new Uint8Array([54, 54, 54, 49, 50, 51, 52, 53, 54]) }, 0],
    ["nothing", null, 0],
  ])("counts %s", (_, request, count) => {
    expect(heldIdsIn(request, VAULT)).toBe(count);
  });

  it.each<[string, string, number]>([
    ["a street as written", "lives at 2847 Stuart Street, Apt 3", 1],
    ["in capitals", "2847 STUART STREET", 1],
    ["across the end of a line", "mail to 2847 Stuart \n Street", 1],
    ["its name alone", "the Stuart Street rental", 0],
    ["another house on it", "12847 Stuart Street and 2849 Stuart Street", 0],
    ["a street that another word goes on", "2847 Stuart Streetlights", 0],
    ["a unit, a city, a ZIP code and a short name", "Suite 400, Denver 80212, 12 Elm", 0],
  ])("counts %s", (_, text, count) => {
    const held = ["2847 Stuart Street", "Suite 400", "Denver", "80212", "12 Elm"];
    expect(
      heldIdsIn(
        text,
        held.map((value) => ({ value })),
      ),
    ).toBe(count);
  });

  it("finds nothing when the vault holds no such number", () => {
    expect(heldIdsIn("666-12-3456 and 4455667788", [{ value: "1234567" }])).toBe(0);
  });
});

/*
 * Every number and street the check looks for, the tokenizer has to cover first,
 * however the text around it reads. Otherwise an honest turn would be stopped.
 */
describe("the tokenizer leaves the check nothing to find", () => {
  const known = [
    { kind: "SSN" as const, value: "666-12-3456" },
    { kind: "EIN" as const, value: "98-7654321" },
    { kind: "RTN" as const, value: "021000021" },
    { kind: "ACCT" as const, value: "4455667788" },
    { kind: "ACCT" as const, value: "12345678" },
    { kind: "ADDR" as const, value: "2847 Stuart Street" },
    { kind: "ADDR" as const, value: "88 Old Mill" },
  ];
  const spellings = [
    "2847 Stuart Street",
    "2847 STUART STREET",
    "2847 Stuart\nStreet",
    "2847\n\nStuart  Street",
    "88 old mill",
    "666-12-3456",
    "666123456",
    "98-7654321",
    "021000021",
    "4455667788",
    "12345678",
  ];
  const around: Array<[string, (id: string) => string, string?]> = [
    ["alone", (id) => id],
    ["in a sentence", (id) => `it is ${id}, as before`],
    ["after a dollar sign", (id) => "$" + id],
    ["with cents", (id) => `${id}.00`],
    ["in a file name", (id) => `Statement_${id}_2025.pdf`],
    ["glued to letters", (id) => `ACCT${id}x`],
    ["in a phone field", (id) => id, "phone"],
    ["in an amount field", (id) => id, "amount"],
    ["in pasted JSON", (id) => `{"wages": "${id}", "zip": "${id}"}`],
  ];
  const cases = around.flatMap(([name, write, field]) =>
    spellings.map((id): [string, string, string | undefined] => [name, write(id), field]),
  );
  it.each(cases)("%s: %s", (_, text, field) => {
    let shown = text;
    for (const { start, end } of findAllIds(text, known, field).reverse()) {
      shown = `${shown.slice(0, start)}[T]${shown.slice(end)}`;
    }
    expect(heldIdsIn(shown, known)).toBe(0);
  });
});

/* One name can be a word. Two of them side by side, both with a capital, are a person. */
describe("two names on file side by side", () => {
  const names = ["Dana", "Whitfield", "WHITFIELD", "Grant", "Long", "Will", "Van Buren", "Al"];
  const known = [...names, "O'Brien"].map((value) => ({ kind: "NAME" as const, value }));

  it.each<[string, number]>([
    ["Dana Whitfield", 1],
    ["paid to WHITFIELD, DANA R in 2025", 1],
    ["Grant R. Long and Dana O'Brien", 2],
    ["Dana, Grant and Whitfield", 1],
    ["Dana paid Whitfield", 0],
    ["[NAME-1] Whitfield", 0],
    ["a grant long ago, dana whitfield", 0],
    ["Will Dana file? Dana DANA", 0],
    ["Danas Whitfieldson", 0],
  ])("%s: %i", (text, count) => expect(heldIdsIn({ text }, known)).toBe(count));

  it("are never left by the sweep, so a turn does not fail over them", () => {
    const pairs = names.flatMap((left) => names.map((right) => [left, right]));
    const texts = pairs.flatMap(([left, right]) => [
      `${left} ${right}`,
      `for ${left}, ${right} R in 2025`,
      `${left} R. ${right}: 12`,
      `San ${left} ${right}`,
      `Mr. ${left} ${right}'s W-2 of May 3`,
      `file_${left} ${right}.pdf`,
    ]);
    const left = texts.filter((text) => {
      let shown = text;
      for (const { start, end } of findAllIds(text, known).reverse())
        shown = `${shown.slice(0, start)}[T]${shown.slice(end)}`;
      return heldIdsIn(shown, known) > 0;
    });
    expect(left).toEqual([]);
  });
});
