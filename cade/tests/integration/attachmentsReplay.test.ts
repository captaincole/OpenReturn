import { describe, expect, it, vi } from "vitest";
import {
  base64,
  callThenReply,
  conversationOf,
  fileParts,
  reply,
  seed,
  send,
  setScript,
  storedMessages,
} from "./attachmentHarness";

/*
 * REDACT_IDS on, over threads that already hold files: turns saved while the
 * flag was off. A new text turn replays those messages. No stored file may
 * reach a prompt, on any model call of the turn, and the turn must run. The
 * stored messages stay as they were. Synthetic bytes; SSNs use area 666.
 */

const { ATTACHMENT_WITHHELD } = await import("../../src/mastra/redact/attachments");

const bytes = (tag: string) => base64(`%PDF-1.4 REPLAY-${tag} SSN 666-12-3456 and more bytes`);
const say = (text: string) => ({ type: "text", text });
const user = (...parts: unknown[]) => ({ role: "user" as const, content: { parts } });
const cade = (...parts: unknown[]) => ({ role: "assistant" as const, content: { parts } });
const toolResult = (result: unknown) => ({
  type: "tool-invocation",
  toolInvocation: {
    state: "result",
    toolCallId: crypto.randomUUID(),
    toolName: "getCaseState",
    args: {},
    result,
  },
});

const pdfUrl = (data: string) => `data:application/pdf;base64,${data}`;
const file = (data: string, mimeType = "application/pdf") => ({ type: "file", mimeType, data });
const attachment = (data: string) => ({
  name: "w2.pdf",
  contentType: "application/pdf",
  url: pdfUrl(data),
});

type Seeded = Parameters<typeof seed>[1];

/* Each way a thread can hold a file: the turn that saved it, for the file's bytes or address. */
const shapes: Array<{ name: string; file?: string; turn: (file: string) => Seeded }> = [
  {
    name: "a file part with a data URL",
    turn: (data) => [user(say("old upload"), file(pdfUrl(data))), cade(say("read"))],
  },
  {
    name: "a file part with raw base64",
    turn: (data) => [user(say("old upload"), file(data, "image/png")), cade(say("read"))],
  },
  {
    name: "a file part with an http address",
    file: "https://files.example.com/REPLAY.pdf",
    turn: (address) => [user(say("old upload"), file(address)), cade(say("read"))],
  },
  {
    name: "a file only in experimental_attachments",
    turn: (data) => [
      {
        role: "user",
        content: { parts: [say("old upload")], experimental_attachments: [attachment(data)] },
      },
      cade(say("read")),
    ],
  },
  {
    name: "a file part and experimental_attachments",
    turn: (data) => [
      {
        role: "user",
        content: {
          parts: [say("old upload"), file(pdfUrl(data))],
          experimental_attachments: [attachment(data)],
        },
      },
      cade(say("read")),
    ],
  },
  {
    name: "an image part",
    turn: (data) => [
      user(say("old upload"), {
        type: "image",
        image: `data:image/png;base64,${data}`,
        mimeType: "image/png",
      }),
      cade(say("read")),
    ],
  },
  {
    name: "a file on Cade's own message",
    turn: (data) => [user(say("old upload")), cade(say("read"), file(data, "image/png"))],
  },
  {
    name: "a tool result with content parts",
    turn: (data) => [
      user(say("old upload")),
      cade(toolResult({ content: [{ type: "image", data, mimeType: "image/png" }] }), say("read")),
    ],
  },
  {
    name: "a tool result that is a list of parts",
    turn: (data) => [
      user(say("old upload")),
      cade(toolResult([say("see"), { type: "image", data, mimeType: "image/png" }]), say("read")),
    ],
  },
  {
    name: "a custom data part",
    turn: (data) => [
      user(say("old upload"), { type: "data-file", data: { base64: data } }),
      cade(say("read")),
    ],
  },
];

describe.each(["return", "deductions"] as const)(
  "a %s thread that holds a file from before REDACT_IDS was on",
  (conversation) => {
    it.each(shapes.map((shape, index) => ({ ...shape, index })))(
      "replays the words and not the file: $name",
      async ({ turn, index, file: address }) => {
        const held = address ?? bytes(`${conversation}-${index}`);
        await seed(conversation, turn(held));
        const before = await storedMessages();
        /* The web app streams; a script calls generate. Both replay the thread. */
        for (const mode of ["stream", "generate"] as const) {
          const next = await send(conversation, "A new text turn.", { mode });
          expect(next.tripwire).toBe(false);
          expect(next.sent).toHaveLength(1);
          expect(next.sent[0]).toContain("old upload");
          expect(next.sent[0]).not.toContain(held);
          expect(fileParts(next.sent[0])).toEqual([]);
        }
        /* Replay changes what is sent, not what the earlier turn saved. */
        expect((await storedMessages()).slice(0, before.length)).toEqual(before);
      },
    );
  },
);

describe("a turn that calls a tool", () => {
  it("replays no stored file on either of its model calls", async () => {
    const held = bytes("two-calls");
    await seed("return", [
      {
        role: "user",
        content: {
          parts: [say("old upload"), file(pdfUrl(held))],
          experimental_attachments: [attachment(held)],
        },
      },
      cade(say("read")),
    ]);
    setScript(callThenReply(/getCaseState|get-case-state/i, { year: 2025 }));
    try {
      const turn = await send("return", "Where do we stand?");
      expect(turn.sent).toHaveLength(2);
      for (const prompt of turn.sent) {
        expect(prompt).not.toContain(held);
        expect(fileParts(prompt)).toEqual([]);
        expect(prompt).toContain("old upload");
        expect(JSON.stringify(conversationOf(prompt))).toContain(ATTACHMENT_WITHHELD);
      }
    } finally {
      setScript(() => reply("Understood."));
    }
  });
});

describe("a stored reasoning block that holds an ID", () => {
  it("is left out whole, and a message that was only that block goes with it", async () => {
    const thought = "The W-2 shows SSN 666-12-3456.";
    const reasoning = (text: string) => ({
      type: "reasoning",
      reasoning: text,
      details: [{ type: "text", text }],
    });
    await seed("return", [
      user(say("old question")),
      cade(reasoning(thought)),
      cade(reasoning("Confirm the filing year."), say("old answer")),
    ]);
    for (const mode of ["stream", "generate"] as const) {
      const turn = await send("return", "And then?", { mode });
      expect(turn.tripwire).toBe(false);
      expect(turn.sent).toHaveLength(1);
      expect(turn.sent[0]).not.toMatch(/666-12-3456|The W-2 shows/);
      /* The block without an ID is replayed as it was. */
      expect(turn.sent[0]).toContain("Confirm the filing year.");
      expect(turn.sent[0]).toContain("old answer");
    }
  });
});

describe("once redaction is off again", () => {
  it("sends a stored file as before", async () => {
    const held = bytes("flag-off");
    await seed("deductions", [user(say("old upload"), file(pdfUrl(held))), cade(say("read"))]);
    vi.stubEnv("REDACT_IDS", "0");
    try {
      const turn = await send("deductions", "Redaction is off now.");
      expect(turn.sent[0]).toContain(held);
      expect(fileParts(turn.sent[0])).toContain("file");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
