import { describe, expect, it } from "vitest";
import { findAllIds, findKnownValues, maskIds } from "../../../../src/mastra/redact/find";
import { isIdField, labelFromKey, tokenFitsField } from "../../../../src/mastra/redact/idFields";
import {
  abaChecksumValid,
  plainNumber,
  plainText,
  ssnFamilyKind,
} from "../../../../src/mastra/redact/idText";
import { numbersIn } from "./numbers";

/*
 * Every test SSN uses area 666: never issued, never a real person, and not 9xx
 * (which is the ITIN branch). 011000015 and 021000021 are published bank routing
 * numbers that pass the ABA checksum.
 */

const masked = (texts: string[], contexts?: string[]) => maskIds(texts, contexts).texts;
const kinds = (text: string, context?: string) =>
  numbersIn(text, context).map(({ kind, value }) => `${kind}:${value}`);

describe("findIds finds ID numbers", () => {
  it.each([
    ["my SSN is 666-12-3456", ["SSN:666-12-3456"]],
    ["my spouse's social is 666 12 3456", ["SSN:666 12 3456"]],
    ["666123456", ["SSN:666123456"]],
    ["Wife: Dana, 666-55-1234, born 1990", ["SSN:666-55-1234"]],
    ["ssn:666-12-3456.", ["SSN:666-12-3456"]],
    ["(666-12-3456)", ["SSN:666-12-3456"]],
    ["ITIN 912-70-1234", ["ITIN:912-70-1234"]],
    ["912-55-1234", ["ITIN:912-55-1234"]],
    ["her number is 912-93-1234", ["ATIN:912-93-1234"]],
    /* 9xx outside the ITIN middles is still covered, as an SSN. */
    ["912-40-1234", ["SSN:912-40-1234"]],
    /* Never issued, but written or called an SSN: one misread or mistyped digit away from someone's. */
    ["SSN 000-12-3456", ["SSN:000-12-3456"]],
    ["666-00-3456", ["SSN:666-00-3456"]],
    ["SSN 666120000", ["SSN:666120000"]],
    /* Groups that a PDF parts with a stray space. */
    ["666-47-382 6", ["SSN:666-47-382 6"]],
    ["SSN: 6 6 6 4 7 3 8 2 6", ["SSN:6 6 6 4 7 3 8 2 6"]],
    ["SSN | 666 | 47 | 3826 |", ["SSN:666 | 47 | 3826"]],
    ["employer EIN 12-3456789", ["EIN:12-3456789"]],
    ["12-3456789", ["EIN:12-3456789"]],
    ["EIN: 123456789", ["EIN:123456789"]],
    ["tax id 666121234", ["TIN:666121234"]],
    ["Tax ID 666121234", ["TIN:666121234"]],
    ["Tax ID 666-12-3456", ["SSN:666-12-3456"]],
    ["Employer ID 12-3456789", ["EIN:12-3456789"]],
    ["EIN #12-3456789", ["EIN:12-3456789"]],
    ["Direct deposit 011000015,44556677", ["RTN:011000015", "ACCT:44556677"]],
    ["routing number 011000015", ["RTN:011000015"]],
    ["direct deposit to ABA 021000021", ["RTN:021000021"]],
    ["011000015 is my routing number", ["RTN:011000015"]],
    ["account number 12345678901", ["ACCT:12345678901"]],
    ["acct: 0001234-5678", ["ACCT:0001234-5678"]],
    ["checking account 123456789", ["ACCT:123456789"]],
    ["routing 011000015, account 9876543210", ["RTN:011000015", "ACCT:9876543210"]],
    [
      "routing number 011-000-015, account number 44-556-677",
      ["RTN:011-000-015", "ACCT:44-556-677"],
    ],
    ["RTN 011 000 015", ["RTN:011 000 015"]],
    ["011.000.015 is my routing number", ["RTN:011.000.015"]],
    ["me 666-12-3456 and my spouse 666-65-4321", ["SSN:666-12-3456", "SSN:666-65-4321"]],
    /* No label needed: a question with "claim" or "policy" in it is still covered. */
    ["Can I claim my mother? 666-12-3456", ["SSN:666-12-3456"]],
    ["Can I claim my mother? 666123456", ["SSN:666123456"]],
    ["Can I claim him? His number is 666-12-3456", ["SSN:666-12-3456"]],
    ["I'd like to claim my nephew Sam, 666-12-3456", ["SSN:666-12-3456"]],
    ["Policy question: my partner 666-12-3456", ["SSN:666-12-3456"]],
    ["reference: my partner's 666-12-3456", ["SSN:666-12-3456"]],
    ["for tracking purposes, Jamie's is 666-12-3456", ["SSN:666-12-3456"]],
    ["about my insurance policy. Also, Mom: 666-12-3456", ["SSN:666-12-3456"]],
    ["can you check 666-12-3456", ["SSN:666-12-3456"]],
    /* Bank numbers in the ways people write them. */
    ["routing 021000021 and checking 000123456789", ["RTN:021000021", "ACCT:000123456789"]],
    [
      "Chase routing 021000021, my checking is 123456789012",
      ["RTN:021000021", "ACCT:123456789012"],
    ],
    ["direct deposit 021000021 / 123456789012", ["RTN:021000021", "ACCT:123456789012"]],
    ["account #00456", ["ACCT:00456"]],
    ["direct deposit to 87654321", ["ACCT:87654321"]],
    ["direct deposit to X5-88", ["ACCT:X5-88"]],
    ["my checking account is A87654321.", ["ACCT:A87654321"]],
    ["routing 010000003 / B87654321", ["RTN:010000003", "ACCT:B87654321"]],
    ["checking 87654321", ["ACCT:87654321"]],
    ["For the policy: 666-34-5678 is my SSN.", ["SSN:666-34-5678"]],
    ["Claim number 666 34 5678 is my SSN.", ["SSN:666 34 5678"]],
    ["Order #666.34.5678 (SSN)", ["SSN:666.34.5678"]],
    ["W2-666-12-3456.pdf", ["SSN:666-12-3456"]],
    ["my_666123456_W2.pdf", ["SSN:666123456"]],
    ["1099_66-6666666.pdf", ["EIN:66-6666666"]],
    ["account #12345678", ["ACCT:12345678"]],
    ["account 1234 5678 9012", ["ACCT:1234 5678 9012"]],
    ["my savings is 4455667788", ["ACCT:4455667788"]],
    ["acct no. 4455667788", ["ACCT:4455667788"]],
    ["4455667788, checking", ["ACCT:4455667788"]],
    ["My routing is 011000015. Account: 021000021", ["RTN:011000015", "ACCT:021000021"]],
    ["021000021", ["RTN:021000021"]],
    /* Separators people paste or type on a phone. */
    ["SSN 666.12.3456", ["SSN:666.12.3456"]],
    ["SSN 666\u201312\u20133456", ["SSN:666\u201312\u20133456"]],
    ["SSN 666\u201412\u20143456", ["SSN:666\u201412\u20143456"]],
    ["SSN 666\u221212\u22123456", ["SSN:666\u221212\u22123456"]],
    ["SSN 666\u00a012\u00a03456", ["SSN:666\u00a012\u00a03456"]],
    ["SSN 666-12 3456", ["SSN:666-12 3456"]],
    ["SSN 666 - 12 - 3456", ["SSN:666 - 12 - 3456"]],
    /* Keys that hold a TIN keep their spelling. */
    ["self_employment.nec.tin-666-12-3456.form-1", ["SSN:666-12-3456"]],
    ["w2.ein-987654321", ["EIN:987654321"]],
    /* Masked to its last four: the whole form is one token, so the digits that still identify are covered. */
    ["SSN ***-**-1234", ["SSN:***-**-1234"]],
    ["SSN XXX-XX-1234", ["SSN:XXX-XX-1234"]],
    /* As the web page shows one, and a person may paste back. */
    ["yes, \u2022\u2022\u2022-\u2022\u2022-1234", ["SSN:\u2022\u2022\u2022-\u2022\u2022-1234"]],
    ["Account ***-**-4455", ["SSN:***-**-4455"]],
    /* A control, policy or claim NUMBER is a labeled identifier, whatever its shape. */
    ["Employee W-2 control number 666345678", ["ID:666345678"]],
    ["policy number 666-12-3456", ["ID:666-12-3456"]],
    ["policy number POL-12-2024", ["ID:POL-12-2024"]],
    ["claim number 2023-15", ["ID:2023-15"]],
    ["my driver\u2019s license is 38271946", ["ID:38271946"]],
    ["4d DL 38271946", ["ID:38271946"]],
    ["driver's licence no. D1234567, expires 08/23/2030", ["ID:D1234567"]],
    ["account number: CHK-12-2024", ["ACCT:CHK-12-2024"]],
    /* A phone number has no such area code, and a ZIP code no such label. */
    ["Account number: 101-448-2290", ["ACCT:101-448-2290"]],
    ["a/c no. 101 448 2290", ["ACCT:101 448 2290"]],
    ["Member ID: 88412-0957", ["ID:88412-0957"]],
    ["my policy is 88410227", ["ID:88410227"]],
    ["my policy is 250000, the premium 1,250", []],
    ["card number 4111 1111 1111 1111", ["ID:4111 1111 1111 1111"]],
    ["Claim no. 666-12-3456", ["ID:666-12-3456"]],
    ['{"controlNumber":"666345678","box1":666345678}', ["ID:666345678"]],
  ])("%s", (text, expected) => {
    expect(kinds(text)).toEqual(expected);
  });
});

