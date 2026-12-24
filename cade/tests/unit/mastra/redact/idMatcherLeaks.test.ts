import { describe, expect, it } from "vitest";
import { findAllIds, maskIds } from "../../../../src/mastra/redact/find";
import { numbersIn } from "./numbers";

/*
 * Tax IDs that once reached the model: next to a comma, after a word that is
 * also a state code, under a form's ZIP or phone header, in an unusual
 * spelling. Each row names the digits that must be gone from the masked text.
 * SSNs use area 666, which the SSA never issues.
 */

const SSN = "666-12-3456";
const SSN9 = "666123456";
const SPOUSE = "666-98-7654";
const EIN = "12-3456789";
const EIN9 = "123456789";

const mask = (text: string, context = "") => maskIds([text], [context]).texts[0];
const digits = (text: string) => text.replace(/\D/g, "");
const leaked = (masked: string, ...ids: string[]) =>
  ids.filter((id) => digits(masked).includes(digits(id)));

describe("an ID that touches a comma or a period next to a digit", () => {
  it.each<[string, string[]]>([
    [`Jane Doe,${SSN},85000`, [SSN]],
    [`Jane Doe,${SSN},85000.00`, [SSN]],
    [`SSN ${SSN},1980-01-02`, [SSN]],
    [`dependents: ${SSN},${SPOUSE}`, [SSN, SPOUSE]],
    [`EIN ${EIN},12-9876543`, [EIN, "12-9876543"]],
    [`SSN,Wages\n${SSN},85000`, [SSN]],
    [`${SSN9},85000`, [SSN9]],
    [`85000,${SSN}`, [SSN]],
    [`[${SSN9},85000]`, [SSN9]],
    [`{"values":[${SSN9},666987654]}`, [SSN9, "666987654"]],
    [`SSN is ${SSN}.2024 wages were 5000`, [SSN]],
    [`SSN ${SSN}.5`, [SSN]],
  ])("%j", (text, ids) => {
    expect(leaked(mask(text), ...ids)).toEqual([]);
  });

  it("keeps the amounts beside it", () => {
    expect(mask(`Spouse,${SSN},85000.00`)).toBe("Spouse,[SSN-1],85000.00");
    expect(mask(`[${SSN9},85000]`)).toBe("[[SSN-1],85000]");
  });

  it("also when the filing already holds the number", () => {
    const known = [{ kind: "SSN" as const, value: SSN }];
    const found = findAllIds(`Spouse,${SSN},85000`, known);
    expect(found.map((match) => match.value)).toEqual([SSN]);
  });
});

describe("an ID between slashes, periods or long dashes", () => {
  it.each<[string, string[]]>([
    [`Jane Doe/${SSN}/1980-01-02`, [SSN]],
    [`${SSN}/${SPOUSE}`, [SSN, SPOUSE]],
    [`My number is ${SSN}\u2014that's it`, [SSN]],
    [`mine\u2014${SSN}\u2014and hers`, [SSN]],
    [`${EIN}\u2014Acme Corp`, [EIN]],
    [`Acme Corp/${EIN}`, [EIN]],
    [`Smith.${SSN}`, [SSN]],
    [`${SSN}-Jane`, [SSN]],
    [`${SSN}-1980-01-02`, [SSN]],
    [`Jane ${SSN}\u201401/02/1980`, [SSN]],
    [`Jane ${SSN}\u20145 kids`, [SSN]],
    [`${EIN}\u201485 employees`, [EIN]],
    [`In this order: ${SSN}, ${SPOUSE}`, [SSN, SPOUSE]],
    [`spouse-${SSN}`, [SSN]],
    [`daughter Lily-${SSN}, son Max-${SPOUSE}`, [SSN, SPOUSE]],
    [`Me-${SSN}`, [SSN]],
    [`WIFE-${SSN}, son LEO-${SPOUSE}`, [SSN, SPOUSE]],
    [`Child1-${SSN}, Child2-${SPOUSE}`, [SSN, SPOUSE]],
    [`${SSN9}-Jane`, [SSN9]],
    [`SSN 666\u00AD-12-3456`, [SSN]],
    [`ssn-${SSN}`, [SSN]],
  ])("%j", (text, ids) => {
    expect(leaked(mask(text), ...ids)).toEqual([]);
  });

  it.each([`TXN-${SSN}`, `S1-${EIN}`, `${SSN}-01`, `Recipient policy POL-${SSN}`, `Order-${SSN}`])(
    "but not inside an identifier: %j",
    (text) => expect(numbersIn(text)).toEqual([]),
  );
});

