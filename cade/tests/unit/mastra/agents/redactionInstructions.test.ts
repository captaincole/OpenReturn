import { afterEach, describe, expect, it } from "vitest";
import { followReadHere } from "../../../../src/mastra/redact/setting";

/*
 * Each conversation's prompt is its own text with local reading off, and that text
 * plus one paragraph with it on. The flag is read on every request.
 */

const { cadeInstructions } = await import("../../../../src/mastra/agents/cade.instructions");
const { cadeDeductionsInstructions } =
  await import("../../../../src/mastra/agents/cadeDeductions.instructions");
const { isOwnInstructions, redactionRules } =
  await import("../../../../src/mastra/agents/redaction.instructions");

const conversations = [
  { conversation: "return", instructions: cadeInstructions, person: "user" },
  {
    conversation: "deductions",
    instructions: cadeDeductionsInstructions,
    person: "taxpayer",
  },
] as const;

afterEach(() => {
  followReadHere(false);
});

describe.each(conversations)(
  "the $conversation conversation's instructions",
  ({ conversation, instructions, person }) => {
    it("say nothing of tokens, redaction or read documents with local reading off", async () => {
      followReadHere(false);
      const off = instructions();
      expect(off).not.toMatch(/\[SSN-1\]|\[ACCT-1\]|ID redaction|\[Document/i);
    });

    it("are the same text plus one paragraph with local reading on", async () => {
      followReadHere(false);
      const off = instructions();
      /* The same agent object, a moment later: nothing was read when the module loaded. */
      followReadHere(true);
      const on = instructions();
      expect(on).toBe(`${off}\n\n${redactionRules(conversation)}`);
      /* A heading and one paragraph: nothing a reader of the prompt has to hunt for. */
      expect(redactionRules(conversation).split("\n\n")).toHaveLength(2);
      followReadHere(false);
      expect(instructions()).toBe(off);
    });

    it("are the same for every taxpayer, and only as a whole left out of redaction", async () => {
      followReadHere(true);
      const on = instructions();
      expect(instructions()).toBe(on);
      expect(isOwnInstructions(on)).toBe(true);
      /* What the app may one day add to them is covered, and they with it. */
      for (const other of [`${on}\n\nLives in Oakland, CA`, `Dana. ${on}`, `${on}\n`, ""]) {
        expect(isOwnInstructions(other)).toBe(false);
      }
    });

    it("tell Cade what a token is, how a document reaches him, and what to do about its gaps", () => {
      const rules = redactionRules(conversation);
      expect(rules).toContain("`[SSN-1]`");
      expect(rules).toContain("`[SSN-1b]` is `[SSN-1]`");
      expect(rules).toContain(`pass it to tools exactly as written`);
      /* The page puts the value in when it draws the text. */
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
