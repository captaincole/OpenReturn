import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { numbersIn as findIds } from "./numbers";

/*
 * A token on its way back to a tool. Which field a number may enter is decided
 * by what it was called, not by the kind in its token: nine bare digits are a
 * valid SSN, EIN, routing number and account number alike. Each sequence here
 * is what a taxpayer types, in order; the review found that the first sight of
 * a number fixed its kind for good and a W-2 or a refund account could then
 * never be recorded. app.db is a throwaway file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-resolve-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { quoted, resolveDeep } = await import("../../../../src/mastra/redact/idResolve");

type Scope = { userId: string; filingId: string };

async function newFiling(): Promise<Scope> {
  const scope = { userId: `owner-${crypto.randomUUID()}`, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  return scope;
}

/* The taxpayer's messages in order, as the model is shown them; then the numbers' tokens of the last one. */
async function typed(scope: Scope, messages: string[], question = ""): Promise<string[]> {
  let shown = "";
  for (const message of messages) {
    shown = await (await vault.createTokenizer(scope)).text(message, question);
  }
  return shown.match(/\[(?!ORG)[A-Z]+-\d+\]/g) ?? [];
}

const resolve = async (scope: Scope, input: unknown) => (await resolveDeep(scope, input)).value;
const refusal = (given: string, field: string) =>
  `This value was given as ${given}, so it can't go in ${field}. Ask the taxpayer to confirm what it is.`;

describe("a number nobody labeled goes where its digits fit", () => {
  it.each([
    {
      name: "an employer's EIN typed bare",
      typed: ["My W-2 is from Acme Corp (123456789), wages 85000."],
      input: (token: string) => ({ employer: { ein: token } }),
      output: { employer: { ein: "123456789" } },
    },
    {
      name: "W-2 box b after box a on one line",
      typed: ["Box a 666123456, box b 123456789"],
      input: (token: string) => ({ employer: { ein: token } }),
      output: { employer: { ein: "123456789" } },
    },
    {
      name: "a payer's TIN typed bare",
      typed: ["The 1099 is from Ally, 123456789"],
      input: (token: string) => ({ payerTin: token }),
      output: { payerTin: "123456789" },
    },
    {
      name: "a routing number typed bare, by its checksum",
      typed: ["322271627"],
      input: (token: string) => ({ routingNumber: token }),
      output: { routingNumber: "322271627" },
    },
    {
      name: "a nine-digit bank account typed bare",
      typed: ["my Chase number is 123456789"],
      input: (token: string) => ({ accountNumber: token }),
      output: { accountNumber: "123456789" },
    },
  ])("$name", async ({ typed: messages, input, output }) => {
    const scope = await newFiling();
    const token = (await typed(scope, messages)).at(-1)!;
    /* The token's text still says SSN: that was the guess, and it never changes. */
    expect(token).toMatch(/^\[SSN-\d\]$/);
    expect(await resolve(scope, input(token))).toEqual(output);
  });

  it("but not where they cannot be: nine digits that fail the bank checksum are no routing number", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, ["My employer is Acme Corp, box b says 123456789"]);
    await expect(resolve(scope, { routingNumber: token })).rejects.toThrow(
      "This value does not have the form of a routing number, so it can't go in routingNumber. " +
        "Ask the taxpayer to confirm what it is.",
    );
  });
});