describe("nine digits after a word that is also a state code, or after another field's name", () => {
  it.each<[string, string]>([
    [`OK, ${SSN9}`, "What is your Social Security number?"],
    [`OK ${SSN9}`, "And your spouse's SSN?"],
    [`CA ${SSN9}`, "W-2 employee SSN"],
    [`OK ${EIN9}`, "What is the employer's EIN?"],
    /* The question ends on a phone, ZIP or control number, and still asked for the SSN. */
    [SSN9, "What's your SSN? Also your phone number"],
    [SSN9, "Please give me your SSN and then your zip"],
    [SSN, "SSN first, then the W-2 control number"],
  ])("%j answering %j", (text, context) => {
    expect(leaked(mask(text, context), SSN9, EIN9)).toEqual([]);
  });

  it.each([
    `My SSN: OK, ${SSN9}`,
    `SSN OK ${SSN9}`,
    `OK, ${SSN9}`,
    `My ID ${SSN9}`,
    `ID ${SSN9}`,
    `employee ID ${SSN9}`,
    `SSN or ID ${SSN9}`,
    `My social ID ${SSN9}`,
    `SSN for DE ${SSN9}`,
    `Federal ID ${EIN9}`,
    `Fed ID ${EIN9}`,
    `Payer ID ${EIN9}`,
    `State ID ${EIN9}`,
    `Acme CO ${EIN9}`,
    `HI ${SSN9}`,
    `OH, ${SSN9}`,
  ])("%j", (text) => {
    expect(leaked(mask(text), SSN9, EIN9)).toEqual([]);
  });

  it("also when the filing already holds the number", () => {
    const known = [{ kind: "SSN" as const, value: SSN9 }];
    expect(findAllIds(`OK, ${SSN9}`, known)).toHaveLength(1);
    expect(findAllIds(`My ID ${SSN9}`, known)).toHaveLength(1);
  });

  /* An address has a place name and a comma before the state code. */
  it.each([
    "Oakland, CA 946061234",
    "Oakland, CA 94606-1234",
    "Boise, ID 837021234",
    "zip 946061234",
  ])("still leaves the ZIP+4 in %j alone", (text) => expect(numbersIn(text)).toEqual([]));
});

describe("an ID on the line under a form header that ends in ZIP, phone or a box label", () => {
  it.each([
    ["Employer's name, address, and ZIP code\n84-2917463", "84-2917463"],
    ["B Partnership's name, address, city, state, ZIP\n\n\n 75-2849317", "75-2849317"],
    ["Payer's phone\n84-2917463", "84-2917463"],
    ["Employee's address and ZIP code\n666-47-3826", "666-47-3826"],
    ["Recipient's telephone\n666 47 3826", "666 47 3826"],
  ])("%j", (text, id) => {
    expect(leaked(mask(text), id)).toEqual([]);
  });

  it("also when the filing already holds the number", () => {
    const known = [{ kind: "EIN" as const, value: "84-2917463" }];
    expect(findAllIds("Employer's name, address, and ZIP code\n84-2917463", known)).toHaveLength(1);
  });
});

describe("less common spellings of a tax ID", () => {
  it.each<[string, string]>([
    ["My SSN is 666  12  3456", SSN],
    ["My SSN is 666\t12\t3456", SSN],
    ["My SSN is 666\n12\n3456", SSN],
    ["My SSN is 666/12/3456", SSN],
    ["My SSN is 666_12_3456", SSN],
    ["My SSN is 666\u200B12\u200B3456", SSN],
    ["My SSN is 666-123456", SSN],
    ["My SSN is 66612-3456", SSN],
    ["My SSN is 666 123456", SSN],
    ["SSN 666 123 456", SSN],
    ["SSN666123456", SSN],
    ["SSN666-12-3456", SSN],
    ["ssn_666123456", SSN],
    ["ssn_666-12-3456", SSN],
    ["SSN _666-12-3456_", SSN],
    ["SSN: 666-12-3456a", SSN],
    ["Social security number (SSN) 666 123 456", SSN],
    ["SSN for Jane Doe 666 123456", SSN],
    ["**SSN:** 666 123 456", SSN],
    ["Taxpayer SSN | 666 123 456", SSN],
    ["SSNs: 666 123 456", SSN],
    ["SSN for Jane Doe 66612-3456", SSN],
    ["666 123 456 is my SSN", SSN],
    ["666 123 456 (SSN)", SSN],
    ["EIN: 12 3456789", EIN],
    ["EIN 12.3456789", EIN],
    ["EIN123456789", EIN],
    ["ID#666123456", SSN],
    ["ID #666-12-3456", SSN],
    ["for your reference: 666-12-3456", SSN],
    /* With no label: the written shape is enough, also with one dash left out. */
    ["666/12/3456", SSN],
    ["666_12_3456", SSN],
    ["Number: 666-123456", SSN],
  ])("%j", (text, id) => {
    expect(leaked(mask(text), id)).toEqual([]);
  });

  /* A row pasted from a web table, and an address that a page may break after its dot. */
  it("finds each value where a space of no width is all that parts it from the next", () => {
    const cells = ["Okonedo Adeyemi", "SSN", "666-98-7654", "2025", "(720) 555-0158", "45,000.00"];
    expect(mask([...cells, "EIN 98-7654321", "1. Wages"].join("\u200B"))).toMatch(
      /^[^\u200B]+\u200BSSN\u200B\[SSN-1\]\u200B2025\u200B\[PHONE-1\]\u200B45,000\.00\u200BEIN \[EIN-1\]\u200B1\. Wages$/,
    );
    expect(mask("born April 12, 1982\u200B2025 dana@example\u200B.com")).toBe(
      "born [DOB-1982-1]\u200B2025 [EMAIL-1]",
    );
    expect(mask("EIN 98-\u200B7654321, SSN 66698\u200B7654")).toBe("EIN [EIN-1], SSN [SSN-1]");
  });

  it("maps a match back onto the text when zero-width characters were skipped", () => {
    const text = "a\u200Bb SSN 666\u200B12\u200B3456 and 666-98-7654\u200B.";
    const [first, second] = numbersIn(text);
    expect(text.slice(first.start, first.end)).toBe("666\u200B12\u200B3456");
    expect(text.slice(second.start, second.end)).toBe("666-98-7654");
    expect(mask(text)).toBe("a\u200Bb SSN [SSN-1] and [SSN-2]\u200B.");
  });

  /*
   * Without a label of their own these groupings are left alone: a ZIP+4, three
   * cells of a pasted table, two amounts. A label, or the filing already
   * holding the number, covers them (rows above; idMatcher.test.ts).
   */
  it.each([
    "94606-1234",
    "100\t25\t3000",
    "125  50  1200",
    "45000 1250",
    "100 250 300",
    "666 123456",
    /* Near a label is not enough: the label must introduce the number. */
    "The EIN is on file. Rent was 850 123 456",
    "SSN on file, Oakland CA 94606-1234",
    "EIN is on the W-2 and I paid 45000 1250",
  ])("leaves the unlabeled groups %j alone", (text) => expect(numbersIn(text)).toEqual([]));
});