describe("findIds takes a bare reply's label from the question it answers", () => {
  const ASKED = "What are your routing and account numbers?";
  it.each([
    ["021000021 / 4455667788", ASKED, ["RTN:021000021", "ACCT:4455667788"]],
    ["Sure: 021000021 and 4455667788", ASKED, ["RTN:021000021", "ACCT:4455667788"]],
    ["000123456789", ASKED, ["ACCT:000123456789"]],
    ["87654321", "Which checking account should receive the refund for 2025?", ["ACCT:87654321"]],
    ["B-0721", "Where should we send your direct deposit?", ["ACCT:B-0721"]],
    ["00456", "Interest recorded. Which checking account should receive it?", ["ACCT:00456"]],
    ["00456", "Which savings account earned interest?", ["ACCT:00456"]],
    ["It's 4455667788", "What's your account number?", ["ACCT:4455667788"]],
  ])("%s", (text, context, expected) => {
    expect(kinds(text, context)).toEqual(expected);
  });

  it.each([
    ["4500", "How much interest did the savings account earn?"],
    ["4500", "How much did account number [ACCT-1] earn?"],
    ["250000", "What was your checking account balance?"],
    ["It's 5200", "How much did you contribute to the retirement account?"],
  ])("keeps the amount %s when answering %s", (amount, question) => {
    expect(numbersIn(amount, question)).toEqual([]);
    expect(masked([question, amount], ["", question])).toEqual([question, amount]);
  });

  it("keeps an explicit request for an interest-bearing account number", () => {
    expect(kinds("00456", "What is the interest-bearing account number?")).toEqual(["ACCT:00456"]);
  });

  it("finds no account number without the question", () => {
    expect(kinds("It's 4455667788")).toEqual([]);
  });
});