describe("what a number is called later is added to what it may be", () => {
  it.each([
    {
      name: "an EIN typed bare, then named",
      typed: ["W-2 details: Acme Corp 123456789, wages $85,000", "Sorry, the EIN is 123456789"],
      input: (token: string) => ({ employer: { ein: token } }),
      output: { employer: { ein: "123456789" } },
    },
    {
      name: "an SSN that followed an EIN label, then named",
      typed: ["EIN 12-3456789 employee 666123456", "my SSN is 666123456"],
      input: (token: string) => ({ employee: { ssn: token } }),
      output: { employee: { ssn: "666123456" } },
    },
    {
      name: "a bare bank number, then called an account number",
      typed: ["my Chase number is 123456789", "account number 123456789"],
      input: (token: string) => ({ accountNumber: token }),
      output: { accountNumber: "123456789" },
    },
    {
      name: "an account number that is the recipient's SSN, as on a state 1099-G",
      typed: ["my SSN is 666123456", "the account number is 666123456"],
      input: (token: string) => ({ payer: { tin: "12-3456789" }, accountNumber: token }),
      output: { payer: { tin: "12-3456789" }, accountNumber: "666123456" },
    },
    {
      name: "a routing number first called an account",
      typed: ["my checking account is 322271627", "Sorry, 322271627 is the routing number"],
      input: (token: string) => ({ routingNumber: token }),
      output: { routingNumber: "322271627" },
    },
  ])("$name", async ({ typed: messages, input, output }) => {
    const scope = await newFiling();
    const first = await typed(scope, messages.slice(0, 1));
    const token = (await typed(scope, messages.slice(1))).at(-1)!;
    /* The same token as the first time: the model's earlier messages still mean the same number. */
    expect(first).toContain(token);
    expect(await resolve(scope, input(token))).toEqual(output);
  });

  it("a routing and an account number typed bare, then named", async () => {
    const scope = await newFiling();
    /* The first is taken for an SSN, but it passes the bank checksum, and that makes the second its account. */
    expect(await typed(scope, ["322271627 / 4455667788"])).toEqual(["[SSN-1]", "[ACCT-1]"]);
    const [routing, account] = await typed(scope, ["routing 322271627 account 4455667788"]);
    expect([routing, account]).toEqual(["[SSN-1]", "[ACCT-1]"]);
    const value = { routingNumber: routing, accountNumber: account, accountType: "checking" };
    expect(await resolve(scope, { key: "refund_deposit.account_1", value })).toEqual({
      key: "refund_deposit.account_1",
      value: { routingNumber: "322271627", accountNumber: "4455667788", accountType: "checking" },
    });
  });

  it("refuses the field until the taxpayer says so, and tells the model to ask", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, ["my checking account is 322271627"]);
    await expect(resolve(scope, { routingNumber: token })).rejects.toThrow(
      refusal("an account number", "routingNumber"),
    );
    const [ssn] = await typed(scope, ["my SSN is 666123456"]);
    const fact = { key: "refund_deposit.account_1", value: { accountNumber: ssn } };
    await expect(resolve(scope, { facts: [fact] })).rejects.toThrow(
      refusal("an SSN", "accountNumber"),
    );
    await typed(scope, ["The 1099-G account number is 666123456."]);
    await expect(resolve(scope, { key: "identity.ssn", value: ssn })).resolves.toBeTruthy();
    await expect(resolve(scope, { routingNumber: ssn })).rejects.toThrow(
      refusal("an SSN and an account number", "routingNumber"),
    );
  });

  it("shares it between the spellings of one number, each with its own token", async () => {
    const scope = await newFiling();
    const [bare] = await typed(scope, ["My employer is Acme, their number is 123456789"]);
    const [dashed] = await typed(scope, ["EIN: 12-3456789"]);
    expect([bare, dashed]).toEqual(["[SSN-1]", "[EIN-1]"]);
    expect(await resolve(scope, { a: { ein: bare }, b: { ein: dashed } })).toEqual({
      a: { ein: "123456789" },
      b: { ein: "12-3456789" },
    });
    await expect(resolve(scope, { employee: { ssn: bare } })).rejects.toThrow(
      refusal("an EIN", "ssn"),
    );
  });

  it("takes the question a bare reply answers as its label", async () => {
    const scope = await newFiling();
    const question = "Thanks for the account number. And what is your SSN?";
    const [token] = await typed(scope, ["666125555"], question);
    expect(await resolve(scope, { key: "identity.ssn", value: token })).toEqual({
      key: "identity.ssn",
      value: "666125555",
    });
    await expect(resolve(scope, { accountNumber: token })).rejects.toThrow(/given as an SSN/);
  });

  it("does not add a kind the number's digits rule out", async () => {
    const scope = await newFiling();
    const token = await vault.tokenFor(scope, "SSN", "666123456", false);
    /* Called a routing number, but the digits fail the bank checksum: it stays unlabeled. */
    expect(await vault.tokenFor(scope, "RTN", "666123456")).toBe(token);
    expect(await vault.allValues(scope)).toMatchObject([{ token, kind: "SSN", said: [] }]);
    expect(await resolve(scope, { ssn: token })).toEqual({ ssn: "666123456" });
  });
});

