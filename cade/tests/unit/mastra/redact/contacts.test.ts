import { describe, expect, it } from "vitest";
import { findAllIds, findIds, findKnownValues, maskIds } from "../../../../src/mastra/redact/find";
import { replyContext } from "../../../../src/mastra/redact/idQuestion";
import { KINDS } from "../../../../src/mastra/redact/kinds";
import { heldIdsIn } from "../../../../src/mastra/redact/outboundCheck";
import { Names } from "../../../../src/mastra/redact/tokens";
import { numbersIn } from "./numbers";

/*
 * Phone numbers and email addresses: what is one, what is a public line, and
 * what a held one looks like in another text. Every number is in the 555-01xx
 * range that no one has, or is printed by the IRS, the SSA or the FTB.
 */

const found = (text: string, context = "") =>
  numbersIn(text, context).map(({ kind, value }) => `${kind}:${value}`);
const answered = (reply: string, message: string) => found(reply, replyContext(message));

/*
 * The cases of an earlier redaction tool. Two outcomes differ on purpose: that
 * tool passed over a number with no label and one with no separators, and this
 * one covers both. The rest is the same.
 */
describe("an earlier tool's phone and email cases", () => {
  it.each<[string, string[]]>([
    ["Phone: (303) 555-0142", ["PHONE:(303) 555-0142"]],
    [
      "Daytime phone: (720) 555-0152 Email: x@example.net",
      ["PHONE:(720) 555-0152", "EMAIL:x@example.net"],
    ],
    ["Telephone (877) 555-0141", ["PHONE:(877) 555-0141"]],
    ["Tel. 303-555-0100", ["PHONE:303-555-0100"]],
    ["Phone: 972-555-0120", ["PHONE:972-555-0120"]],
    ["Phone: 972.555.0120", ["PHONE:972.555.0120"]],
    ["Fax: 1-800-555-0199", ["PHONE:1-800-555-0199"]],
    ["To order forms, call 1-800-829-3676. For tax questions,\ncall 1-800-829-1040.", []],
    ["For questions about your benefits, call SSA at 1-800-772-1213 (TTY 1-800-325-0778).", []],
    ["PAYER'S name, street address, and telephone no.\ncall 1-800-829-1040", []],
    ["Phone: 666-12-3456", ["SSN:666-12-3456"]],
    ["Phone number as shown on the original return: (303) 555-0142", ["PHONE:(303) 555-0142"]],
    ["Email: magnus.hng@example.net", ["EMAIL:magnus.hng@example.net"]],
    [
      "send to l.b+tax@mail.cascadewp.example.com today",
      ["EMAIL:l.b+tax@mail.cascadewp.example.com"],
    ],
    ["reach me at jd@example.org", ["EMAIL:jd@example.org"]],
    ["Contact jd@example.org.", ["EMAIL:jd@example.org"]],
    ["meet @ noon", []],
    ["user@localhost", []],
    /* Covered here and not there. */
    ["contact accounting at 972-555-0120", ["PHONE:972-555-0120"]],
    ["Phone: 3035550142", ["PHONE:3035550142"]],
  ])("%j", (text, values) => expect(found(text)).toEqual(values));
});

describe("a phone number", () => {
  it.each<[string, string[]]>([
    ["call 415-555-0134", ["415-555-0134"]],
    ["(415) 555-0134", ["(415) 555-0134"]],
    ["(415)555-0134", ["(415)555-0134"]],
    ["1-415-555-0134", ["1-415-555-0134"]],
    ["+1 415 555 0134", ["+1 415 555 0134"]],
    ["+44 20 7946 0958", ["+44 20 7946 0958"]],
    ["my cell is 4155550134 and my wife's is 4155550135", ["4155550134", "4155550135"]],
    ["4155550134 is my cell", ["4155550134"]],
    ["4155550134 (mobile)", ["4155550134"]],
    ["text me at 4155550134", ["4155550134"]],
    ["Phone 415-555-0134 or 555-0135", ["415-555-0134", "555-0135"]],
    ["Tel: 415-555-0134 x45", ["415-555-0134 x45"]],
    ["ph: 415-555-0134", ["415-555-0134"]],
    ["415\u2013555\u20130134", ["415\u2013555\u20130134"]],
    ["My checking phone is 2025550155", ["2025550155"]],
    ['{"phone":"4155550134","homePhone": 4155550135}', ["4155550134", "4155550135"]],
    ['{"phoneNumber":"4155550134"}', ["4155550134"]],
    /* A bank writes no account number this way, but a label of another kind leaves it no less a number to cover. */
    ["account number 415-555-0134", ["415-555-0134"]],
    ["Firm's EIN 12-3456789   Phone no. (303) 555-0104", ["12-3456789", "(303) 555-0104"]],
  ])("%j", (text, values) => expect(findIds(text).map(({ value }) => value)).toEqual(values));

  it.each([
    "Order 512-555-0134",
    "invoice 5125550134",
    "wages 713 555 0123",
    "the phone bill was 1250",
    "Phone no.",
    "UPC 012-345-6789",
    "Customer service phone number 10 Amount allocable to IRR   11 1st year of desig.",
    "$415-555-0134",
    "Oakland, CA 94606-1234",
    "paid 4155550134",
  ])("is not in %j", (text) => expect(found(text)).toEqual([]));
});