describe("a number sign right before a written tax ID", () => {
  it.each<[string, string[]]>([
    ["SS #666-12-1111", ["666-12-1111"]],
    ["Soc. Sec. #666-12-2222", ["666-12-2222"]],
    ["Mine is #666-12-3333 and hers is #666-98-4444", ["666-12-3333", "666-98-4444"]],
    ["Fed ID #12-3456001", ["12-3456001"]],
    ["The employer's number is #12-3456002", ["12-3456002"]],
    ["S.S.N. #666-12-3456", [SSN]],
    ["#666-12-3456", [SSN]],
    ["W-2 box a #666-12-3456", [SSN]],
    ["Payer's #12-3456789", [EIN]],
  ])("%j", (text, ids) => {
    expect(leaked(mask(text), ...ids)).toEqual([]);
  });

  /* Nine bare digits after a sign or a reference word are still an order or item number. */
  it.each(["Order #666123456", "item #666123456", "Ref: 666123456"])("leaves %j alone", (text) =>
    expect(numbersIn(text)).toEqual([]),
  );
});

describe("an SSN with the SSA's claim-number suffix (SSA-1099 box 2)", () => {
  it.each([
    "MAGNUS E HALVORSEN-NG 666-47-3826-A",
    `2 Beneficiary's SSN (Claim Number)\n\n\n MAGNUS E HALVORSEN-NG${" ".repeat(95)}666-47-3826-A`,
    "Beneficiary's SSN (Claim Number) 666-47-3826A",
    "My Social Security claim number is 666-47-3826A",
    "666-47-3826-C1",
  ])("%j", (text) => {
    const [match, ...more] = numbersIn(text);
    expect(match).toMatchObject({ kind: "SSN", value: "666-47-3826" });
    expect(more).toEqual([]);
  });
});

describe("a masked SSN", () => {
  it.each([
    ["RECIPIENT'S TIN\nXXX-XX-3826", "RECIPIENT'S TIN\n[SSN-1]"],
    ["Tax ID (last 4 only): ***-**-3826", "Tax ID (last 4 only): [SSN-1]"],
    ["TIN: xxx-xx-3826 SSN: 666-47-3826", "TIN: [SSN-1] SSN: [SSN-1b]"],
  ])("%j is one token", (text, masked) => {
    expect(mask(text)).toBe(masked);
  });

  it.each(["TIN: ***-**-****", "ref AXXX-XX-1234 and XXX-XX-12345"])("leaves %j alone", (text) =>
    expect(numbersIn(text)).toEqual([]),
  );
});

describe("a labeled account number longer than 17 characters", () => {
  it.each([
    ["Account number: FRT-FILE-2024-3829", "Account number: [ACCT-1]"],
    [
      "Account number (see instructions)\nFRT-FILE-2024-3829",
      "Account number (see instructions)\n[ACCT-1]",
    ],
    [
      "Account number (see instructions)\nCSRO-RFD-2024-374291",
      "Account number (see instructions)\n[ACCT-1]",
    ],
    ["Account number: 123456789012345678", "Account number: [ACCT-1]"],
    ["Account number 1234 5678 9012-", "Account number [ACCT-1]-"],
    ["Account number 1234 5678 9012-Jane", "Account number [ACCT-1]-Jane"],
    ["Account number 1234 5678 9012-01", "Account number [ACCT-1]"],
    ["Account number: 1234567890123456789012", "Account number: [ACCT-1]"],
  ])("%j is one whole token", (text, masked) => {
    expect(mask(text)).toBe(masked);
  });

  it("is never cut into a clear part and a token", () => {
    expect(numbersIn("Account number: FRT-FILE-2024-3829-0000-1111-2222")).toEqual([]);
  });
});
