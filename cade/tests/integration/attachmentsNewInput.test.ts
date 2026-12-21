import { ENGINE_ROOT } from "@openreturn/engine/paths";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  base64,
  conversationOf,
  fileParts,
  send,
  storedMessages,
  type ConversationName,
} from "./attachmentHarness";

/*
 * REDACT_IDS on, and the user sends a file with a message. The turn must run:
 * the model gets the text typed with the file and a line where the file was,
 * and the file reaches no prompt and is not saved with the message. Each case
 * is one shape a request can give a file, in both of Cade's conversations.
 * Synthetic bytes only; the SSN in them uses area 666, never issued.
 */

const { ATTACHMENT_WITHHELD } = await import("../../src/mastra/redact/attachments");

interface Shape {
  name: string;
  /* The request for a marker that stands for the file's bytes, name or address. */
  request: (marker: string, text: string) => { messages: unknown; context?: unknown };
  /* How the marker is made: file bytes as base64, or an address. */
  marker?: (tag: string) => string;
  /* The one shape whose marker stays in the saved message. */
  saved?: boolean;
}

const pdf = (tag: string) => base64(`%PDF-1.4 ${tag} SSN 666-12-3456`);
const address = (tag: string) => `https://files.example.com/${tag}.pdf`;
const dataUrl = (marker: string) => `data:application/pdf;base64,${marker}`;
const user = (...content: unknown[]) => [{ role: "user", content }];
const say = (text: string) => ({ type: "text", text });

const shapes: Shape[] = [
  {
    name: "a file part with base64 data",
    request: (data, text) => ({
      messages: user(say(text), { type: "file", mediaType: "application/pdf", data }),
    }),
  },
  {
    name: "an image part with an http address",
    marker: address,
    request: (image, text) => ({ messages: user(say(text), { type: "image", image }) }),
  },
  {
    name: "a file part with an http address",
    marker: address,
    request: (data, text) => ({
      messages: user(say(text), { type: "file", mediaType: "application/pdf", data }),
    }),
  },
  {
    name: "an image part with binary data",
    request: (marker, text) => ({
      messages: user(say(text), {
        type: "image",
        image: Buffer.from(marker, "base64"),
        mediaType: "image/png",
      }),
    }),
  },
  {
    name: "a file part whose data is a URL object",
    marker: address,
    request: (marker, text) => ({
      messages: user(say(text), {
        type: "file",
        mediaType: "application/pdf",
        data: new URL(marker),
      }),
    }),
  },
  {
    name: "an OpenAI-style image_url part",
    request: (marker, text) => ({
      messages: user(say(text), { type: "image_url", image_url: { url: dataUrl(marker) } }),
    }),
  },
  {
    name: "an older UI message with experimental_attachments",
    request: (marker, text) => ({
      messages: [
        {
          role: "user",
          content: text,
          experimental_attachments: [
            { name: "w2.pdf", contentType: "application/pdf", url: dataUrl(marker) },
          ],
        },
      ],
    }),
  },
  {
    name: "a UI message with a file part",
    request: (marker, text) => ({
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          parts: [say(text), { type: "file", mediaType: "application/pdf", url: dataUrl(marker) }],
        },
      ],
    }),
  },
  {
    name: "a UI message with a source-document part",
    marker: (tag) => `title-${tag}`,
    request: (title, text) => ({
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          parts: [
            say(text),
            { type: "source-document", sourceId: "s1", mediaType: "application/pdf", title },
          ],
        },
      ],
    }),
  },
  {
    name: "a UI message with a custom data part",
    /* Mastra saves an application's data part with the message and sends it to no model. */
    saved: true,
    request: (base64Data, text) => ({
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          parts: [say(text), { type: "data-file", data: { base64: base64Data } }],
        },
      ],
    }),
  },
  {
    name: "a stored-format message sent directly",
    request: (data, text) => ({
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          createdAt: new Date(),
          content: {
            format: 2,
            parts: [say(text), { type: "file", mimeType: "application/pdf", data }],
          },
        },
      ],
    }),
  },
  {
    name: "a stored-format message with the file only in experimental_attachments",
    request: (marker, text) => ({
      messages: [
        {
          id: crypto.randomUUID(),
          role: "user",
          createdAt: new Date(),
          content: {
            format: 2,
            parts: [say(text)],
            experimental_attachments: [
              { name: "w2.pdf", contentType: "application/pdf", url: dataUrl(marker) },
            ],
          },
        },
      ],
    }),
  },
  {
    name: "a file on an assistant-role message of the request",
    request: (data, text) => ({
      messages: [
        {
          role: "assistant",
          content: [say("Earlier."), { type: "file", mediaType: "image/png", data }],
        },
        { role: "user", content: text },
      ],
    }),
  },
  {
    name: "a tool result of the request with media content",
    request: (data, text) => {
      const call = { toolCallId: crypto.randomUUID(), toolName: "getCaseState" };
      const value = [say("See the image."), { type: "media", data, mediaType: "image/png" }];
      return {
        messages: [
          { role: "assistant", content: [{ type: "tool-call", ...call, input: {} }] },
          {
            role: "tool",
            content: [{ type: "tool-result", ...call, output: { type: "content", value } }],
          },
          { role: "user", content: text },
        ],
      };
    },
  },
  {
    name: "two user messages, the first one only a file",
    request: (data, text) => ({
      messages: [
        { role: "user", content: [{ type: "file", mediaType: "application/pdf", data }] },
        { role: "user", content: text },
      ],
    }),
  },
  {
    name: "a file in the request's context option",
    request: (data, text) => ({
      messages: text,
      context: user(say("Context."), { type: "file", mediaType: "application/pdf", data }),
    }),
  },
  {
    name: "a data URL typed into the text",
    request: (marker, text) => ({ messages: `${text} ${dataUrl(marker)}` }),
  },
];

