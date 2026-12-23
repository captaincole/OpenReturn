import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { reply, scope, send, setScript, storedMessages } from "./attachmentHarness";

/*
 * REDACT_IDS on: a birth date, a phone number and an email address all the way,
 * with Cade's real agent, processors, tools and databases and a scripted model.
 * The user answers a question, the model passes tokens on, and the tools store
 * what the engine reads. The PDF is a synthetic family's Form 1095-A.
 */

const { listFacts } = await import("../../src/mastra/db/taxFacts");
const { loadAndEvaluateScenario } = await import("../../src/mastra/loadScenario");

const factsByKey = async () =>
  new Map(
    (await listFacts(scope, { filingId: scope.filingId })).map((fact) => [fact.key, fact.value]),
  );
const fact = (key: string, value: unknown) => ({
  category: "identity",
  key,
  value,
  sourceNote: "said in chat",
});

/* One call after another, then an answer. */
const steps =
  (...calls: Array<[string, unknown]>): Parameters<typeof setScript>[0] =>
  ({ prompt, tools }) => {
    const lastUser = prompt.map((message) => message.role).lastIndexOf("user");
    const done = prompt.slice(lastUser).filter((message) => message.role === "tool").length;
    const next = calls[done];
    if (!next) return reply("Done.");
    const [tool, input] = next;
    const toolName = tools?.find(({ name }) => name === tool || name === camel(tool))?.name ?? tool;
    return {
      type: "tool-call",
      toolCallId: crypto.randomUUID(),
      toolName,
      input: JSON.stringify(input),
    };
  };
const camel = (id: string) => id.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

afterEach(() => setScript(() => reply("Understood.")));

describe("contact details, REDACT_IDS on", () => {
  const SAID = ["1/1/61", "713-555-0123", "01/01/1961", "alex@example.com"];

  it("typed in answer to Cade are tokens to the model and real in the return", async () => {
    setScript(() => reply("What are your date of birth and your phone number?"));
    await send("return", "Hi, let's start.");
    setScript(
      steps(
        [
          "record-tax-facts",
          {
            year: 2025,
            facts: [
              fact("identity.dob", "[DOB-1961-1]"),
              fact("identity.phone", "[PHONE-1]"),
              fact("filing_status.primary", "single"),
            ],
          },
        ],
        ["get-case-state", { year: 2025 }],
        ["record-tax-facts", { year: 2025, facts: [fact("identity.email", "[EMAIL-1]")] }],
      ),
    );
    const turn = await send("return", "1/1/61 and 713-555-0123");
    expect(turn.sent).toHaveLength(4);
    expect(turn.sent[0]).toContain("[DOB-1961-1] and [PHONE-1]");
    /* get-case-state gives the account's address, and Cade offers it for the return. */
    expect(turn.sent[2]).toContain("[EMAIL-1]");
    for (const prompt of turn.sent) for (const value of SAID) expect(prompt).not.toContain(value);

    const facts = await factsByKey();
    expect(facts.get("identity.dob")).toBe("01/01/1961");
    expect(facts.get("identity.phone")).toBe("713-555-0123");
    expect(facts.get("identity.email")).toBe("alex@example.com");
    const { filingInfo } = await loadAndEvaluateScenario(scope, {
      id: scope.filingId,
      taxYear: 2025,
    });
    /* 65 on December 31, 2025, which the token's year alone would deny. */
    expect(filingInfo).toMatchObject({
      taxpayerBornBeforeJan2_1961: true,
      taxpayerPhone: "7135550123",
    });
    const stored = (await storedMessages()).join("\n");
    for (const value of SAID) expect(stored).not.toContain(value);
  });

  it("on an uploaded 1095-A go to the tool as real dates, and the coverage dates stay", async () => {
    const data = readFileSync(
      resolve(import.meta.dirname, "../fixtures/halvorsen_ng_2024/pdfs/f1095a.pdf"),
    ).toString("base64");
    const person = (name: string, dob: string) => ({
      name,
      dob,
      startDate: "01/01/2024",
      endDate: "12/31/2024",
    });
    setScript(
      steps(
        ["load_tool", { toolNames: ["ingest-1095-a"] }],
        [
          "ingest-1095-a",
          {
            year: 2025,
            marketplaceId: "CO",
            policyNumber: "1",
            recipient: { name: "Magnus", dob: "[DOB-1982-2]" },
            coveredIndividuals: [
              person("Magnus", "[DOB-1982-2]"),
              person("Ingrid", "[DOB-2008-4]"),
            ],
            months: Array.from({ length: 12 }, () => ({})),
            annualTotals: {},
          },
        ],
      ),
    );
    const turn = await send("return", [
      {
        role: "user",
        content: [{ type: "file", mediaType: "application/pdf", filename: "1095a.pdf", data }],
      },
    ]);
    expect(turn.sent[0]).toMatch(/\[DOB-2008-4\] +01\/01\/2024 +12\/31\/2024/);
    for (const prompt of turn.sent) {
      expect(prompt).not.toMatch(/04\/17\/1982|11\/23\/1985|09\/04\/2008/);
    }
    expect((await factsByKey()).get("marketplace.co.1095a.1")).toMatchObject({
      recipient: { dob: "04/17/1982" },
      coveredIndividuals: [
        { dob: "04/17/1982", startDate: "01/01/2024" },
        { dob: "09/04/2008", endDate: "12/31/2024" },
      ],
    });
  });
});