describe("findIds leaves non-IDs alone", () => {
  it.each([
    ["fully masked SSN", "SSN ***-**-****"],
    ["last four only", "the last four are 3456"],
    ["money with comma", "wages of 123,456,789"],
    ["money with decimals", "$123456789.00 in box 1"],
    ["dollar sign", "$666123456"],
    ["decimal", "0.666123456"],
    ["ZIP+4", "Oakland, CA 94606-1234"],
    ["ZIP+4 without dash", "Oakland, CA 946061234"],
    ["zip label", "zip 946061234"],
    ["Idaho ZIP", "Boise, ID 837021234"],
    ["short postal code", "Checking in Boise, ID 83702"],
    ["Idaho ZIP plus four", "Boise, ID 83702-1234"],
    ["amount after EIN", "EIN on file. Wages $123,456,789"],
    ["amount near routing", "Routing confirmed, paid 123,456 dollars"],
    ["date", "opened 1990-01-15"],
    ["slash date", "on 01/15/1990"],
    ["short number", "box 12 code D 12345"],
    ["a blank SSN", "Never invent 000-00-0000 for an SSN"],
    ["an amount of nine digits that no SSN has", "SSN on file, sales 250000000"],
    [
      "an amount and the street number on the next line",
      "SSN on file. Social security tax 5,270.00\n1800 Example Road",
    ],
    ["the same with other cents", "SSN on file. Social security tax 270.12\n  1800 Example Road"],
    ["amounts in columns", "Social security tax withheld   15,111   937\n124 Example Street"],
    ["account label on a year", "account opened 2024"],
    ["ten digits", "1234567890"],
    ["uuid", "id 3f2a6661-2345-6789-abcd-123456789012"],
    ["fact key with no label", "employer.acme-666123456"],
    ["amount into an account", "I put 150000 into my retirement account"],
    ["account balance", "my 401k account balance is 250000"],
    ["control", "W-2 control: 666345678"],
    ["box", "W-2 box 1: 666345678"],
    ["account ZIP", "account zip 946061234"],
    ["bank date", "My checking account opened 2024-01-01"],
    ["bank last four", "checking account ending in 4455"],
    [
      "savings bond forms",
      "A record of U.S. savings bonds cashed (Form 8818), for the education savings bond exclusion (Form 8815).",
    ],
    /* Four digits after a bare "account" is how people write the last four, or an amount. */
    ["four digits after account", "Box 1 of the 1099-INT for account 4455 shows 150000"],
    ["bank tokens", "routing [RTN-1] and checking [ACCT-1]"],
    ["dollars after", "the account holds 250000 dollars"],
    ["USD after", "the account holds 250000 USD"],
    ["dollar sign and a space", "$ 123456789"],
    ["USD before", "USD 123456789"],
  ])("%s", (_name, text) => {
    expect(numbersIn(text)).toEqual([]);
  });
});

describe("a negative label right before the number", () => {
  it.each([
    ["order number", "Order 666-12-3456 shipped"],
    ["order hash", "Order #666-12-3456"],
    ["reference", "ref: 666123456"],
    ["transaction", "transaction 666-12-3456 cleared"],
    ["invoice", "invoice 666123456 is due"],
    ["confirmation", "your confirmation is 666-12-3456"],
    ["check number", "check number 666123456"],
    ["case number", "case number 666-12-3456"],
    ["embedded in a token", "TXN-666-12-3456"],
    ["hash prefix", "item #666123456"],
    ["trailing suffix", "666-12-3456-01"],
    ["path segment", "orders/666123456"],
  ])("skips %s", (_name, text) => {
    expect(numbersIn(text)).toEqual([]);
  });

  it.each([
    ["positive label beats a negative one", "Order for my SSN 666-12-3456", "SSN:666-12-3456"],
    ["positive label before a negative one", "SSN on the policy: 666-12-3456", "SSN:666-12-3456"],
    ["spouse beats reference", "spouse ref 666-12-3456", "SSN:666-12-3456"],
    /* Old Medicare policies have the owner's SSN for a number. */
    ["a policy", "Medicare policy 666-12-3456", "SSN:666-12-3456"],
    ["the PIN of a signature", "my PIN is 48213", "ID:48213"],
    ["a medical record", "MRN: 4471982", "ID:4471982"],
    ["positive label beats a hash", "SSN #666123456", "SSN:666123456"],
    ["a key that names the TIN", "tin-666123456", "TIN:666123456"],
    /* A routing label with a bad checksum: still nine digits, covered (over-redaction is fine). */
    ["a routing label with a bad checksum", "routing 666123456", "SSN:666123456"],
  ])("keeps it when %s", (_name, text, expected) => {
    expect(kinds(text)).toEqual([expected]);
  });

  it("does not count from further back", () => {
    expect(kinds("order 12 is late, and my mother is 666-12-3456")).toEqual(["SSN:666-12-3456"]);
  });
});

describe("findIds with a field name as context", () => {
  it.each([
    ["routing number", "011000015", ["RTN:011000015"]],
    ["account number", "12345678", ["ACCT:12345678"]],
    ["payer tin", "66-6666666", ["EIN:66-6666666"]],
    ["employee ssn", "666123456", ["SSN:666123456"]],
    ["employer ein", "123456789", ["EIN:123456789"]],
    ["order id", "666123456", []],
  ])("%s: %s", (context, text, expected) => {
    expect(kinds(text, context)).toEqual(expected);
  });

  it("reports offsets in the text, not the context", () => {
    expect(numbersIn("x 666123456", "ssn")[0]).toMatchObject({ start: 2, end: 11 });
  });
});

