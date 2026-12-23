import { describe, expect, it } from "vitest";
import { findIds } from "../../../../src/mastra/redact/find";
import { asksForAccount, replyContext } from "../../../../src/mastra/redact/idQuestion";
import { numbersIn } from "./numbers";

/* What Cade's last message asks for, which decides how a short reply is read. */

const WHY =
  "The IRS uses it to send your refund straight to your bank, which is usually two to three weeks " +
  "faster than a check. You can find it at the bottom of a check, to the right of the routing number, " +
  "or in your bank's app under the account's details. I keep it only for this return.";

describe("asksForAccount", () => {
  it.each([
    "What's your account number?",
    "What's your **account number**?",
    "What are your routing and account numbers?",
    "Which savings account earned interest?",
    "Where should we send your direct deposit?",
    "What is the interest-bearing account number?",
    "What account number should the interest go to?",
    "Is it checking or savings, and what's the account number?",
    "What's your account number? And is it checking or savings?",
    "I need your bank account number. Do you have it handy?",
    `What's your bank account number for the refund? ${WHY}`,
    "Can you send me these?\n- Routing number\n- Account number\nThen we're done.",
    "I need these:\n1. Routing number\n2. Account number\nCan you share those?",
    "Please share your routing and account numbers. You can find both on a check.",
    "Great. Now give me the account number for your refund.",
  ])("does: %j", (message) => expect(asksForAccount(message)).toBe(true));

  it.each([
    "What interest did account number [ACCT-1] pay in 2025?",
    "How much did account number [ACCT-1] earn?",
    "What year did you open account # [ACCT-1]?",
    "What percentage of account number [ACCT-1] is yours?",
    "What phone number is on the account number record?",
    "Is account number [ACCT-1] correct?",
    "Is the account number ending in 4455 still open?",
    "Which account should the refund go to, and what's your ZIP code?",
    "Which account holds the proceeds, and how large is the balance?",
    "I saved the account number. Now, what were your wages?",
    "What were your wages? I also need your account number.",
    "I need your W-2 wages. (I have your account number.)",
    "Here is what I have:\n- account number\n\nWhat were your wages?",
    "What's your Social Security number?",
  ])("does not: %j", (message) => expect(asksForAccount(message)).toBe(false));
});

