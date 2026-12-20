import { afterEach, describe, expect, it, vi } from "vitest";
import {
  base64,
  callThenReply,
  conversationOf,
  reply,
  scope,
  send,
  setScript,
  type ConversationName,
} from "./attachmentHarness";

/*
 * REDACT_IDS on: what Cade is told about files, and what follows for the upload
 * cards the web app shows. He cannot read a file, so a card that asks for one
 * is a dead end: he makes none, and a card that was already open must not stay
 * on "Cade is reviewing this…" after the taxpayer uploads from it.
 * Synthetic bytes; the SSN in them uses area 666.
 */

const { ATTACHMENT_WITHHELD, UPLOAD_REFUSAL } = await import("../../src/mastra/redact/attachments");
const { redactionRules } = await import("../../src/mastra/agents/redaction.instructions");
const { getAppDb } = await import("../../src/mastra/db/appDb");
const { requestUpload } = await import("../../src/mastra/db/requestedActions");

const w2Card = {
  taxYear: 2025,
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

describe("an upload from a card that was open before REDACT_IDS was on", () => {
  it("reaches Cade as a turn, so he can close the card", { timeout: 20_000 }, async () => {
    const card = await requestUpload(scope, { conversation: "return", ...w2Card });
    /* The web app marks the card when the upload starts: it now reads "Cade is reviewing this…". */
    await getAppDb().execute({
      sql: "UPDATE requested_actions SET status = 'processing' WHERE id = ?",
      args: [card.id],
    });
    /* A model that does what the redaction paragraph of its prompt says. */
    setScript(callThenReply(/dismiss/i, { documentType: "W-2" }));
    /* The message the web app sends after a card upload (RequestedActions.tsx). */
    const turn = await send("return", [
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
    expect(turn.tripwire).toBe(false);
    expect(turn.sent).toHaveLength(2);
    expect(turn.sent[0]).toContain("close it with `dismiss-requested-action`");
    expect(conversationOf(turn.sent[0]).at(-1)).toMatchObject({
      role: "user",
      content: [
        { type: "text", text: "Uploaded W-2 — w2.pdf" },
        { type: "text", text: ATTACHMENT_WITHHELD },
      ],
    });
    expect(await cards()).toMatchObject([{ id: card.id, status: "resolved" }]);
  });
});

describe.each<ConversationName>(["return", "deductions"])(
  "a request for an upload in the %s conversation",
  (conversation) => {
    it("makes no card, and the model reads why on its next step", { timeout: 20_000 }, async () => {
      setScript(callThenReply(/request.?document/i, { year: 2025, ...w2Card }));
      const turn = await send(conversation, "I have my W-2 as a PDF.");
      expect(turn.sent).toHaveLength(2);
      /* The tool's own words, not the generic line a thrown error becomes. */
      expect(turn.sent[1]).toContain(UPLOAD_REFUSAL);
      expect(await cards()).toEqual([]);
    });
  },
);