describe("a public line", () => {
  it.each([
    "TTY/TDD: 1-800-829-4059",
    "IRS telephone: 800-829-1040",
    "Phone: 1-800-829-1040",
    "Outside the U.S., call 267-941-1000 (not toll free) or the FTB at 916-845-6500.",
    "call the information reporting customer service site at 866-455-7438 or 304-263-8700",
    /* Any toll-free number in a sentence, whoever it belongs to. */
    "For telephone assistance, call 1-800-555-0188",
    "Questions? Call us at 888-555-0188.",
  ])("stays: %j", (text) => expect(found(text)).toEqual([]));

  it("stays in a phone field and in the box of a payer", () => {
    expect(found("800-829-1040", "phone")).toEqual([]);
    expect(found("call 1-800-555-0188", "payers name and telephone no")).toEqual([]);
  });

  it("is covered when a phone label is its own: a payer's number", () => {
    expect(found("Phone: 1-800-555-0188")).toEqual(["PHONE:1-800-555-0188"]);
    expect(
      found(
        "Example Trust\n12 Main St\nHouston, TX 77002\n1-800-555-0188",
        "payers name street address city or town and telephone no",
      ),
    ).toEqual(["PHONE:1-800-555-0188"]);
  });
});

describe("a phone number that answers Cade", () => {
  it.each<[string, string, string[]]>([
    ["4155550134", "What's your phone number?", ["PHONE:4155550134"]],
    ["it's 415 555 0134", "What's your occupation and phone number?", ["PHONE:415 555 0134"]],
    ["555-0134", "What's a daytime phone for the return?", ["PHONE:555-0134"]],
    [
      "nurse, 4155550134",
      "I still need:\n- your occupation\n- your phone number",
      ["PHONE:4155550134"],
    ],
    [
      "4155550134",
      "That phone number has 11 digits. Can you double-check it?",
      ["PHONE:4155550134"],
    ],
    ["4155550134", "What did your phone cost you?", []],
    ["wages were 85000", "What's your phone number?", []],
  ])("%j to %j", (reply, message, values) => expect(answered(reply, message)).toEqual(values));

  it("in digits alone may be the account number the message asks for too, and fits both fields", () => {
    const message = "What are your account number and your phone number?";
    const [match] = findIds("4455667788", replyContext(message));
    expect([match.kind, match.also]).toEqual(["ACCT", "PHONE"]);
  });
});

describe("an email address", () => {
  it.each<[string, string[]]>([
    [
      'o\'neil@example.com, "dana@example.com" <dana_r@ex-ample.co.uk>',
      ["o'neil@example.com", "dana@example.com", "dana_r@ex-ample.co.uk"],
    ],
    ["mailto:dana@example.com?subject=W-2", ["dana@example.com"]],
    ["statement_dana@example.com_2025.pdf", ["statement_dana@example.com"]],
    ["dana@example.com-2025", ["dana@example.com-2025"]],
    ["josé.muñoz@example.com", ["josé.muñoz@example.com"]],
    /* As a scan gives it, after its label only. */
    ["Email address: dana @example.com", ["dana @example.com"]],
    ["email: dana.reyes@example. com", ["dana.reyes@example. com"]],
  ])("%j", (text, values) => expect(findIds(text).map(({ value }) => value)).toEqual(values));

  it.each(["100 XYZ Common @ 38.40", "BUY 50 @ mkt.close", "@dana on the forum", "a@b"])(
    "is not in %j",
    (text) => expect(found(text)).toEqual([]),
  );
});

