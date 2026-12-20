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
const { redactionRules } = await import("../../../../src/mastra/agents/redaction.instructions");
const { ATTACHMENT_WITHHELD } = await import("../../../../src/mastra/redact/attachments");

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
const promptOf = (agent: (typeof conversations)[number]["agent"]) =>
  agent.getInstructions({ requestContext: new RequestContext() });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(conversations)(
  "the $conversation conversation's instructions",
  ({ conversation, agent, instructions, person }) => {
    it("say nothing of tokens, redaction or withheld files with REDACT_IDS off", async () => {
      vi.stubEnv("REDACT_IDS", "");
      const off = await promptOf(agent);
      expect(off).toBe(instructions());
      expect(off).not.toMatch(/\[SSN-1\]|\[ACCT-1\]|ID redaction|Attachment withheld/i);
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

    it("tell Cade what a token is, that no file reaches him, and what to do instead", () => {
      const rules = redactionRules(conversation);
      expect(rules).toContain("`[SSN-1]`");
      expect(rules).toContain(`pass it to tools exactly as written`);
      expect(rules).toContain(`never show a token to the ${person}`);
      expect(rules).toContain(
        `\`${ATTACHMENT_WITHHELD}\` in a message means the ${person} tried to send a file`,
      );
      expect(rules).toMatch(/ask them to type the values you need/);
      expect(rules).toMatch(/never call `request-document-upload`/);
      expect(rules).toMatch(/close it with `dismiss-requested-action` and ask for the typed/);
    });
  },
);

describe("the one upload that still works", () => {
  it("is named only where attach-document exists: the return conversation", () => {
    expect(redactionRules("return")).toMatch(/`attachment\.` key.*`attach-document`/s);
    expect(redactionRules("deductions")).not.toContain("attach-document");
  });
});