describe("structured identifiers", () => {
  it.each(["1099nec", "1099k", "1099g"])(
    "finds both %s key parts without prior entries",
    (form) => {
      const key = ["payer", "tin-666-12-3456", form, "a-0808"].join(".");
      const matches = numbersIn("Saved " + key + ".");
      expect(matches.map((match) => match.value)).toEqual(["666-12-3456", "a-0808"]);
      for (const match of matches) {
        expect(("Saved " + key + ".").slice(match.start, match.end)).toBe(match.value);
      }
      expect(kinds("payer.tin-666123456." + form + ".80808888")).toEqual([
        "TIN:666123456",
        "ACCT:80808888",
      ]);
    },
  );

  it("preserves raw tool field spelling, punctuation and spacing around tokens", () => {
    const payload =
      'Rejected: {"accountNumber": "A12/47","formId":"a12-47", "routingNumber":888888888}';
    expect(masked([payload])).toEqual([
      'Rejected: {"accountNumber": "[ACCT-1]","formId":"[ACCT-1b]", "routingNumber":[RTN-1]}',
    ]);
    expect(kinds("accountNumber: 87654321")).toEqual(["ACCT:87654321"]);
    expect(kinds("AA1/23-045", "account number")).toEqual(["ACCT:AA1/23-045"]);
  });

  it("covers 1099-R distribution ids and preparer or foreign tax ids", () => {
    expect(kinds("payer.pensions.distributions.code-7-ab0123")).toEqual(["ACCT:code-7-ab0123"]);
    expect(kinds("retirement.early_distribution_exception.example.code-7-ab0123")).toEqual([
      "ACCT:code-7-ab0123",
    ]);
    expect(kinds("code-7-ab0123", "distribution id")).toEqual(["ACCT:code-7-ab0123"]);
    expect(kinds("PTIN P00000000")).toEqual(["TIN:P00000000"]);
    expect(kinds("XX-00000", "foreign tax id number")).toEqual(["TIN:XX-00000"]);
  });

  it.each([
    "foreignTaxIdNumber",
    "payorIdNumber",
    "ptin",
    "identity.ssn",
    "payerTin",
    "accountNumber",
    "routingNumber",
    "formId",
    "employeeEIN",
  ])("recognizes the numeric field %s", (field) => expect(isIdField(field)).toBe(true));

  it("recognizes the field of a labeled identifier", () => {
    expect(isIdField("controlNumber")).toBe(true);
    expect(kinds("A1B2 12345", "control number")).toEqual(["ID:A1B2 12345"]);
  });

  it.each(["box1", "accountBalance", "accountType", "account", "timberAccount"])(
    "leaves %s alone",
    (field) => expect(isIdField(field)).toBe(false),
  );

  it.each(["A0052", "46271", "AB-761", "80808888", "MT84MALT011000012345MTLCAST001SX"])(
    "covers short and mixed account %s in an account-number field",
    (value) => expect(kinds(value, "account number")).toEqual(["ACCT:" + value]),
  );
  /* Under this label on a page stand the numbers of the form's boxes, too. */
  it.each(["08", "7", "2b", "12a"])("leaves %s there, which is too short to be one", (value) =>
    expect(kinds(value, "account number")).toEqual([]),
  );

  /* A slug is a name the model or a tool chose: only a run of four digits makes it a number. */
  it.each([
    ["A0052", true],
    ["46271", true],
    ["80808888", true],
    ["08", false],
    ["AB-761", false],
    ["fidelity-401k", false],
    ["1st-source-bank", false],
    ["vanguard-529", false],
  ])("slug %s is an account number: %s", (value, covered) => {
    expect(kinds(value, "form id")).toEqual(covered ? ["ACCT:" + value] : []);
    expect(kinds(value, "account slug")).toEqual(covered ? ["ACCT:" + value] : []);
  });

  it.each(["form-1040", "schedule-1", "nec-50000", "gross-50000", "unemployment-50000"])(
    "keeps form labels and amount-derived form ids such as %s",
    (value) => expect(numbersIn(value, "form id")).toEqual([]),
  );
});

