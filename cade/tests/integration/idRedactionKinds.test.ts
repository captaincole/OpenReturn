/*
 * REDACT_IDS on, through Cade's real agent: what a taxpayer types, in order, and
 * a scripted model that does what Cade's instructions say, passing each token
 * to the tool in the field it belongs in. The review found sequences here that
 * could never be recorded: a number's first sight fixed its kind, and the tool
 * boundary then refused it for good. Each must record on the first try, or on
 * the second after a refusal that says what to ask.
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newTaxpayer, setScript } from "./scriptedCade";

const { listFacts } = await import("../../src/mastra/db/taxFacts");

beforeAll(() => {
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});

const tokensIn = (text: string) => text.match(/\[[A-Z]+-\d+\]/g) ?? [];

const w2 = (name: string, ein: string) => ({
  year: 2025,
  employer: { name, ein },
  box1: 85000,
  box2: 9000,
  box3: 85000,
  box4: 5270,
  box5: 85000,
  box6: 1232.5,
  box15: "CA",
  box16: 85000,
  box17: 4000,
});

const refundAccount = (routingNumber: string, accountNumber: string) => ({
  year: 2025,
  facts: [
    {
      category: "other",
      key: "refund_deposit.account_1",
      value: { routingNumber, accountNumber, accountType: "checking" },
      sourceNote: "said in chat",
    },
  ],
});

describe("a number typed without a clear label still reaches its field", () => {
  /* Also the ingest tools' boundary: unwrapped, the tool would be handed the token itself. */
  it("an employer's EIN typed bare is ingested with the W-2, on the first try", async () => {
    const { scope, turn } = await newTaxpayer();
    const seen: string[] = [];
    setScript(({ said, step, lastResult, reply, call }) => {
      if (step === 0) {
        seen.push(said);
        return call("load_tool", { toolNames: ["ingest-w2-structured"] });
      }
      if (step === 1) {
        const [name, ein] = tokensIn(said);
        return call("ingest-w2-structured", w2(name ?? "missing", ein ?? "missing"));
      }
      seen.push(lastResult);
      return reply("Recorded the W-2.");
    });
    await turn("My W-2 is from Acme Corp (123456789), wages 85000, federal withholding 9000.");
    expect(seen[0]).toBe(
      "My W-2 is from [ORG-1] ([SSN-1]), wages 85000, federal withholding 9000.",
    );
    expect(seen[1]).not.toContain("123456789");
    expect(await listFacts(scope)).toMatchObject([
      { category: "wages", value: { employerName: "Acme Corp", employerEin: "123456789" } },
    ]);
  });

  it("a routing and an account number typed after 'checking:' are recorded on the first try", async () => {
    const { scope, turn } = await newTaxpayer();
    setScript(({ said, step, reply, call }) => {
      const [routing, account] = tokensIn(said);
      return step === 0
        ? call("record-tax-facts", refundAccount(routing ?? "missing", account ?? "missing"))
        : reply("Recorded.");
    });
    await turn("Send my refund to my Chase checking: 322271627 / 4455667788");
    expect(await listFacts(scope)).toMatchObject([
      {
        key: "refund_deposit.account_1",
        value: { routingNumber: "322271627", accountNumber: "4455667788" },
      },
    ]);
  });

  it("a routing number first called an account is refused with what to ask, then recorded", async () => {
    const { scope, turn } = await newTaxpayer();
    const results: string[] = [];
    setScript(({ said, step, lastResult, reply, call }) => {
      if (step > 0) {
        results.push(lastResult);
        return reply("Is that the routing number or the account number?");
      }
      const [first = "missing", second = "4455667788"] = tokensIn(said);
      return call("record-tax-facts", refundAccount(first, second));
    });
    await turn("My checking account is 322271627.");
    expect(results[0]).toContain(
      "This value was given as an account number, so it can't go in routingNumber. " +
        "Ask the taxpayer to confirm what it is.",
    );
    expect(await listFacts(scope)).toEqual([]);
    await turn("Sorry, 322271627 is the routing number. The account number is 4455667788.");
    expect(results[1]).toContain("recorded");
    expect(await listFacts(scope)).toMatchObject([
      { value: { routingNumber: "322271627", accountNumber: "4455667788" } },
    ]);
    expect(results.join(" ")).not.toMatch(/322271627|4455667788/);
  });
});

describe("what is not an ID stays as it was typed in later turns", () => {
  it("a payer whose name has a digit is one name, and in small letters none", async () => {
    const { turn } = await newTaxpayer();
    const seen: string[] = [];
    setScript(({ said, step, reply, call }) => {
      if (step === 0) seen.push(said);
      if (!said.includes("interest 420")) return reply("Noted.");
      if (step === 0) return call("load_tool", { toolNames: ["ingest-1099-int"] });
      if (step === 1) {
        const payer = { name: "1st Source Bank", tin: tokensIn(said)[0] };
        return call("ingest-1099-int", { year: 2025, payer, box1: 420 });
      }
      return reply("Recorded the 1099-INT.");
    });
    await turn("I have a 1099-INT from 1st Source Bank, payer TIN 12-3456789, interest 420.");
    const later =
      "Does 1st Source Bank also send a 1099-DIV? My 1st source bank statement shows dividends.";
    await turn(later);
    expect(seen).toEqual([
      "I have a 1099-INT from [ORG-1], payer TIN [EIN-1], interest 420.",
      later.replace("1st Source Bank", "[ORG-1]"),
    ]);
  });

  it("an amount recorded under a key that ends in social_security stays a number", async () => {
    const { turn } = await newTaxpayer();
    const seen: string[] = [];
    const assumption = {
      category: "retirement",
      key: "retirement.social_security",
      value: 24000,
      sourceNote: "verbal, rough",
    };
    setScript(({ said, step, reply, call }) => {
      if (step === 0) seen.push(said);
      return step === 0 && said.includes("Social Security benefits")
        ? call("record-assumptions", { year: 2025, assumptions: [assumption] })
        : reply("Noted.");
    });
    await turn("My Social Security benefits were about 24000 last year.");
    const later = "I also paid 24000 in rent and 24,000 for a car.";
    await turn(later);
    expect(seen[1]).toBe(later);
  });
});
