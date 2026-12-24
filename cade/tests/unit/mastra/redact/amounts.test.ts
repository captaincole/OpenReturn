import { describe, expect, it } from "vitest";
import { amountsIn } from "../../../../src/mastra/redact/amounts";
import { findAllIds, type IdMatch } from "../../../../src/mastra/redact/find";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";
import type { Kind } from "../../../../src/mastra/redact/kinds";

/*
 * No rule of any kind may cover, cut or change an amount (redact/find.ts, besideAmounts). Each
 * amount here stands where each family of rules looks for its values: by a label, in a field,
 * in an answer, in an address, and beside values that are on file already.
 */

const AMOUNTS = `$500|$ 75|$1,250|$1,250.40|38,214|38,214.55|412.18|0.50|1,234,567.89|$12.5|$1.2M|$80k|\u20AC1,250`;
const TEXTS: Array<[string, string?]> = [
  ["Fidelity @", "Which banks paid you interest, and how much?"],
  ["Fidelity @", "Who paid you the interest?"],
  ["Red Cross @ and Goodwill @", "Which charities did you give to and how much?"],
  ["Ally @, Chase @", "Which banks paid you interest?"],
  ["Ally - @\nChase - @", "I need:\n1. The payer's name\n2. The amount"],
  ["@ from Okonedo Dental", "Which employers did you have?"],
  ["Okonedo Adeyemi @", "What's your spouse's name?"],
  ["@", "What's your account number?"],
  ["@", "What's your street address, city and ZIP code?"],
  ["12 Elm Street @ Denver", "Where do you live?"],
  ["@", "payer name"],
  ["@", "account number"],
  ["@", "zip code"],
  ["@", "policy number"],
  ["Okonedo Mineral Partners LP @"],
  ["Employer: Okonedo Dental @"],
  ["a W-2 from Kroger @ and a 1099 from Target @"],
  ["my wife Okonedo Adeyemi @, our son Theo @"],
  ["Your signature Okonedo Adeyemi @"],
  ["Name    Okonedo Adeyemi    @"],
  ["12 Elm Street, Denver, CO 80212 @"],
  ["12 Elm Street  @\nDenver  CO  @"],
  ["Denver, CO @"],
  ["City    @\nZIP code    @"],
  ["SSN 666-12-3456 @, EIN 12-3456789 @"],
  ["SSN @"],
  ["Checking account number @, routing number @"],
  ["Policy number @, member ID @, policy @"],
  ["Phone 512-555-0142 @, date of birth 4/12/1982 @"],
  ["RECIPIENT'S name    PAYER'S name\n@    @"],
];

const known: Array<{ kind: Kind; value: string }> = [
  { kind: "ORG", value: "Fidelity 38" },
  { kind: "NAME", value: "Okonedo" },
  { kind: "ACCT", value: "1250" },
  { kind: "ACCT", value: "412-18" },
  { kind: "ID", value: "38214" },
  { kind: "ZIP", value: "38214" },
  { kind: "CITY", value: "Denver" },
];
const touched = (text: string, matches: IdMatch[]) =>
  matches
    .filter((match) => amountsIn(text).some((at) => match.start < at.end && match.end > at.start))
    .map(({ kind, value }) => `${kind} ${value}`);

describe("an amount is never touched", () => {
  /* The digits behind the comma and the year make nine. */
  it("keeps an amount with cents before a year", () => {
    expect(findAllIds("Refund $1,234.56 2024", [])).toEqual([]);
  });

  it.each(TEXTS)("%j to %j", (form, context = "") => {
    const asked = /[?\n]/.test(context) ? replyContext(context) : context;
    for (const amount of AMOUNTS.split("|")) {
      const text = form.replaceAll("@", amount);
      expect(amountsIn(text), text).toHaveLength(form.split("@").length - 1);
      expect(touched(text, findAllIds(text, [], asked)), text).toEqual([]);
      expect(touched(text, findAllIds(text, known, asked)), text).toEqual([]);
    }
  });

  it("and what stands around it is still hidden", () => {
    const orgs = (text: string, question: string) =>
      findAllIds(text, [], replyContext(question)).map(({ kind, value }) => `${kind} ${value}`);
    const HOW_MUCH = "Which charities did you give to and how much?";
    expect(orgs("Red Cross $500 and Goodwill $200", HOW_MUCH)).toEqual([
      "ORG Red Cross",
      "ORG Goodwill",
    ]);
    expect(orgs("Okonedo Relief 38,214.55", HOW_MUCH)).toEqual(["ORG Okonedo Relief"]);
    expect(orgs("Ally 412.18 and Chase 20", "Which banks paid you interest?")).toEqual([
      "ORG Ally",
      "ORG Chase",
    ]);
  });
});

/* The last gate counts these as numbers on file, however they are written. */
it.each(["$666-12-3456", "$666123456", "666123456.00", "666.12.3456"])(
  "%s is a number and no amount",
  (text) => {
    expect(amountsIn(text)).toEqual([]);
    const held = [{ kind: "SSN" as const, value: "666-12-3456" }];
    expect(findAllIds(text, held)).toHaveLength(1);
  },
);
it.each(["okonedo12.50@example.com", "Dana,12,345 Oak Street", "1,2345", "4.12.1982", "v1.250.40"])(
  "%s holds no amount",
  (text) => expect(amountsIn(text)).toEqual([]),
);