describe("helpers", () => {
  it.each([
    ["666123456", "SSN"],
    ["912501234", "ITIN"],
    ["912651234", "ITIN"],
    ["912701234", "ITIN"],
    ["912881234", "ITIN"],
    ["912901234", "ITIN"],
    ["912921234", "ITIN"],
    ["912931234", "ATIN"],
    ["912941234", "ITIN"],
    ["912991234", "ITIN"],
    ["912491234", "SSN"],
    ["912891234", "SSN"],
  ])("ssnFamilyKind(%s) is %s", (digits, kind) => {
    expect(ssnFamilyKind(digits)).toBe(kind);
  });

  it("checks the ABA checksum", () => {
    expect(abaChecksumValid("011000015")).toBe(true);
    expect(abaChecksumValid("021000021")).toBe(true);
    expect(abaChecksumValid("011000016")).toBe(false);
    expect(abaChecksumValid("01100001")).toBe(false);
  });

  it("maps separator look-alikes one character for one", () => {
    const pasted = "666\u201312\u00a03456 \u2022";
    expect(plainText(pasted)).toBe("666-12 3456 *");
    expect(plainText(pasted)).toHaveLength(pasted.length);
  });

  it("makes a stored number plain digits and dashes, with nothing invisible in it", () => {
    expect(plainNumber("666\u201412\u20143456")).toBe("666-12-3456");
    expect(plainNumber("666\u200b-12-\uff13456")).toBe("666-12-3456");
  });

  it("turns a field name into label words", () => {
    expect(labelFromKey("routingNumber")).toBe("routing number");
    expect(labelFromKey("employee_ssn")).toBe("employee ssn");
    expect(labelFromKey("identity.spouse.ssn")).toBe("identity spouse ssn");
  });

  it("finds a known value written with or without separators", () => {
    const known = [{ kind: "SSN" as const, value: "666-12-3456" }];
    expect(
      findKnownValues("a 666-12-3456 b 666123456 c 666 12 3456 d 666\u201312\u20133456", known),
    ).toHaveLength(4);
    expect(findKnownValues("x6661234567", known)).toEqual([]);
  });

  it("reuses known routing numbers and longer accounts while leaving short numbers alone", () => {
    const known = [
      { kind: "ACCT" as const, value: "4455" },
      { kind: "RTN" as const, value: "000000001" },
      { kind: "ACCT" as const, value: "44556677" },
    ];
    expect(findKnownValues("4455, 000000001 and 44556677", known)).toEqual([
      { start: 6, end: 15, kind: "RTN" },
      { start: 20, end: 28, kind: "ACCT" },
    ]);
  });

  it("keeps a routing number covered on repetition even when its checksum is invalid", () => {
    expect(abaChecksumValid("000000001")).toBe(false);
    expect(
      masked(["routing number 000000001", "again 000000001", "W-2 control number 000000001"]),
    ).toEqual(["routing number [RTN-1]", "again [RTN-1]", "W-2 control number [RTN-1]"]);
  });

  /* A tax ID the filing already holds is that number wherever its digits stand: no label can excuse it. */
  it.each([
    "$666123456",
    "666123456 USD",
    "ZIP 666123456",
    "W-2 control number 666123456",
    "Box 12 code D 666123456",
    "Boise, ID 666123456",
    "Spouse,666-12-3456,85000",
    "Employer's name, address, and ZIP code\n666 12 3456",
  ])("covers a known tax ID in %j", (text) => {
    const known = [{ kind: "SSN" as const, value: "666-12-3456" }];
    const [match, ...more] = findAllIds(text, known);
    expect(match.value.replace(/\D/g, "")).toBe("666123456");
    expect(more).toEqual([]);
  });

  /*
   * Eight digits or more are not an amount or a phone number by chance: a held
   * account that long is covered wherever its digits stand, which is also what
   * the outbound check insists on. A shorter one keeps its escapes.
   */
  it("finds a long known account wherever it stands and keeps the escapes for a short one", () => {
    const known = [
      { kind: "ACCT" as const, value: "2025550155" },
      { kind: "ACCT" as const, value: "445566" },
    ];
    expect(findAllIds("Order 202-555-0155", known)).toHaveLength(1);
    expect(findAllIds("2025550155", known, "phone")).toHaveLength(1);
    expect(findAllIds("$2025550155 and 2025550155.00", known)).toHaveLength(2);
    expect(findAllIds("Statement_2025550155_2025.pdf", known)).toHaveLength(1);
    expect(findAllIds("445566", known, "phone")).toEqual([]);
    expect(findAllIds("$445566, 445566.00 and Statement_445566_2025.pdf", known)).toEqual([]);
    expect(findAllIds("again 2025550155 and 445566", known)).toHaveLength(2);
  });

  it("leaves a token intact even if its index is a known number", () => {
    const known = [
      { kind: "ACCT" as const, value: "1234" },
      { kind: "ACCT" as const, value: "87654321" },
    ];
    expect(findAllIds("Checking [ACCT-1234]", known, "source note")).toEqual([]);
    /* No filing has that many tokens: this is the account number in brackets. */
    expect(findAllIds("Checking [ACCT-87654321]", known)).toHaveLength(1);
  });

  it("keeps the letters in known accounts and covers overlapping matches in full", () => {
    expect(masked(["checking A87654321", "again A87654321 or 87654321"])).toEqual([
      "checking [ACCT-1]",
      "again [ACCT-1] or 87654321",
    ]);
    expect(findAllIds("account 123456-7444", [{ kind: "ACCT", value: "123456" }])).toEqual([
      { kind: "ACCT", start: 8, end: 19, value: "123456-7444", explicit: true },
    ]);
    expect(masked(["re 87654321", "account #87654321"])).toEqual([
      "re [ACCT-1]",
      "account #[ACCT-1]",
    ]);
  });

  it("masks ID numbers without a vault, one number in two spellings with a letter", () => {
    expect(masked(["my SSN 666-12-3456", "again: 666123456, spouse 666-65-4321"])).toEqual([
      "my SSN [SSN-1]",
      "again: [SSN-1b], spouse [SSN-2]",
    ]);
  });
});

/*
 * Nine bare digits can be an SSN, an EIN, a routing or an account number: the
 * digits cannot say which. So each match reports whether its kind was said (a
 * label, a question, a written form, a field) or only assumed; the vault lets
 * an assumed kind into any field the digits fit.
 */