/* Every file sent so far, to look for in the turns that replay those messages. */
const files: string[] = [];

describe.each<ConversationName>(["return", "deductions"])(
  "a new file in the %s conversation, REDACT_IDS on",
  (conversation) => {
    it.each(shapes.map((shape, index) => ({ ...shape, index })))(
      "runs the turn on the text and withholds $name",
      async ({ request, marker = pdf, saved = false, index }) => {
        const tag = `NEW-${conversation}-${index}`;
        const file = marker(tag);
        const text = `Text typed with ${tag}.`;
        files.push(file);
        const { messages, context } = request(file, text);
        const turn = await send(conversation, messages, { context });
        expect(turn.tripwire).toBe(false);
        expect(turn.sent).toHaveLength(1);
        expect(turn.sent[0]).toContain(text);
        expect(turn.sent[0]).not.toContain(file);
        expect(fileParts(turn.sent[0])).toEqual([]);
        const stored = (await storedMessages()).join("\n");
        expect(stored).toContain(text);
        expect(stored.includes(file)).toBe(saved);
      },
    );

    it("sends no file on a later plain turn either, by stream or by generate", async () => {
      for (const mode of ["stream", "generate"] as const) {
        const turn = await send(conversation, "A plain follow-up.", { mode });
        expect(turn.tripwire).toBe(false);
        expect(turn.sent).toHaveLength(1);
        expect(turn.sent[0]).toContain(ATTACHMENT_WITHHELD);
        for (const file of files) expect(turn.sent[0]).not.toContain(file);
        expect(fileParts(turn.sent[0])).toEqual([]);
      }
    });
  },
);

describe("the text typed with a file", () => {
  const sentence = "Here is my W-2, and my wife's name is Dana.";
  const file = pdf("W2-WITH-TEXT");
  const attached = { type: "file", mediaType: "application/pdf", filename: "w2.pdf", data: file };
  const message = user(say(sentence), attached);

  it("reaches the model with a line where the file was, and that is what is saved", async () => {
    /* A sentence of its own: the count of saved messages below is then of this turn only. */
    const sentence = "Here is my W-2, and my husband's name is Sam.";
    const turn = await send("return", user(say(sentence), attached));
    const shown = conversationOf(turn.sent[0]).at(-1);
    expect(shown).toMatchObject({
      role: "user",
      content: [
        { type: "text", text: sentence },
        { type: "text", text: ATTACHMENT_WITHHELD },
      ],
    });
    const saved = (await storedMessages()).filter((content) => content.includes(sentence));
    expect(saved).toHaveLength(1);
    expect(JSON.parse(saved[0])).toMatchObject({
      parts: [
        { type: "text", text: sentence },
        { type: "text", text: ATTACHMENT_WITHHELD },
      ],
    });
    expect(saved[0]).not.toMatch(/experimental_attachments|"type":"file"/);
    expect(saved[0]).not.toContain(file);
  });

  it.each<ConversationName>(["return", "deductions"])(
    "reaches the model the same way when a script calls generate: %s",
    async (conversation) => {
      const turn = await send(conversation, message, { mode: "generate" });
      expect(turn.tripwire).toBe(false);
      expect(turn.sent).toHaveLength(1);
      expect(conversationOf(turn.sent[0]).at(-1)?.content).toMatchObject([
        { type: "text", text: sentence },
        { type: "text", text: ATTACHMENT_WITHHELD },
      ]);
      expect(turn.sent[0]).not.toContain(file);
      expect((await storedMessages()).join("\n")).not.toContain(file);
    },
  );
});

/*
 * The ID redactor is listed before the PDF rasterizer, which is as upstream
 * wrote it. A real one-page PDF of a synthetic taxpayer, so it can be rendered.
 */
describe.each<ConversationName>(["return", "deductions"])(
  "a PDF in the %s conversation",
  (conversation) => {
    const w2 = readFileSync(resolve(ENGINE_ROOT, "tests/scenarios/alex/docs/01-alex-w2.pdf"));
    const sentence = "Here is my W-2.";
    const data = w2.toString("base64");
    const message = user(say(sentence), {
      type: "file",
      mediaType: "application/pdf",
      filename: "w2.pdf",
      data,
    });
    /* What the last user message looked like to the model, for one setting of the environment. */
    const shownWith = async (env: Record<string, string>) => {
      for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
      try {
        const turn = await send(conversation, message);
        return conversationOf(turn.sent[0]).at(-1)?.content;
      } finally {
        vi.unstubAllEnvs();
      }
    };
    const localModel = { CADE_MODEL: "ollama/test-model", CADE_MODEL_URL: "http://localhost/v1" };

    it("is withheld before anything renders it, for a model that cannot read PDFs", async () => {
      const shown = await shownWith(localModel);
      expect(shown).toMatchObject([say(sentence), say(ATTACHMENT_WITHHELD)]);
      expect(shown).toHaveLength(2);
    });

    it("is sent as it is with redaction off, to a model that reads PDFs", async () => {
      expect(await shownWith({ REDACT_IDS: "0" })).toMatchObject([
        say(sentence),
        { type: "file", mediaType: "application/pdf", data },
      ]);
    });

    it("is rendered to a page image with redaction off, for a model that cannot", async () => {
      const shown = await shownWith({ REDACT_IDS: "0", ...localModel });
      expect(shown).toMatchObject([
        say(sentence),
        { type: "text", text: expect.stringMatching(/^\[w2\.pdf — rendered as 1 page image/) },
        { type: "file", mediaType: "image/png" },
      ]);
      expect(JSON.stringify(shown)).not.toContain("application/pdf");
    });
  },
);