describe("the model's own tool arguments label nothing", () => {
  it("covers a number the model wrote in a field, without calling it that field's kind", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, ["my SSN is 666123456"]);
    const tokenizer = await vault.createTokenizer(scope);
    /* A replayed tool call: the model once put the taxpayer's SSN in the routing field. */
    const replayed = { routingNumber: "666123456", accountNumber: "4455667788" };
    expect(await tokenizer.modelWrote(replayed)).toEqual({
      routingNumber: token,
      accountNumber: "[ACCT-1]",
    });
    expect(await vault.allValues(scope)).toMatchObject([
      { token, said: ["SSN"] },
      { token: "[ACCT-1]", value: "4455667788", said: [] },
    ]);
    await expect(resolve(scope, { routingNumber: token })).rejects.toThrow(/given as an SSN/);
  });

  it("while a field of a tool's output does", async () => {
    const scope = await newFiling();
    const [token] = await typed(scope, ["Box b (123456789)"]);
    const output = await (
      await vault.createTokenizer(scope)
    ).deep({ employer: { ein: "123456789" } });
    expect(output).toEqual({ employer: { ein: token } });
    expect(await vault.allValues(scope)).toMatchObject([{ token, kind: "SSN", said: ["EIN"] }]);
    await expect(resolve(scope, { employee: { ssn: token } })).rejects.toThrow(/given as an EIN/);
  });
});

describe("a token comes back as the text it replaced", () => {
  it("in text, property names, lists and nested values, whatever characters the number has", async () => {
    const scope = await newFiling();
    const ssn = await vault.tokenFor(scope, "SSN", "666-12-3456");
    const ein = await vault.tokenFor(scope, "EIN", "12-3456789");
    /* Characters that mean something to String.replace, and a value that reads like a token. */
    const account = await vault.tokenFor(scope, "ACCT", "AB-0123 $& $1 \\");
    const tokenText = await vault.tokenFor(scope, "TIN", "[SSN-1]");
    const input = {
      text: `${ssn}${ein} and ${ssn}, again ${ssn}.`,
      [`payer.tin-${ein}.1099nec.x`]: { [`k-${ssn}`]: [ssn, [ein, { deep: account }]] },
      supportingFactKeys: [`w2.ein-${ein}`, `payer.${ssn}`],
      notes: "[SSN] or SSN-1, [W-2]",
      once: tokenText,
      count: 5,
      flag: true,
      none: null,
    };
    expect(await resolve(scope, input)).toEqual({
      text: "666-12-345612-3456789 and 666-12-3456, again 666-12-3456.",
      "payer.tin-12-3456789.1099nec.x": {
        "k-666-12-3456": ["666-12-3456", ["12-3456789", { deep: "AB-0123 $& $1 \\" }]],
      },
      supportingFactKeys: ["w2.ein-12-3456789", "payer.666-12-3456"],
      notes: "[SSN] or SSN-1, [W-2]",
      once: "[SSN-1]",
      count: 5,
      flag: true,
      none: null,
    });
  });
});

describe("a text that no model wrote for a tool", () => {
  it("keeps what only looks like a token or a mark", async () => {
    const scope = await newFiling();
    await vault.tokenFor(scope, "SSN", "666-12-3456");
    const reply = { log: "[SSN-1] on line [ID 3] (?), [ssn-1]", decision: "ORG-1" };
    expect((await resolveDeep(scope, reply, false)).value).toEqual({
      log: "666-12-3456 on line [ID 3] (?), [ssn-1]",
      decision: "ORG-1",
    });
    await expect(resolveDeep(scope, reply)).rejects.toThrow(/marked|not a token/);
  });
});