describe("whether a kind was said or assumed", () => {
  const told = (text: string, context?: string) =>
    numbersIn(text, context)
      .map(({ kind, explicit }) => `${kind} ${explicit ? "said" : "assumed"}`)
      .join(", ");

  it.each<[string, string, string]>([
    ["my SSN is 666123456", "", "SSN said"],
    ["EIN 123456789", "", "EIN said"],
    ["EIN (box b of the W-2): 123456789", "", "EIN said"],
    ["666-12-3456", "", "SSN said"],
    ["12-3456789", "", "EIN said"],
    ["XXX-XX-3826", "", "SSN said"],
    ["123456789", "What is your employer's EIN?", "EIN said"],
    ["87654321", "What's your account number?", "ACCT said"],
    ["666123456", "ssn", "SSN said"],
    ["routing 021000021 / 4455667788", "", "RTN said, ACCT said"],
    ["Control number 666345678", "", "ID said"],
    /* No label, no written form: taken for an SSN, or for a routing number by its checksum. */
    ["666123456", "", "SSN assumed"],
    ["OK, 666123456", "", "SSN assumed"],
    ["666-123456", "", "SSN assumed"],
    ["021000021", "", "RTN assumed"],
    ["021000021 / 4455667788", "", "RTN assumed, ACCT assumed"],
    ["routing 666123456", "", "SSN assumed"],
    /* A label with another whole number after it belongs to that number. */
    ["EIN 12-3456789 employee 666123456", "", "EIN said, SSN assumed"],
    ["SSN 666-12-3456 employer 123456789", "", "SSN said, SSN assumed"],
    /* "SSN or EIN" on a form names no kind: a TIN fits a person and a business. */
    ["E Partner's identifying number (SSN or EIN)\nMagnus\n666473826", "", "TIN said"],
  ])("%j (%j): %s", (text, context, expected) => {
    expect(told(text, context)).toBe(expected);
  });

  it("reports a number on file as assumed, unless this text says its kind", () => {
    const known = [{ kind: "EIN" as const, value: "66-6123456" }];
    expect(findAllIds("again 666123456", known)).toEqual([
      { kind: "EIN", start: 6, end: 15, value: "666123456", explicit: false },
    ]);
    expect(findAllIds("my SSN is 666123456", known)).toEqual([
      { kind: "SSN", start: 10, end: 19, value: "666123456", explicit: true },
    ]);
  });
});

describe("a labeled identifier and the fields of other IDs", () => {
  it.each<[string, boolean]>([
    ["controlNumber", true],
    ["policyNumber", true],
    ["sourceNote", true],
    ["value", true],
    ["identity.ssn", false],
    ["employer.ein", false],
    ["payerTin", false],
    ["routingNumber", false],
    ["accountNumber", false],
  ])("an [ID-n] token in %s: %s", (field, fits) => {
    expect(tokenFitsField(field, "ID")).toBe(fits);
  });

  it("lets any token into a control-number field (an employer may use the SSN there)", () => {
    expect(tokenFitsField("controlNumber", "SSN")).toBe(true);
  });
});

/*
 * Numbers the filing already holds are found without judgment, each by the
 * rule for its kind (idKnown.ts).
 */
describe("numbers already on file", () => {
  const spans = (text: string, known: Parameters<typeof findKnownValues>[1], context?: string) =>
    findKnownValues(text, known, context).map(({ start, end }) => text.slice(start, end));

  it.each([
    "666123456",
    "666 12 3456",
    "666.12.3456",
    "666/12/3456",
    "666_12_3456",
    "666  12  3456",
    "666\t12\n3456",
    "6 6 6 1 2 3 4 5 6",
    "666-123456",
    "x666123456",
    "ssn_666123456",
    "$666123456",
    "zip 666123456",
    "TXN-666-12-3456",
  ])("a tax ID by its digits, however written: %j", (text) => {
    const [found, ...more] = spans(text, [{ kind: "SSN", value: "666-12-3456" }]);
    expect(found.replace(/\D/g, "")).toBe("666123456");
    expect(more).toEqual([]);
  });

  it.each(["6661234567", "1666123456", "666,123,456", "66612345"])(
    "not inside a longer number or a grouped amount: %j",
    (text) => expect(spans(text, [{ kind: "SSN", value: "666-12-3456" }])).toEqual([]),
  );

  it("a long account number however it is grouped, one of eight digits as it was written", () => {
    const known = [
      { kind: "ACCT" as const, value: "1234 5678 9012" },
      { kind: "ACCT" as const, value: "4455-6677" },
    ];
    const written = ["123456789012", "1234 5678 9012", "1234-5678-9012", "12 3456 789012"];
    expect(spans(written.join(", "), known)).toEqual(written);
    expect(spans("44556677 and 4455-6677", known)).toEqual(["44556677", "4455-6677"]);
    expect(spans("445566.77, 44 556 677 and 234 5678 9012", known)).toEqual([]);
  });

  it("a number in the digits of another script, or with what nobody sees in it", () => {
    const known = [{ kind: "SSN" as const, value: "666-47-3826" }];
    for (const written of [
      "\u0666\u0666\u0666-\u0664\u0667-\u0663\u0668\u0662\u0666",
      "\u096c\u096c\u096c \u096a\u096d \u0969\u096e\u0968\u096c",
      "\u{1d7d4}\u{1d7d4}\u{1d7d4}\u{1d7d2}\u{1d7d5}\u{1d7d1}\u{1d7d6}\u{1d7d0}\u{1d7d4}",
      "\uff16\uff16\uff16-\uff14\uff17-\uff13\uff18\uff12\uff16",
      [..."666473826"].join("\u200e"),
      [..."666473826"].join("\u2063"),
      [..."666473826"].join("\ufe0f\u20e3"),
    ]) {
      expect(spans(`Jos\u00e9: ${written}.`, known)).toEqual([written]);
      /* And with nothing on file, by its label. */
      expect(findAllIds(`SSN: ${written}.`, []).map(({ value }) => value)).toEqual([written]);
      expect(plainNumber(written).replace(/\D/g, "")).toBe("666473826");
    }
  });

  it("a six-digit account number never where the text writes an amount", () => {
    const known = [{ kind: "ACCT" as const, value: "150300" }];
    for (const amount of [
      "$150300",
      "150300.00",
      "1503.00",
      "150,300",
      "1,150300",
      "150300 dollars",
      "box 1 wages 150300",
      "Box 1: 150300",
      "the balance was 150300",
    ]) {
      expect(spans(amount, known)).toEqual([]);
    }
    expect(spans("account 150300 again", known)).toEqual(["150300"]);
  });

  it("a short account number only in a stored note", () => {
    const known = [{ kind: "ACCT" as const, value: "9981" }];
    expect(spans("Account 9981 used", known, "rationale")).toEqual(["9981"]);
    expect(spans("paid 9981 on line 9981, form 9981, $9981", known, "source note")).toEqual([]);
    expect(spans("Account 9981 used", known)).toEqual([]);
    expect(spans("9981", known, "wages")).toEqual([]);
  });

  it("an account with letters as the same word, in either case, or as a key's slug", () => {
    const known = [
      { kind: "ACCT" as const, value: "AB12-345" },
      { kind: "ACCT" as const, value: "A12/47" },
    ];
    expect(spans("AB12-345, ab12-345, a12/47 and payer.1099nec.a12-47", known)).toEqual([
      "AB12-345",
      "ab12-345",
      "a12/47",
      "a12-47",
    ]);
    expect(spans("ab12345, AB12 345, AB-12-345, cab12-345, ab12-3456, a1247", known)).toEqual([]);
  });

  it("never a word, whatever a field once held", () => {
    const known = [
      { kind: "ACCT" as const, value: "savings" },
      { kind: "ACCT" as const, value: "unknown" },
    ];
    expect(spans("Is it a checking or savings account? Unknown, 1 of 2.", known)).toEqual([]);
  });
});

