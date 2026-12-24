import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { numbersIn } from "./numbers";

/*
 * An amount, a count, a year, a ZIP or a word must reach the model as typed,
 * however close it stands to "account": a token there hides what intake exists
 * to collect, and a tool would store the amount as text. The second half runs
 * through the vault (a throwaway app.db), because the damage used to spread
 * from there: a value once taken for an ID was replaced in every later text.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-amounts-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { resolveDeep } = await import("../../../../src/mastra/redact/idResolve");

async function freshTokenizer() {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return { scope, tokenizer: await vault.createTokenizer(scope) };
}

const values = (text: string, context = "") => numbersIn(text, context).map((match) => match.value);

describe("a reply to a question that mentions an account but asks for something else", () => {
  it.each<[string, string]>([
    ["85000 9000", "Which account had the dividends?"],
    ["85000", "Can you confirm the account number is [ACCT-1] and tell me your wages?"],
    ["1250", "What were the total dividends from your Schwab account?"],
    ["45000", "Your brokerage account at Fidelity: what were the total proceeds?"],
    ["150000", "Thanks, I have the checking account. What were your wages in box 1?"],
    ["6500", "What did you put into the HSA account this year?"],
    ["7000", "And the IRA account, what was the year-end value?"],
    ["12", "How many months did you have the account?"],
    ["94606", "Thanks for the account number. What's your ZIP code?"],
    ["2", "I've saved the account. How many dependents do you have?"],
    ["1099-int", "Which form reports the savings account?"],
    ["85000", "What were your wages? I also need your account number."],
    ["4500", "How much did account number [ACCT-1] earn?"],
    ["it was 2350", "What were the total dividends from your Schwab account?"],
    ["About 1250", "What were the total dividends from your Schwab account?"],
    ["1250 in dividends", "What were the total dividends from your Schwab account?"],
    ["I don't have it, but I made 150000", "What is your account number?"],
    ["Not sure. Maybe 1250?", "What is your account number?"],
  ])("%j answering %j stays", (text, context) => {
    expect(numbersIn(text, context)).toEqual([]);
  });

  it.each<[string, string, string[]]>([
    ["4455667788", "What is your account number?", ["4455667788"]],
    [
      "011000015 4455667788",
      "What are your routing and account numbers?",
      ["011000015", "4455667788"],
    ],
    [
      "4455667788 011000015",
      "What are your account and routing numbers?",
      ["4455667788", "011000015"],
    ],
    [
      "011000015\n4455667788",
      "What are your routing and account numbers?",
      ["011000015", "4455667788"],
    ],
    ["Sorry, it's 00465", "What is your account number?", ["00465"]],
    ["1234 5678 9012", "What is your account number?", ["1234 5678 9012"]],
    ["sure, it's 4455667788", "What is your account number?", ["4455667788"]],
    ["the number is 4455667788", "What is your account number?", ["4455667788"]],
    ["yes 4455667788", "Is the account number the same as last year?", ["4455667788"]],
    [
      "Checking. 4455667788",
      "Is it checking or savings, and what's the account number?",
      ["4455667788"],
    ],
  ])("%j answering %j is covered", (text, context, expected) => {
    expect(values(text, context)).toEqual(expected);
  });
});

describe("a number after account, checking or savings", () => {
  /* None of these can be an account number by any reading. */
  it.each([
    "I have account 1 and account 2",
    "Account 1: Schwab",
    "account 1 is Schwab and account 2 is Fidelity",
    "savings 5 percent",
    "savings 12/31/2024",
    "checking 1/15",
    "account 1099-INT",
    "savings 1099-INT",
    "account 1040",
    "Account 2024",
    "Account 62704",
    "Account $1,234.56",
    "Account (555) 123-4567",
    "I closed my checking account 3 months ago",
    "We have a joint account 50/50",
  ])("%j stays", (text) => {
    expect(numbersIn(text)).toEqual([]);
  });

  /*
   * Decided: after a bare label, fewer than six digits is an amount or the
   * last four, as in the earlier tool. With "number", "#" or a routing number
   * beside it, four digits are an account number (next table).
   */
  it.each([
    "savings 25000",
    "savings: 25000",
    "my savings 25000 and checking 3000",
    "the account had 25000",
    "savings account with 25000 in it",
    "IRA account 7000",
    "My IRA account has 7000 in it",
    "HSA account 4150",
    "From my HSA account I spent 4150 on medical bills",
    "401k account 23000",
    "direct deposit to 1500",
    "savings bond 10000",
    "Box 1 of the 1099-INT for account 4455 shows 150000",
    "checking account ending in 4455",
    "account 1234",
  ])("%j stays", (text) => {
    expect(numbersIn(text)).toEqual([]);
  });

  /* Six digits or more, but the sentence is about money, or the words between do not introduce a number. */
  it.each([
    "my 401k account balance is 250000",
    "the balance in checking is 250000",
    "the total in my savings account is 250000",
    "the interest from savings: 123456",
    "my account at Chase has 250000",
    "the account holds 250000 dollars",
    "savings account earned 123456",
    "account balance 4455667788",
    /* A round thousand after a bare label. */
    "My savings: 250000",
    "checking 100000",
  ])("%j stays", (text) => {
    expect(numbersIn(text)).toEqual([]);
  });

  it.each<[string, string[]]>([
    ["account #00456", ["00456"]],
    ["savings account number: 4455", ["4455"]],
    ["my account number at Chase is 12345", ["12345"]],
    ["checking 87654321", ["87654321"]],
    ["direct deposit to 87654321", ["87654321"]],
    ["my checking account at Chase is 4455667788", ["4455667788"]],
    ["My account with Ally is 4455667788", ["4455667788"]],
    ["the account I want to use is 4455667788", ["4455667788"]],
    ["account number for the refund is 4455667788", ["4455667788"]],
    ["my savings account, the number is 4455667788", ["4455667788"]],
    ["checking acct w/ Wells: 4455667788", ["4455667788"]],
    ["checking (Chase) 4455667788", ["4455667788"]],
    ["Acct. No.: 4455667788", ["4455667788"]],
    ["bank account - 4455667788", ["4455667788"]],
    ["routing 011000015 account 4455", ["011000015", "4455"]],
    ["routing is 011000015, the other is 4455667788", ["011000015", "4455667788"]],
    ["direct deposit to 011000015 4455667788", ["011000015", "4455667788"]],
  ])("%j is covered", (text, expected) => {
    expect(values(text)).toEqual(expected);
  });

  it.each([
    "routing 011000015 for 2024",
    "routing 011000015 and I got 123456 back",
    "Routing 011000015\n1200",
  ])("covers only the routing number in %j", (text) => expect(values(text)).toEqual(["011000015"]));
});

