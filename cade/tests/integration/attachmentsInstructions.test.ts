import { afterEach, describe, expect, it, vi } from "vitest";
import {
  base64,
  callThenReply,
  conversationOf,
  reply,
  send,
  setScript,
  type ConversationName,
} from "./attachmentHarness";

/*
 * REDACT_IDS on: what Cade is told about files, and that the upload cards the
 * web app shows work as they do with it off. Synthetic bytes; the SSN in them
 * uses area 666.
 */

const { redactionRules } = await import("../../src/mastra/agents/redaction.instructions");
const { getAppDb } = await import("../../src/mastra/db/appDb");

const w2Card = {
  documentType: "W-2",
  title: "Upload your 2025 W-2",
  detail: "Need box 1 and box 2.",
};

const cards = async () => {
  const rows = await getAppDb().execute(
    "SELECT id, conversation, status FROM requested_actions ORDER BY created_at",
  );
  return rows.rows.map((row) => ({ ...row }));
};

afterEach(async () => {
  vi.unstubAllEnvs();
  setScript(() => reply("Understood."));
  await getAppDb().execute("DELETE FROM requested_actions");
});

describe.each<ConversationName>(["return", "deductions"])(
  "the system text of a turn in the %s conversation",
  (conversation) => {
    const systemText = async (flag: "0" | "1") => {
      vi.stubEnv("REDACT_IDS", flag);
      const turn = await send(conversation, "Hello.");
      const prompt = JSON.parse(turn.sent[0]) as Array<{ role: string; content: string }>;
      return prompt.filter((message) => message.role === "system").map((each) => each.content);
    };

    it("gains one paragraph with REDACT_IDS on, and nothing else changes", async () => {
      const [instructions, ...rest] = await systemText("0");
      expect(instructions).not.toMatch(/ID redaction|\[SSN-1\]|Attachment withheld/);
      /* The same process a moment later: the flag is read on every request. */
      expect(await systemText("1")).toEqual([
        `${instructions}\n\n${redactionRules(conversation)}`,
        ...rest,
      ]);
      expect(await systemText("0")).toEqual([instructions, ...rest]);
    });
  },
);

describe.each<ConversationName>(["return", "deductions"])(
  "an upload card in the %s conversation",
  (conversation) => {
    it("is made, and closes when its upload could not be read", async () => {
      setScript(callThenReply(/request.?document/i, { year: 2025, ...w2Card }));
      await send(conversation, "I have my W-2 as a PDF.");
      expect(await cards()).toMatchObject([{ conversation, status: "open" }]);
      /* The web app marks the card when the upload starts: it then reads "Cade is reviewing this…". */
      await getAppDb().execute("UPDATE requested_actions SET status = 'processing'");
      /* A model that does what the redaction paragraph of its prompt says. */
      setScript(callThenReply(/dismiss/i, { documentType: "W-2" }));
      /* The message the web app sends after a card upload (RequestedActions.tsx). */
      const turn = await send(conversation, [
        {
          role: "user",
          content: [
            { type: "text", text: "Uploaded W-2 — w2.pdf" },
            {
              type: "file",
              mediaType: "application/pdf",
              filename: "w2.pdf",
              data: base64("%PDF-1.4 CARD SSN 666-12-3456"),
            },
          ],
        },
      ]);
      expect(turn.sent[0]).toContain("close it with `dismiss-requested-action`");
      expect(conversationOf(turn.sent[0]).at(-1)).toMatchObject({
        role: "user",
        content: [
          { type: "text", text: "Uploaded W-2 — w2.pdf" },
          { type: "text", text: expect.stringMatching(/^\[Document "w2\.pdf" was not read\. /) },
        ],
      });
      expect(await cards()).toMatchObject([{ status: "resolved" }]);
    });
  },
);