/*
 * An account number can have an SSN's or an EIN's grouping. The label that names
 * it decides, so that the account field takes it; with a tax label near, or
 * none, the written form does.
 */
describe("a number whose label and written form differ", () => {
  it.each<[string, string, string[]]>([
    ["account number 123-45-6789", "", ["ACCT:123-45-6789"]],
    ["account #12-3456789", "", ["ACCT:12-3456789"]],
    ["No, 123-45-6789 is my account number", "", ["ACCT:123-45-6789"]],
    ["SSN 666-12-3456, account number 123-45-6789", "", ["SSN:666-12-3456", "ACCT:123-45-6789"]],
    ["123-45-6789", "What's your bank account number?", ["ACCT:123-45-6789"]],
    ["routing number 322-27-1627", "", ["RTN:322-27-1627"]],
    ["123-45-6789", "account number", ["ACCT:123-45-6789"]],
    /* A question, or the second of two labels in a row, names neither number. */
    [
      "666-12-3456 and 84-2917463",
      "What are your SSN and your employer's EIN?",
      ["SSN:666-12-3456", "EIN:84-2917463"],
    ],
    ["666-12-3456", "Do you have an EIN, or do you use your own number?", ["SSN:666-12-3456"]],
    ["SSN and EIN: 666-12-3456, 84-2917463", "", ["SSN:666-12-3456", "EIN:84-2917463"]],
    ["666-12-3456", "What are your SSN and account number?", ["SSN:666-12-3456"]],
    ["My SSN for the account: 666-12-3456", "", ["SSN:666-12-3456"]],
    ["For direct deposit you need me: 666-12-3456", "", ["SSN:666-12-3456"]],
    ["routing number 666-12-3456", "", ["SSN:666-12-3456"]],
    ["EIN 123-45-6789", "", ["EIN:123-45-6789"]],
    ["SSN: 66-6123456", "", ["SSN:66-6123456"]],
    ["Employer EIN on file. Mine is 666-12-3456", "", ["SSN:666-12-3456"]],
    /* Eight digits in a routing field are no routing number, and no account either. */
    ["21000021", "routing number", []],
  ])("%j after %j", (text, context, expected) => expect(kinds(text, context)).toEqual(expected));
});

describe("what else a number was called", () => {
  const all = (text: string, context?: string) =>
    numbersIn(text, context).map(({ kind, explicit, also }) => [kind, explicit, also]);

  it("keeps the kind of its written form beside the kind of its label", () => {
    expect(all("account number 123-45-6789")).toEqual([["ACCT", true, "SSN"]]);
    expect(all("account #12-3456789")).toEqual([["ACCT", true, "EIN"]]);
    expect(all("EIN 123-45-6789")).toEqual([["EIN", true, "SSN"]]);
    expect(all("SSN 666-12-3456")).toEqual([["SSN", true, undefined]]);
  });

  it("only assumes which of two labels in a row it has", () => {
    expect(all("SSN and EIN: 666123456, 842917463")).toEqual([
      ["EIN", false, undefined],
      ["SSN", false, undefined],
    ]);
  });

  it("tells the routing number in a list by its checksum, and leaves the account field open", () => {
    const ask = "What are your account and routing numbers?";
    expect(all("4455667788, 021000021", ask)).toEqual([
      ["ACCT", true, undefined],
      ["RTN", true, "ACCT"],
    ]);
  });
});

/*
 * Eight digits in a row near a bank word, or in the reply to a message about a
 * bank account, are an account number whatever the sentence is like.
 */