describe("a routing number written with separators", () => {
  it("reaches a routing field as the nine digits the return needs, and anywhere else as written", async () => {
    const scope = await newFiling();
    const [routing, account] = await typed(scope, [
      "routing number 011-000-015, account number 44-556-677",
    ]);
    const input = {
      routingNumber: routing,
      accountNumber: account,
      sourceNote: `The taxpayer gave ${routing}`,
      "aba routing number": ` ${routing} `,
    };
    const { value, used } = await resolveDeep(scope, input);
    expect(value).toEqual({
      routingNumber: "011000015",
      accountNumber: "44-556-677",
      sourceNote: "The taxpayer gave 011-000-015",
      "aba routing number": "011000015",
    });
    expect(used).toEqual([
      { token: routing, value: "011000015" },
      { token: account, value: "44-556-677" },
      { token: routing, value: "011-000-015" },
    ]);
  });
});

describe("what a field gets for a token", () => {
  it("is the number alone, without the punctuation the model put around the token", async () => {
    const scope = await newFiling();
    await typed(scope, ["routing number 011-000-015, account number 4455667788"]);
    const { value } = await resolveDeep(scope, {
      accountNumber: "[ACCT-1].",
      routingNumber: '"[RTN-1]".',
      note: "[ACCT-1].",
    });
    expect(value).toEqual({
      accountNumber: "4455667788",
      routingNumber: "011000015",
      note: "4455667788.",
    });
  });

  it("is plain digits and dashes, however the number was typed", async () => {
    const scope = await newFiling();
    await typed(scope, [
      "My SSN is \uFF16\uFF16\uFF16-\uFF11\uFF12-\uFF13\uFF14\uFF15\uFF16",
      "my spouse's SSN is 666\u201398\u20137654",
    ]);
    const { value } = await resolveDeep(scope, {
      "identity.ssn": "[SSN-1]",
      "identity.spouse.ssn": "[SSN-2]",
    });
    expect(value).toEqual({ "identity.ssn": "666-12-3456", "identity.spouse.ssn": "666-98-7654" });
  });

  /* A narrow box breaks a name. The payer's stands in a field that is only called "name". */
  it("is a name on one line, whatever the field is called", async () => {
    const text = "Okonedo Mineral\n  Partners LP";
    const scope = await newFiling();
    const tokenizer = await vault.createTokenizer(scope);
    const boxed = [{ kind: "ORG" as const, start: 0, end: text.length, explicit: true }];
    const [{ token }] = await tokenizer.spans(text, { boxed, whole: () => true });
    const input = { payer: { name: token }, note: `Paid by ${token}.` };
    expect((await resolveDeep(scope, input)).value).toEqual({
      payer: { name: "Okonedo Mineral Partners LP" },
      note: "Paid by Okonedo Mineral Partners LP.",
    });
  });

  it.each(["the ACCT-1 token", "BANK-1", "ACCT #1 (checking)"])(
    "refuses the miscopied token %j",
    async (written) => {
      const scope = await newFiling();
      await expect(resolveDeep(scope, { accountNumber: written })).rejects.toThrow(/not a token/);
    },
  );

  /* An amount taken for an account number: as text, the return would not count it. */
  it("is a number for a fact that is an amount", async () => {
    const scope = await newFiling();
    await typed(scope, ["account number 250000", "account number 4455667788"]);
    const { value } = await resolveDeep(scope, {
      facts: [
        { key: "income.other", value: "[ACCT-1]" },
        { key: "bank.reference", value: "[ACCT-2]" },
        { key: "refund.account_number", value: "[ACCT-1]" },
        { key: "savings.ally", value: { balance: "[ACCT-1]", accountNumber: "[ACCT-1]" } },
      ],
      name: "[ACCT-1]",
    });
    expect(value).toEqual({
      facts: [
        { key: "income.other", value: 250000 },
        { key: "bank.reference", value: "4455667788" },
        { key: "refund.account_number", value: "250000" },
        { key: "savings.ally", value: { balance: 250000, accountNumber: "250000" } },
      ],
      name: "250000",
    });
  });
});

/*
 * How ordinary typing labels a nine-digit number (the review's survey of 29
 * phrasings). A kind marked "?" was assumed, not said: the number is still
 * covered, and it may go in any field its digits fit.
 */
