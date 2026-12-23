import { RequestContext } from "@mastra/core/request-context";
import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * Each conversation's prompt is its own text with REDACT_IDS off, and that text
 * plus one paragraph with it on. The flag is read on every request.
 */

/* A hosted model name, so the agents load; no test here calls a model. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";

const { cade } = await import("../../../../src/mastra/agents/cade");
const { cadeDeductions } = await import("../../../../src/mastra/agents/cadeDeductions");
const { cadeInstructions } = await import("../../../../src/mastra/agents/cade.instructions");
const { cadeDeductionsInstructions } =
  await import("../../../../src/mastra/agents/cadeDeductions.instructions");
const { isOwnInstructions, redactionRules } =
  await import("../../../../src/mastra/agents/redaction.instructions");
const { UNSURE } = await import("../../../../src/mastra/redact/idText");

const conversations = [
  { conversation: "return", agent: cade, instructions: cadeInstructions, person: "user" },
  {
    conversation: "deductions",
    agent: cadeDeductions,
    instructions: cadeDeductionsInstructions,
    person: "taxpayer",
  },
] as const;

/* What the agent itself would send as its system text on a request made now. */
const promptOf = (agent: (typeof conversations)[number]["agent"], userId = "owner-1") =>
  agent.getInstructions({ requestContext: new RequestContext([["userId", userId]]) as never });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(conversations)(
  "the $conversation conversation's instructions",
  ({ conversation, agent, instructions, person }) => {
    it("say nothing of tokens, redaction or read documents with REDACT_IDS off", async () => {
      vi.stubEnv("REDACT_IDS", "");
      const off = await promptOf(agent);
      expect(off).toBe(instructions());
      expect(off).not.toMatch(/\[SSN-1\]|\[ACCT-1\]|ID redaction|\[Document/i);
    });

    it("are the same text plus one paragraph with REDACT_IDS on", async () => {
      vi.stubEnv("REDACT_IDS", "");
      const off = await promptOf(agent);
      /* The same agent object, a moment later: nothing was read when the module loaded. */
      vi.stubEnv("REDACT_IDS", "1");
      const on = await promptOf(agent);
      expect(on).toBe(`${off}\n\n${redactionRules(conversation)}`);
      /* A heading and one paragraph: nothing a reader of the prompt has to hunt for. */
      expect(redactionRules(conversation).split("\n\n")).toHaveLength(2);
      vi.stubEnv("REDACT_IDS", "0");
      expect(await promptOf(agent)).toBe(off);
    });

    it("are the same for every taxpayer, and only as a whole left out of redaction", async () => {
      vi.stubEnv("REDACT_IDS", "1");
      const on = (await promptOf(agent)) as string;
      expect(await promptOf(agent, "owner-2")).toBe(on);
      expect(isOwnInstructions(on)).toBe(true);
      /* What Mastra or the app may one day add to them is covered, and they with it. */
      for (const other of [`${on}\n\nLives in Oakland, CA`, `Dana. ${on}`, `${on}\n`, ""]) {
        expect(isOwnInstructions(other)).toBe(false);
      }
    });

    it("tell Cade what a token is, how a document reaches him, and what to do about its gaps", () => {
      const rules = redactionRules(conversation);
      expect(rules).toContain("`[SSN-1]`");
      expect(rules).toContain("`[SSN-1b]` is `[SSN-1]`");
      expect(rules).toContain(`pass it to tools exactly as written`);
      /* web/lib/tokens.ts puts the value in when it draws the text. */
      expect(rules).toContain(`Write it the same way to the ${person}, brackets included`);
      expect(rules).toContain("only its last four digits");
      /* The words the text of a document has (documents/forModel.ts). */
      expect(rules).toMatch(/a line that starts `\[Document`.*`\[End of document`/);
      /* A tool refuses the mark (redact/idResolve.ts). */
      expect(rules).toMatch(/`\(\?\)` was hard to read: .* pass it without the mark\./);
      expect(rules).toMatch(/says `not read` did not reach you: .*copy that can be read/);
      expect(rules).toMatch(/close it with `dismiss-requested-action`/);
    });
  },
);
