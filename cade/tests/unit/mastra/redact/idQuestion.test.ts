import { describe, expect, it } from "vitest";
import { findIds } from "../../../../src/mastra/redact/idMatcher";
import { accountQuestion, replyContext } from "../../../../src/mastra/redact/idQuestion";

/* What Cade's last message asks for, which decides how a bare reply is read. */

const WHY =
  "The IRS uses it to send your refund straight to your bank, which is usually two to three weeks " +
  "faster than a check. You can find it at the bottom of a check, to the right of the routing number, " +
  "or in your bank's app under the account's details. I keep it only for this return.";

describe("accountQuestion", () => {
  it.each([
    "What's your account number?",
    "What's your **account number**?",
    "What are your routing and account numbers?",
    "Which savings account earned interest?",
    "Where should we send your direct deposit?",
    "What is the interest-bearing account number?",
    "What account number should the interest go to?",
    "Is it checking or savings, and what's the account number?",
    `What's your bank account number for the refund? ${WHY}`,
    "Can you send me these?\n- Routing number\n- Account number\nThen we're done.",
    "I need two things. Can you send them?\n1. Routing number\n2. Account number",
    /* No question mark: the requests in the message. */
    "Please share your routing and account numbers. You can find both on a check.",
    "Great. Now give me the account number for your refund.",
  ])("asks: %j", (message) => expect(accountQuestion(message)).toBe("asks"));

  it.each([
    "Is account number [ACCT-1] correct?",
    "For account number [ACCT-1], is it checking (1) or savings (2)?",
    "Is the account number ending in 4455 still open?",
    "Which account should the refund go to, and what's your ZIP code?",
    "Which account holds the proceeds, and how large is the balance?",
  ])("only mentions one: %j", (message) => expect(accountQuestion(message)).toBe("mentions"));

  it.each([
    "What interest did account number [ACCT-1] pay in 2025?",
    "How much did account number [ACCT-1] earn?",
    "What year did you open account # [ACCT-1]?",
    "What percentage of account number [ACCT-1] is yours?",
    "What phone number is on the account number record?",
    "I saved the account number. Now, what were your wages?",
    "I need your W-2 wages. (I have your account number.)",
    "Here is what I have:\n- account number\n\nWhat were your wages?",
    "What's your Social Security number?",
  ])("neither: %j", (message) => expect(accountQuestion(message)).toBeUndefined());
});

describe("a bare reply", () => {
  const values = (reply: string, message: string) =>
    findIds(reply, replyContext(message)).map(({ kind, value }) => `${kind}:${value}`);

  it("is read against the question wherever it stands in Cade's message", () => {
    const message = `What's your bank account number for the refund? ${WHY}`;
    expect(values("4455667788", message)).toEqual(["ACCT:4455667788"]);
    expect(values("00456", message)).toEqual(["ACCT:00456"]);
    expect(
      values("123456789", `What's the EIN for Acme? ${WHY.replaceAll("routing", "")}`),
    ).toEqual(["EIN:123456789"]);
  });

  it("may correct an account Cade already has, but an amount there stays", () => {
    const message = "Is account number [ACCT-1] correct?";
    expect(values("No, it's 4455667799", message)).toEqual(["ACCT:4455667799"]);
    expect(values("yes, and it paid 1250", message)).toEqual([]);
  });

  it.each([
    ["1250", "What interest did account number [ACCT-1] pay in 2025?"],
    ["77002", "Which account should the refund go to, and what's your ZIP code?"],
    ["450000", "Which account holds the proceeds, and what is its balance?"],
    ["5000", "What percentage of account number [ACCT-1] is yours?"],
    ["85000", `What were your wages? I saved your account number. ${WHY}`],
  ])("%j answering %j stays", (reply, message) => expect(values(reply, message)).toEqual([]));
});