describe("a reply", () => {
  const values = (reply: string, message: string) =>
    numbersIn(reply, replyContext(message)).map(({ kind, value }) => `${kind}:${value}`);

  it("is read against the question wherever it stands in Cade's message", () => {
    const message = `What's your bank account number for the refund? ${WHY}`;
    expect(values("00456", message)).toEqual(["ACCT:00456"]);
    const ein = `What's the EIN for Acme? ${WHY.replaceAll("routing", "")}`;
    expect(values("123456789", ein)).toEqual(["EIN:123456789"]);
  });

  /* Any message about a bank account, any wording of the reply. */
  it.each([
    ["4455667788 savings", "What's your account number? And is it checking or savings?"],
    ["Oh, 4455667788", "That account number looks too short. Can you double-check it?"],
    ["No, it's 4455667788", "Is account number [ACCT-1] correct?"],
    ["no wait 4455667788", "What's your account number?"],
    ["Chase 4455667788", "What's your account number?"],
    ["use 4455667788", "Where should the refund go, checking or savings?"],
    ['"4455667788"', "What's your account number?"],
    ["(4455667788)", "What's your account number?"],
  ])("%j to %j is an account number", (reply, message) => {
    expect(values(reply, message)).toEqual(["ACCT:4455667788"]);
  });

  it.each([
    ["Chase 1234 5678 9012", "What's your account number?", "1234 5678 9012"],
    ["Here you go 0012 3456 7890", "What's your account number?", "0012 3456 7890"],
    ["Chase 1234-5678-9012", "What's your account number?", "1234-5678-9012"],
    ["Chase-4455667788", "What's your account number?", "4455667788"],
    ["12-3456789-01 is my checking", "What's your account number?", "12-3456789-01"],
    ["it's 445566778-01 thanks", "What's your account number?", "445566778-01"],
    ["445566778-IRA", "What's your account number?", "445566778"],
    ["4455667", "What are your bank details for direct deposit?", "4455667"],
    [
      "1234 5678 9012",
      "That account number has 11 digits. Can you double-check it? A wrong number delays your refund payment.",
      "1234 5678 9012",
    ],
    [
      "4455667788, opened 01152024",
      "What's your account number, and when did you open it?",
      "4455667788",
    ],
    [
      "Dana 01152015, account 4455667788",
      "What's your dependent's date of birth? And your account number?",
      "4455667788",
    ],
    ["4455667788", "What are your bank details for the refund?", "4455667788"],
    ["you're right 44556677889", "Can you double-check that number?", "44556677889"],
    ["you're right 1234 5678 9012", "Can you double-check that number?", "1234 5678 9012"],
    ["Chase 1234 5678 9012", "What are your bank details for the refund?", "1234 5678 9012"],
    [
      "the one for my estimated payments, Chase 1234 5678 9012",
      "Which account should the refund go to?",
      "1234 5678 9012",
    ],
    [
      "sorry, 000123456",
      "That account number looks one digit short. Can you double-check it?",
      "000123456",
    ],
  ])("%j to %j is the account number %j", (reply, message, number) => {
    expect(values(reply, message).filter((value) => !value.startsWith("DOB:"))).toEqual([
      `ACCT:${number}`,
    ]);
  });

  it.each([
    ["POL-1234567\nPOL-7654321", "What's the policy number on each 1095-A?", 2],
    ["12345678, 87654321", "What's the control number (box d) on each W-2?", 2],
    ["A123456", "What's your member ID?", 1],
    ["10121985", "What's the policy number?", 1],
    ["0012345678\n0098765432", "What are the policy numbers on your two 1095-As?", 2],
    ["12345678, 87654321", "What are the control numbers on your W-2s?", 2],
  ])("%j to %j is covered whole", (reply, message, count) => {
    const wanted = reply.split(/[\n,] ?/).map((value) => `ID:${value}`);
    expect(wanted).toHaveLength(count);
    expect(values(reply, message)).toEqual(wanted);
  });

  it.each([
    ["01152015", "Can you double-check Lily's date of birth?"],
    ["7135550199", "That phone number has 11 digits. Can you double-check it?"],
    ["12345678", "Can you double-check your driver's license number?"],
    ["1255 1255 1300 1300", "Can you double-check the four estimated payments?"],
    ["DD-14500", "What's the control number? And what's in box 12?"],
    ["7300", "Please share your HSA account info: contributions and distributions."],
  ])("%j to %j is no account number", (reply, message) => {
    /* A date of birth and a phone number are tokens of their own kind. */
    expect(values(reply, message).filter((value) => !/^(?:DOB|PHONE):/.test(value))).toEqual([]);
  });

  it.each([
    [
      "12345678\n125000\n23500",
      "I need:\n- Control number (box d)\n- Wages (box 1)",
      ["ID:12345678"],
    ],
    [
      "box 15: 12-3456789-01, box 16: 125000",
      "What's the state ID number (box 15) and state wages (box 16)?",
      ["ID:12-3456789-01"],
    ],
    [
      "12345678\nD-23000\nDD-14500",
      "I need:\n- Control number (box d)\n- Box 12 codes and amounts",
      ["ID:12345678"],
    ],
    [
      "12345678\n20210315",
      "What's the loan number and origination date on the 1098?",
      ["ID:12345678"],
    ],
    ["125000", "What are the wages in box 1? Also, is there a control number in box d?", []],
    [
      "policy 0012345678, premium 512",
      "What's the policy number and premium on your 1095-A?",
      ["ID:0012345678"],
    ],
    [
      "policy 0012345678 and 0098765432, premium 512",
      "What are the policy numbers and the premium on your 1095-As?",
      ["ID:0012345678", "ID:0098765432"],
    ],
    ["loan 250000, interest 9100", "What's the loan number and box 1 interest on the 1098?", []],
    [
      "4455667788\n1250 1250 1300 1300",
      "How much were the four estimated payments, and what's your account number?",
      ["ACCT:4455667788"],
    ],
    [
      "123456789012\n1250 1400 900",
      "What's the policy number on your 1095-A, and the monthly premium?",
      ["ID:123456789012"],
    ],
  ])("%j leaves the amounts beside an identifier", (reply, message, found) => {
    expect(values(reply, message)).toEqual(found);
  });

  it("to a question for a policy, control or state ID number is that identifier", () => {
    expect(values("123456789012", "What's the policy number on your 1095-A?")).toEqual([
      "ID:123456789012",
    ]);
    expect(values("12345678", "What's the control number in box d?")).toEqual(["ID:12345678"]);
    expect(values("it's 12-3456789-01", "And the state ID number in box 15?")).toEqual([
      "ID:12-3456789-01",
    ]);
    expect(values("1250", "What premium does policy number [ID-1] show?")).toEqual([]);
  });

  it("to a question for loan numbers can say what they are", () => {
    expect(
      values("my loan numbers are 0012345678 and 0098765432", "What are the loan numbers?"),
    ).toEqual(["ID:0012345678", "ID:0098765432"]);
  });

  it("that gives a routing number nobody asked for keeps both fields open to it", () => {
    const found = findIds("021000021 4455667788", replyContext("What's your account number?"));
    expect(found.map(({ kind, also }) => [kind, also])).toEqual([
      ["RTN", "ACCT"],
      ["ACCT", undefined],
    ]);
  });

  /* Most routing numbers have an SSN's shape, and neither side has to name a bank. */
  it.each([
    ["Chase 322271627 4455667788", "Where should we send your refund?"],
    ["322271627 / 4455667788", "How would you like to receive your refund?"],
    ["4455667788, 021000021", "Where should your refund go?"],
    ["send it to 322271627 4455667788", "You have a refund coming. Ready to file?"],
  ])("%j to %j covers the account number", (reply, message) => {
    expect(values(reply, message)).toContain("ACCT:4455667788");
  });

  it("with a number that could be a routing number keeps the amounts and dates beside it", () => {
    expect(values("Lily 322271627 01152015", "Who are your dependents?")).toEqual([
      "SSN:322271627",
    ]);
    expect(values("Jane 322271627 85000 9000", "What does your W-2 say?")).toEqual([
      "SSN:322271627",
    ]);
  });

  /* "Direct deposit" labels a routing number, but this one's checksum says it is none. */
  it("tells the routing number from an account number that comes first", () => {
    const message = "Would you like your refund by direct deposit? If so, which account?";
    expect(values("Yes. Ally. 445006778, 021000021", message)).toEqual([
      "ACCT:445006778",
      "RTN:021000021",
    ]);
  });

  it.each([
    "4455667788/021000021",
    "021000021-4455667788",
    "021000021 Chase 4455667788",
    "021000021 (4455667788)",
    "1) 021000021\n2) 4455667788",
  ])("%j gives both numbers", (reply) => {
    const found = values(reply, "What are your routing and account numbers?").sort();
    expect(found).toEqual(["ACCT:4455667788", "RTN:021000021"]);
  });

  it.each([
    ["1250", "What interest did account number [ACCT-1] pay in 2025?"],
    ["77002", "Which account should the refund go to, and what's your ZIP code?"],
    ["450000", "Which account holds the proceeds, and what is its balance?"],
    ["5000", "What percentage of account number [ACCT-1] is yours?"],
    ["yes, and it paid 1250", "Is account number [ACCT-1] correct?"],
    ["85000", `What were your wages? I saved your account number. ${WHY}`],
    ["20240115", "When did you open the savings account?"],
    ["$12500000", "What was your checking account balance?"],
  ])("%j to %j stays", (reply, message) => expect(values(reply, message)).toEqual([]));

  it("costs no more after a runaway message", () => {
    const started = performance.now();
    for (const filler of ["*", "_", " ", "\t", ".", "?", "where ", "\n"]) {
      const message = `What's your account number? ${filler.repeat(1_000_000 / filler.length)}`;
      findIds("4455667788", replyContext(message));
    }
    expect(performance.now() - started).toBeLessThan(4000);
  });
});