describe("a number right before an account label", () => {
  it.each<[string, string[]]>([
    ["wages: 85000, accountNumber: 12345", ["12345"]],
    ["Refund 1200, account number 4455667788", ["4455667788"]],
    ["interest 1234 (account number 998877)", ["998877"]],
    ["total 5000 - account no 4455667788", ["4455667788"]],
    ["Schwab 1099 account number 4455667788", ["4455667788"]],
    ["85000 is my checking balance", []],
    ["1500 was the savings interest", []],
    ["Fed 85123 9456, Social Security 85123 5277, Medicare 85123 1234", []],
    ["paid 1200 3400 5600 7800 in estimates out of my bank", []],
    ["paid estimates from my checking: 2500 2500 2500 2500", []],
    ["4 payments from savings of 1200 3400 5600", []],
    ["opened savings at Chase 01152024", []],
    ["estimates from my checking were 1255 1255 1310 1375", []],
    ["opened 01151980, routing on file, savings", []],
    ["routing on file, checking opened 01152024", []],
    ["estimates from my checking were 1250 1250 1300 1300", []],
    ["85000 9000 (EIN on form)", []],
    ["Acme Corp 85000 9000 (EIN 84-2917463)", ["84-2917463"]],
    ["2500, checking", []],
    ["20000, my savings", []],
    ["I put 150000 into my retirement account", []],
    ["4455667788 is my checking account", ["4455667788"]],
    ["4455667788, checking", ["4455667788"]],
    ["4455667788 (account number)", ["4455667788"]],
  ])("%j covers only the account number", (text, accounts) => {
    expect(values(text)).toEqual(accounts);
  });
});