describe("a phone number on file", () => {
  const known = [
    { kind: "PHONE" as const, value: "(713) 555-0123" },
    { kind: "PHONE" as const, value: "555-0199" },
  ];
  it.each([
    "7135550123",
    "713-555-0123",
    "713.555.0123",
    "713 555 0123",
    "1-713-555-0123",
    "+1 (713) 555-0123",
    "+17135550123",
    "$7135550123",
    "order 7135550123",
    "(713)\n555-0123",
    "555-0199",
  ])("is found as %j", (text) => {
    const [span, ...more] = findKnownValues(text, known);
    expect(text.slice(span.start, span.end)).toBe(text.replace(/^(?:\$|order )/, ""));
    expect(more).toEqual([]);
  });

  it.each(["17135550123456", "97135550123", "555 01 99", "5550199", "713-555-0124"])(
    "is not in %j",
    (text) => expect(findKnownValues(text, known)).toEqual([]),
  );
});

describe("two spellings of one", () => {
  const token = (kind: "PHONE" | "EMAIL", first: string, second: string) => {
    const names = new Names();
    names.give(kind, first);
    return names.give(kind, second).token;
  };
  it("share a number", () => {
    expect(token("PHONE", "(713) 555-0123", "+1 713-555-0123 ext. 4")).toBe("[PHONE-1b]");
    expect(token("PHONE", "(713) 555-0123", "713-555-0124")).toBe("[PHONE-2]");
    expect(token("EMAIL", "Dana@Example.com", "dana@example.com")).toBe("[EMAIL-1b]");
    expect(token("EMAIL", "dana@example.com", "dana@example.org")).toBe("[EMAIL-2]");
  });
});

describe("what a field gets", () => {
  const { inField } = KINDS.PHONE;
  it.each([
    ["(713) 555-0123", "713-555-0123"],
    ["7135550123", "713-555-0123"],
    ["+1 713.555.0123", "713-555-0123"],
    ["1-713-555-0123 x45", "713-555-0123"],
    ["+44 20 7946 0958", "+44 20 7946 0958"],
  ])("%j gives %j", (value, field) => expect(inField!(value, [])).toBe(field));

  it.each([
    ["555-0123", "has no area code"],
    ["71355501234", "does not have ten digits"],
  ])("%j is refused, without the number", (value, why) => {
    expect(() => inField!(value, [])).toThrow(
      `This phone number ${why}, so nothing was done. Leave the field out if the tool allows it, or ask the taxpayer for the number with its area code.`,
    );
  });
});

describe("the outbound check", () => {
  const known = [
    { kind: "PHONE" as const, value: "(713) 555-0123" },
    { kind: "PHONE" as const, value: "+1 832-555-0177 x4" },
    { kind: "PHONE" as const, value: "555-0199" },
    { kind: "EMAIL" as const, value: "Dana.Reyes@example.com" },
  ];

  it.each<[string, unknown, number]>([
    ["a phone as written", "at (713) 555-0123", 1],
    ["in other groups", "713.555.0123, 713 555 0123 and 7135550123", 3],
    ["one first written with an extension", { phone: 8325550177 }, 1],
    ["one with no area code", "555-0199", 0],
    ["an address in either case", "dana.reyes@EXAMPLE.com", 1],
    ["tokens", "[PHONE-1] and [EMAIL-1]", 0],
    ["a longer number", "97135550123", 0],
  ])("counts %s", (_, request, count) => expect(heldIdsIn(request, known)).toBe(count));

  /* Otherwise an honest turn would be stopped. */
  const written = [
    "(713) 555-0123",
    "713-555-0123",
    "7135550123",
    "1.713.555.0123",
    "832-555-0177",
    "dana.reyes@example.com",
    "DANA.REYES@EXAMPLE.COM",
  ];
  const around: Array<(value: string) => string> = [
    (value) => value,
    (value) => `it is ${value}, as before`,
    (value) => `$${value}.00`,
    (value) => `Order ${value}`,
    (value) => `scan_${value}_2025.pdf`,
    (value) => `x${value}x`,
    (value) => `{"wages":"${value}"}`,
    (value) => `'${value}'`,
    (value) => `-${value}-`,
  ];
  it.each(around.flatMap((write) => written.map((value) => [write(value)])))(
    "has nothing to find in %j once it is tokenized",
    (text) => {
      let shown = text;
      for (const { start, end } of findAllIds(text, known).reverse()) {
        shown = `${shown.slice(0, start)}[T]${shown.slice(end)}`;
      }
      expect(heldIdsIn(shown, known)).toBe(0);
    },
  );
});

it("an Ask question gets tokens of its own, and the answer the values", () => {
  const masked = maskIds(["I'm dana@example.com, phone 713-555-0123. Who can claim me?"]);
  expect(masked.texts).toEqual(["I'm [EMAIL-1], phone [PHONE-1]. Who can claim me?"]);
  expect(masked.restore("We'd call [PHONE-1].")).toBe("We'd call 713-555-0123.");
});