describe("an account number long enough to be sure", () => {
  const ACCOUNT = "4455667788";
  it.each([
    `Please send my refund total to savings ${ACCOUNT}`,
    `I earned some interest. My savings account is ${ACCOUNT}`,
    `Send the full amount to account ${ACCOUNT}`,
    `account number: "${ACCOUNT}"`,
    `account number (${ACCOUNT})`,
    `Account number | ${ACCOUNT}`,
    `**Account number:** ${ACCOUNT}`,
    `account number, ${ACCOUNT}`,
    `account number for my refund ${ACCOUNT}`,
    `My SSN and account number are 666-12-3456 and ${ACCOUNT}`,
    `${ACCOUNT} savings`,
  ])("%j", (text) => expect(kinds(text)).toContain(`ACCT:${ACCOUNT}`));

  /* A bank word on either side, a header above, groups as on a check. */
  it.each<[string, string]>([
    [`Please deposit my refund to Chase ${ACCOUNT}, routing 021000021`, ACCOUNT],
    [`Chase ${ACCOUNT} ABA 021000021`, ACCOUNT],
    [`Account | Interest\n${ACCOUNT} | 1250`, ACCOUNT],
    [`Savings interest\n${ACCOUNT} 1250.33`, ACCOUNT],
    ["Checking: BofA 0012 3456 7890", "0012 3456 7890"],
    ["acct at BofA 1234 5678 9012", "1234 5678 9012"],
    ["1234 5678 9012 is my checking", "1234 5678 9012"],
    ["Routing 021000021, Chase 1234 5678 9012", "1234 5678 9012"],
    [`Routing-021000021, Acct-${ACCOUNT}`, ACCOUNT],
    ["021000021 44556677-checking", "44556677"],
    ["Refund to Chase 10121985, routing 021000021", "10121985"],
    ["send payments to checking 1234 5678 9012", "1234 5678 9012"],
    /* Nine digits that are no SSN and no routing number. */
    ["checking at Chase, 000123456", "000123456"],
    ["Refund to Chase 445006778, routing 021000021", "445006778"],
  ])("%j", (text, number) => expect(kinds(text)).toContain(`ACCT:${number}`));

  it.each([
    [`Acct-${ACCOUNT}`, ACCOUNT],
    [`Checking-${ACCOUNT}`, ACCOUNT],
    [`${ACCOUNT}-checking`, ACCOUNT],
    [`account number-${ACCOUNT}`, ACCOUNT],
    [`acct${ACCOUNT}`, ACCOUNT],
    [`savings at Chase-${ACCOUNT}`, ACCOUNT],
    [`account number: Acct-${ACCOUNT}`, ACCOUNT],
    ["account number: Acct-445566778", "445566778"],
    ["my account is Chase-445566778", "445566778"],
    [`savings at Ally-${ACCOUNT}`, ACCOUNT],
    [`checking CHK-${ACCOUNT}`, `CHK-${ACCOUNT}`],
  ])("%j without the word joined to it", (text, number) => {
    expect(kinds(text)).toEqual([`ACCT:${number}`]);
  });

  it("with its suffix or prefix, and each of several", () => {
    expect(kinds(`the savings one, ${ACCOUNT}-01`)).toEqual([`ACCT:${ACCOUNT}-01`]);
    expect(kinds(`account numbers ${ACCOUNT} and 9988776655`)).toEqual([
      `ACCT:${ACCOUNT}`,
      "ACCT:9988776655",
    ]);
    expect(kinds(`Account number ${ACCOUNT}/021000021`)).toEqual([
      `ACCT:${ACCOUNT}`,
      "RTN:021000021",
    ]);
  });

  it.each([
    "account balance 12345678",
    "from checking I paid $12345678",
    "account opened 20240115",
    "I called about my account, confirmation number 12345678901234",
    "Revenue was 12345678",
    "account 1234567.89",
  ])("but not %j", (text) => expect(kinds(text)).toEqual([]));
});

describe("maskIds", () => {
  it("does not reuse a token someone typed", () => {
    const masked = maskIds(["What is [SSN-1]? Mine is 666-12-3456."]);
    expect(masked.texts).toEqual(["What is [SSN-1]? Mine is [SSN-2]."]);
    expect(masked.restore("[SSN-1] is a placeholder; [SSN-2] is yours.")).toBe(
      "[SSN-1] is a placeholder; 666-12-3456 is yours.",
    );
  });

  it("puts its tokens back into a later text, and leaves tokens it never issued", () => {
    const masked = maskIds([
      "My SSN is 666-12-3456 and the EIN is 12-3456789.",
      "Again 666123456?",
    ]);
    expect(masked.texts).toEqual(["My SSN is [SSN-1] and the EIN is [EIN-1].", "Again [SSN-1b]?"]);
    expect(
      masked.restore("Enter [SSN-1] on line 1, [EIN-1] on line 2. [SSN-1b], [SSN-9], [RTN-1]?"),
    ).toBe("Enter 666-12-3456 on line 1, 12-3456789 on line 2. 666123456, [SSN-9], [RTN-1]?");
    expect(maskIds(["no numbers"]).restore("still [SSN-1]")).toBe("still [SSN-1]");
  });
});

describe("a page, which knows more than its text", () => {
  const page = {
    boxed: [],
    whole: () => true,
    rows: [],
    scanned: false,
  };
  const values = (text: string, whole: (value: string) => boolean) =>
    findAllIds(text, [], "", { ...page, whole }).map(({ value }) => value);

  it("drops digits that only stand beside each other there", () => {
    const row = "SSN  248  139\n500";
    expect(values(row, () => true)).toEqual(["248  139\n500"]);
    expect(values(row, (value) => !/ {2}|\n/.test(value))).toEqual([]);
  });

  it("takes what a box gives away, with the kind the box says", () => {
    const text = "Pay 0012345678 now";
    const boxed = [{ kind: "ACCT" as const, start: 4, end: 14, explicit: true }];
    expect(findAllIds(text, [], "", { ...page, boxed })).toMatchObject([
      { kind: "ACCT", value: "0012345678", explicit: true },
    ]);
  });
});
