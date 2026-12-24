import { describe, expect, it } from "vitest";
import { findAllIds, type IdMatch } from "../../../../src/mastra/redact/find";
import { type Kind, KINDS } from "../../../../src/mastra/redact/kinds";

/*
 * What a text is called that two rules claim: a street named for a family, a town in a
 * company's name, an account number written like a phone number. Each family of kinds
 * has tests of its own; these are about the rule that settles it between them
 * (redact/find.ts).
 */

const shown = (matches: IdMatch[]) => matches.map(({ kind, value }) => `${kind} ${value}`);
const found = (text: string, context = "") => shown(findAllIds(text, [], context));

describe("a value inside a longer one is a part of it", () => {
  it.each([
    [
      "Dana Grant, 12 Grant Avenue, Grant, MI 49327",
      ["NAME Dana", "NAME Grant", "ADDR 12 Grant Avenue", "CITY Grant", "ZIP 49327"],
    ],
    [
      "5220 N John Carpenter Freeway, Irving, TX 75062",
      ["ADDR 5220 N John Carpenter Freeway", "CITY Irving", "ZIP 75062"],
    ],
    [
      "Stowe Mountain Academy\n12 Elm St\nStowe, VT 05672",
      ["ORG Stowe Mountain Academy", "ADDR 12 Elm St", "CITY Stowe", "ZIP 05672"],
    ],
    [
      "Whitfield & Sons LLC, 12 Whitfield Ln, Reno, NV 89509",
      ["ORG Whitfield & Sons LLC", "ADDR 12 Whitfield Ln", "CITY Reno", "ZIP 89509"],
    ],
    ["mail dana.whitfield@example.com", ["EMAIL dana.whitfield@example.com"]],
  ])("%j", (text, expected) => expect(found(text)).toEqual(expected));

  it("also when the part is on file and the whole is new, or the other way around", () => {
    const known: Array<{ kind: Kind; value: string }> = [
      { kind: "NAME", value: "Whitfield" },
      { kind: "CITY", value: "Denver" },
      { kind: "ORG", value: "Mercy Hospital of Denver" },
    ];
    expect(shown(findAllIds("the rental at 12 Whitfield Ln", known))).toEqual([
      "ADDR 12 Whitfield Ln",
    ]);
    expect(
      shown(findAllIds("Mercy Hospital of Denver, 12 Elm St, Denver, CO 80212", known)),
    ).toEqual(["ORG Mercy Hospital of Denver", "ADDR 12 Elm St", "CITY Denver", "ZIP 80212"]);
  });
});

describe("a kind that was said beats a form", () => {
  it.each([
    ["Account number 7205550101, phone 720-555-0101", ["ACCT 7205550101", "PHONE 720-555-0101"]],
    ["Phone 720-555-0101", ["PHONE 720-555-0101"]],
    ["Reach me on 720-555-0101", ["PHONE 720-555-0101"]],
  ])("%j", (text, expected) => expect(found(text)).toEqual(expected));
});

/* It goes in the field of either: nobody said which it is. */
it("an account number written like a phone number is only a guess", () => {
  expect(findAllIds("Account number 720-555-0101", [])).toMatchObject([
    { kind: "PHONE", value: "720-555-0101", explicit: false },
  ]);
  expect(KINDS.ACCT.fits("720-555-0101")).toBe(true);
});

describe("a line that is only taken for an address", () => {
  const QUESTION = "What's your name and home address?";
  it("gives way to the names in it, and what they leave is hidden still", () => {
    expect(found("c/o Jane Roe, 12 Elm Street, Denver, CO 80212").slice(0, 3)).toEqual([
      "NAME Jane",
      "NAME Roe",
      "ADDR 12 Elm Street",
    ]);
    expect(found("Dana Whitfield, Oakland, CA", QUESTION)).toEqual([
      "NAME Dana",
      "NAME Whitfield",
      "CITY Oakland",
    ]);
    expect(found("The Old Mill, Stowe, VT", QUESTION)).toEqual(["ADDR Old Mill", "CITY Stowe"]);
  });
});

describe("the state after a town stays readable", () => {
  it.each([
    "Dana Whitfield, 2245 Lakeshore Ave, Oakland CA 94606",
    "Dana Whitfield, Atlanta, Georgia",
  ])("%j", (reply) => {
    const matches = found(reply, "What's your name and home address?");
    expect(matches.filter((match) => /^\w+ (?:CA|Georgia)$/.test(match))).toEqual([]);
  });

  it("and a person called Georgia does not", () => {
    expect(found("My wife Georgia Whitfield")).toEqual(["NAME Georgia", "NAME Whitfield"]);
  });
});