describe("through the vault: an amount never becomes a number the filing holds", () => {
  it("shows an amount as typed, so no token can reach a fact in its place", async () => {
    const { scope, tokenizer } = await freshTokenizer();
    const question = "What were the total dividends from your Schwab account?";
    expect(await tokenizer.text("1250", question)).toBe("1250");
    expect(
      await tokenizer.text("150000", "I have the checking account. What were your wages?"),
    ).toBe("150000");
    const later = "Box 1 wages 150000 and box 3 wages 150000";
    expect(await tokenizer.text(later)).toBe(later);
    expect(await vault.allValues(scope)).toEqual([]);
  });

  it("does not take a form's blank for a number, which each row of zeros would then hold", async () => {
    const { scope, tokenizer } = await freshTokenizer();
    for (const text of [
      "EIN 00-0000000, account number 0000000000, routing number 000000000",
      "Phone: (000) 000-0000. Date of birth: 00/00/0000. W-2 control number 000 000 000",
      "Totals   0.00   0.00   0.00   0.00",
    ]) {
      expect(await tokenizer.text(text)).toBe(text);
    }
    expect(await vault.allValues(scope)).toEqual([]);
  });

  it("does not match a six-digit account number across a decimal point", async () => {
    const { tokenizer } = await freshTokenizer();
    expect(await tokenizer.text("account number 250000")).toBe("account number [ACCT-1]");
    const later = "Interest 2500.00, basis 25000.0, qty 2.50000 shares, paid $250000 and 250,000";
    expect(await tokenizer.text(later)).toBe(later);
    expect(await tokenizer.text("again 250000")).toBe("again [ACCT-1]");
  });

  it.each([
    [{ account: "savings", timberAccount: "North Tract", landAccount: "Home 40" }],
    [{ accountNumber: "unknown", acct: "N/A" }],
    [{ crpPaymentsWhileReceivingSocialSecurity: 12000 }],
    [{ key: "territory.guam_allocation", value: { wages: 50000, socialSecurity: 18000 } }],
    [{ assumptionsInUse: [{ key: "retirement.social_security", value: 24000, sourceNote: null }] }],
    [{ key: "hsa.account", value: 4150 }],
    [{ timberAccount: "home-block", landAccount: "tree-farm", annualAccount: "2017" }],
    [{ decisionKey: "decisions.scope.has_foreign_financial_account", decision: "no" }],
    [{ accountSlug: "fidelity-401k", factKey: "account.fidelity-401k.dividends" }],
    [{ accountSlug: "1st-choice" }],
    [{ ssn: true, routingNumber: null, accountNumber: 0.5 }],
  ])("leaves %j as it is and teaches the vault nothing", async (payload) => {
    const { scope, tokenizer } = await freshTokenizer();
    expect(await tokenizer.deep(payload)).toEqual(payload);
    expect(await vault.allValues(scope)).toEqual([]);
  });

  it("leaves the words and amounts of such fields alone in later text", async () => {
    const { tokenizer } = await freshTokenizer();
    await tokenizer.deep({
      account: "savings",
      accountNumber: "unknown",
      accountSlug: "fidelity-401k",
      facts: [{ key: "self_employment.farm.crp", value: { socialSecurity: 12000 } }],
    });
    for (const later of [
      "Is it a checking or savings account? Unknown amounts stay unknown.",
      'bank account: "Wells Fargo", "account":"checking"',
      "My Fidelity 401k had a rollover.",
      "I paid 12000 in rent last year.",
    ]) {
      expect(await tokenizer.text(later)).toBe(later);
    }
  });

  it("keeps a number a number when it comes back from a tool", async () => {
    const { scope, tokenizer } = await freshTokenizer();
    const payload = { value: { socialSecurity: 18000, ssn: 666123456 } };
    const shown = await tokenizer.deep(payload);
    expect(shown).toEqual({ value: { socialSecurity: 18000, ssn: "[SSN-1]" } });
    const back = (await resolveDeep(scope, shown)).value;
    expect(back.value.socialSecurity).toBe(18000);
  });
});