describe("the kind ordinary phrasings give a number", () => {
  it.each([
    ["My W-2: Acme Corp, EIN 12-3456789, wages 85000, my SSN 666-12-3456", "", "EIN SSN"],
    ["W-2 from Acme Corp 12-3456789. Box 1 85,000. SSN 666123456", "", "EIN SSN"],
    ["Employer Acme Corp, employer ID 123456789, wages 85000", "", "EIN"],
    ["Acme Corp (123456789) paid me 85000", "", "SSN?"],
    ["box b 12-3456789 box a 666-12-3456", "", "EIN SSN"],
    ["box b 123456789, box a 666123456", "", "SSN? SSN?"],
    ["123456789", "What is the employer's EIN from box b of the W-2?", "EIN"],
    ["12-3456789", "What is the employer's EIN from box b of the W-2?", "EIN"],
    ["it's 123456789", "And the payer's TIN on the 1099-INT?", "TIN"],
    ["666123456", "What is your spouse's Social Security number?", "SSN"],
    ["my ssn is 666123456 and my wife's is 666654321", "", "SSN SSN?"],
    ["EIN 12-3456789 and my social is 666123456", "", "EIN SSN"],
    ["Employer EIN 123456789, employee SSN 666123456", "", "EIN SSN"],
    ["Payer TIN 123456789 recipient TIN 666123456", "", "TIN TIN"],
    ["routing 322271627 account 4455667788", "", "RTN ACCT"],
    ["Routing number: 322271627\nAccount number: 4455667788", "", "RTN ACCT"],
    ["322271627 and 4455667788", "What are the routing and account numbers?", "RTN ACCT"],
    ["322271627", "What is the routing number?", "RTN"],
    ["checking, routing 322271627, acct 4455667788", "", "RTN ACCT"],
    ["my Chase checking: 322271627 / 4455667788", "", "RTN ACCT"],
    ["Chase checking 4455667788 routing 322271627", "", "ACCT RTN"],
    ["direct deposit to routing 322271627 account 4455667788", "", "RTN ACCT"],
    ["bank routing # 322271627, checking account # 123456789", "", "RTN ACCT"],
    ["Dependent: Sam Rivera, 666-33-4444, born 2015", "", "SSN"],
    ["Dependent Sam Rivera 666334444 son", "", "SSN?"],
    ["Childcare provider Little Stars, EIN 123456789", "", "EIN"],
    ["Little Stars Daycare tax id 12-3456789", "", "EIN"],
    ["1099-INT from Ally Bank, payer TIN 12-3456789, account 123456789", "", "EIN ACCT"],
    ["My SSN is 666123456. The 1099-G account number is 666123456.", "", "SSN ACCT"],
  ])("%j after %j: %s", (text, question, kinds) => {
    const found = findIds(text, question).map(
      (match) => `${match.kind}${match.explicit ? "" : "?"}`,
    );
    expect(found.join(" ")).toBe(kinds);
  });
});

/* What Canon says of the facts is stored and shown, and fills in no field (reviewDecision/steps.ts). */
describe("what an answer quotes", () => {
  it("is put back as it was stored, whether or not a field would take it", async () => {
    const scope = await newFiling();
    const facts = [
      { key: "filer.bankAccount.routingNumber", value: "123456789" },
      { key: "filer.taxpayer.ssn", value: "XXX-XX-4417" },
      { key: "dependents.okonedo-adeyemi.firstName", value: "Okonedo" },
      { key: "w2.acme.wages", value: 41000 },
    ];
    const tokenizer = await vault.createTokenizer(scope);
    await tokenizer.text("routing number 123456789, SSN XXX-XX-4417, my son Okonedo Adeyemi");
    const shown = await tokenizer.deep({ facts, routingNumber: "123456789" });
    expect(JSON.stringify(shown)).not.toMatch(/123456789|4417|okonedo/i);
    expect(await quoted(scope, shown)).toEqual({ facts, routingNumber: "123456789" });
    await expect(resolveDeep(scope, shown)).rejects.toThrow();
  });

  it("keeps a token that the filing never issued", async () => {
    expect(await quoted(await newFiling(), { note: "see [SSN-9]" })).toEqual({
      note: "see [SSN-9]",
    });
  });
});
