import { describe, expect, it } from "vitest";
import { findAllIds, withTokens } from "../../../../src/mastra/redact/find";
import { misreadNames } from "../../../../src/mastra/redact/knownNames";

/*
 * A name the filing holds, found again in any text, and what is left alone because
 * the name is also a word. The names are the worst there are for this: Grant and May
 * Long, Will Price of Mobile, Mark Page. namesOwnText.test.ts does the same over
 * Cade's own text.
 */

const HARD = ["Grant", "May", "Long", "Will", "Price", "Mark", "Page", "Hope", "Brown", "Ng"];
const PLAIN = ["Whitfield", "Dana", "Halvorsen-Ng", "José", "Muñoz", "de la Cruz", "O'Brien"];
const vault = [...HARD, ...PLAIN].map((value) => ({ kind: "NAME" as const, value }));

/* The text with each name found as "<name>". */
const shown = (text: string) =>
  withTokens(
    text,
    findAllIds(text, vault).map((match) => ({ ...match, token: `<${match.value}>` })),
  );
const found = (text: string) => [...shown(text).matchAll(/<([^>]+)>/g)].map(([, name]) => name);

/* Nobody knows "Imke" or "Wren", but what stands before a family's name with a capital is one of them. */
it("a first name nobody knows, beside a last name on file", () => {
  expect(shown("Imke Whitfield, spouse. Wren Q. Whitfield, daughter")).toBe(
    "<Imke> <Whitfield>, spouse. <Wren> Q. <Whitfield>, daughter",
  );
  expect(shown("Guarantor WHITFIELD, IMKE. Thank you, Whitfield, Wren!")).toBe(
    "Guarantor <WHITFIELD>, <IMKE>. Thank you, <Whitfield>, <Wren>!",
  );
  expect(shown("Dana Whitfield, Boise")).toBe("<Dana> <Whitfield>, Boise");
  expect(shown("The Whitfield return, Schedule Whitfield")).toBe(
    "The <Whitfield> return, Schedule <Whitfield>",
  );
});

describe("a known name", () => {
  it.each([
    ["the refund goes to whitfield", ["whitfield"]],
    ["WHITFIELD HALVORSEN-NG HALVORSEN", ["WHITFIELD", "HALVORSEN-NG", "HALVORSEN"]],
    ["dependent.dana-whitfield.dob", ["dana", "whitfield"]],
    ["dependent.jos-mu-oz and dependent.jose-munoz", ["jos", "mu-oz", "jose", "munoz"]],
    ["DanaWhitfield_W2.pdf", ["Dana", "Whitfield"]],
    ["dana.whitfield@work, my login", ["dana", "whitfield"]],
    /* An address is a value of its own. */
    ["dana.whitfield@example.com", ["dana.whitfield@example.com"]],
    ["Maria DE LA CRUZ, Ana Cruz", ["Maria", "DE LA CRUZ", "Ana", "Cruz"]],
    ["the Halvorsen-\nNg file", ["Halvorsen-\nNg"]],
    ["O\u2019BRIEN and OBrien", ["O\u2019BRIEN", "OBrien"]],
  ])("in %j", (text, expected) => expect(found(text)).toEqual(expected));

  it.each([
    ["Grant Whitfield", ["Grant", "Whitfield"]],
    ["LONG, MAY", ["LONG", "MAY"]],
    ["dependent.may-long.ssn", ["may", "long"]],
    ["my son's friend and Grant have one", ["Grant"]],
    ["Mark is 45. Can I claim Mark?", ["Mark", "Mark"]],
    ["May has a W-2. Will's is late.", ["May", "Will"]],
    ["Hope and I moved", ["Hope"]],
    ["Will and Dana file together", ["Will", "Dana"]],
    ["Price_Will_2025.pdf", ["Price", "Will"]],
  ])("that is also a word, where it can only be the name: %j", (text, expected) =>
    expect(found(text)).toEqual(expected),
  );

  it.each([
    "Will Dana's bill change? May Dana deduct it?",
    "a long-term gain, a grant, the price per share, page 3 of the form",
    "Grant income is taxed. Will it be? Mark the box. Page 2 may be long.",
    "I hope the brown box is right. No price will be long.",
    "Long-Term Capital Gains",
    "Filing in May 2026, or on May 15.",
  ])("and not as the word: %j", (text) => {
    expect(found(text).filter((name) => HARD.includes(name))).toEqual([]);
  });

  it("with one letter wrong, when it is long and no other word", () => {
    expect(found("Whitfeild, Whitfeld, Whitfields and Halvorson")).toEqual([
      "Whitfeild",
      "Whitfeld",
      "Whitfields",
      "Halvorson",
    ]);
    expect(found("the whitefield of snow, Donna, Mayor Longo")).toEqual(["Donna"]);
  });

  it("brings the names around it, which nobody has seen yet", () => {
    expect(found("Dana Rosario Whitfield")).toEqual(["Dana", "Rosario", "Whitfield"]);
    expect(found("Priyanka Q. Whitfield")).toEqual(["Priyanka", "Whitfield"]);
    expect(found("Schedule Whitfield")).toEqual(["Whitfield"]);
  });
});

describe("a name on a scanned page", () => {
  it("was read wrong when it has a digit, or is another one there with a letter wrong", () => {
    const names = ["Thornfield", "THORNFIELD", "Thorfield", "HALV0RSEN", "Dana"];
    expect([...misreadNames(names)]).toEqual(["Thorfield", "HALV0RSEN"]);
    expect([...misreadNames(["Hansen", "Hanson"])]).toEqual([]);
    expect([...misreadNames(["Halvorsen", "Halverson"])]).toEqual([]);
  });
});
