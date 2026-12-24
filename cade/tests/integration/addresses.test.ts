import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newTaxpayer, setScript } from "./scriptedCade";

/*
 * REDACT_IDS on: an address given in answer to Cade's question, through his real
 * agent, tools and databases with a scripted model. He sees tokens and the state,
 * the return gets the address, and his own instructions stay as they are written,
 * also where they use a city of the taxpayer's as an example.
 */

const { cade } = await import("../../src/mastra/agents/cade");
const { cadeInstructions } = await import("../../src/mastra/agents/cade.instructions");
const { listFacts } = await import("../../src/mastra/db/taxFacts");
const { mainThreadId } = await import("../../src/mastra/threads");

beforeAll(() => {
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});

const PARTS = /Lakeshore|Oakland|94606/i;

describe("an address in the conversation, REDACT_IDS on", () => {
  it("is asked for, answered, recorded and read back", async () => {
    const { scope, turn } = await newTaxpayer();
    setScript(({ reply }) => reply("What's your home address?"));
    await turn("Hi, let's start.");
    const seen: string[] = [];
    setScript(({ said, step, lastResult, reply, call }) => {
      if (step > 0) {
        seen.push(lastResult);
        return reply("Got it: [ADDR-1], [CITY-1], CA.");
      }
      seen.push(said);
      const part = (key: string, value: string) => ({
        category: "identity",
        key: `identity.address.${key}`,
        value,
        sourceNote: "said in chat",
      });
      return call("record-tax-facts", {
        year: 2025,
        facts: [
          part("street", "[ADDR-1]"),
          part("apt", "[ADDR-2]"),
          part("city", "[CITY-1]"),
          part("state", "CA"),
          part("zip", "[ZIP-1]"),
        ],
      });
    });
    await turn("2245 lakeshore ave apt 3, oakland, ca 94606");
    expect(seen[0]).toContain("[ADDR-1] [ADDR-2], [CITY-1], ca [ZIP-1]");
    for (const text of seen) expect(text).not.toMatch(PARTS);
    const facts = new Map((await listFacts(scope)).map((row) => [row.key, row.value]));
    expect(Object.fromEntries(facts)).toMatchObject({
      "identity.address.street": "2245 lakeshore ave",
      "identity.address.apt": "apt 3",
      "identity.address.city": "oakland",
      "identity.address.state": "CA",
      "identity.address.zip": "94606",
    });
    /* A later request replays all of it, and the case state holds it too. */
    let system = "";
    setScript((given) => {
      const { said, step, lastResult, reply, call } = given;
      system = given.system;
      seen.push(said, lastResult);
      return step === 0 ? call("get-case-state", { year: 2025 }) : reply("Next question.");
    });
    await turn("My rental on Lakeshore Ave is in Oakland, CA too.");
    for (const text of seen) expect(text).not.toMatch(/2245|Oakland|94606/i);
    /* His instructions keep their own examples, though this taxpayer lives there. */
    expect(system).toContain('county from city+state ("Oakland, CA" \u2192 Alameda County)');
    expect(system).toContain("ask for the county");
  });

  it("leaves nothing but his own instructions out: memory, case state and a skill are covered", async () => {
    const { userId, turn } = await newTaxpayer();
    const home = "2245 Lakeshore Ave Apt 3, Oakland, CA 94606";
    setScript(({ reply }) => reply("What's your home address?"));
    await turn("Hi, let's start.");
    /* A plan saved before the flag was on. */
    const memory = await cade.getMemory();
    await memory!.updateWorkingMemory({
      threadId: mainThreadId(userId, 2025),
      resourceId: userId,
      workingMemory: JSON.stringify({
        plan: [{ id: "home", title: `Confirm ${home}`, status: "todo", note: "Oakland, CA" }],
      }),
    });
    const seen: string[] = [];
    setScript(({ system, said, step, lastResult, reply, call }) => {
      /* His instructions once, to the letter, and everything else around them. */
      const others = system.split(cadeInstructions());
      expect(others).toHaveLength(2);
      seen.push(...others, said, lastResult);
      if (step === 0) return call("skill", { name: "w-2" });
      if (step === 1) return call("get-case-state", { year: 2025 });
      return reply("Next question.");
    });
    await turn(home);
    expect(seen.join("\n")).toContain("Confirm [ADDR-1] [ADDR-2], [CITY-1], CA [ZIP-1]");
    expect(seen.join("\n")).toContain("ingest-w2-structured");
    for (const text of seen) expect(text).not.toMatch(PARTS);
  });
});
