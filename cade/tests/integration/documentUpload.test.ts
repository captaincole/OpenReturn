import { ENGINE_ROOT } from "@openreturn/engine/paths";
import { readFileSync } from "node:fs";
import net from "node:net";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  conversationOf,
  reply,
  scope,
  seed,
  send,
  setScript,
  storedMessages,
} from "./attachmentHarness";

/*
 * REDACT_IDS on, and the user uploads a W-2 that can be read: the whole way, with
 * Cade's real agent, processors, tools and databases and a scripted model. The
 * PDF is a synthetic taxpayer's (engine/tests/scenarios/alex).
 */

const { allValues } = await import("../../src/mastra/db/idVault");
const { listFacts } = await import("../../src/mastra/db/taxFacts");

const data = readFileSync(
  resolve(ENGINE_ROOT, "tests/scenarios/alex/docs/01-alex-w2.pdf"),
).toString("base64");
const [SSN, EIN] = ["123-45-6789", "36-1234567"];
const upload = [
  {
    role: "user",
    content: [
      { type: "text", text: "Uploaded W-2" },
      { type: "file", mediaType: "application/pdf", filename: `w2 ${SSN}.pdf`, data },
    ],
  },
];

/* What Cade makes of the text: the values as he was shown them, tokens included. */
const w2 = {
  year: 2025,
  employer: { name: "Brightside Logistics, Inc.", ein: "[EIN-1]" },
  employee: { firstName: "Alex", lastName: "Morales", ssn: "[SSN-1]" },
  box1: 79000,
  box2: 9420,
  box3: 85000,
  box4: 5270,
  box5: 85000,
  box6: 1232.5,
  box15: "CA",
  box16: 79000,
  box17: 3100,
};

/* The turn Cade takes on a W-2: load its tool, call it, answer. */
const ingest: Parameters<typeof setScript>[0] = ({ prompt }) => {
  const lastUser = prompt.map((message) => message.role).lastIndexOf("user");
  const step = prompt.slice(lastUser).filter((message) => message.role === "tool").length;
  const call = (toolName: string, input: unknown) => ({
    type: "tool-call" as const,
    toolCallId: crypto.randomUUID(),
    toolName,
    input: JSON.stringify(input),
  });
  if (step === 0) return call("load_tool", { toolNames: ["ingest-w2-structured"] });
  return step === 1 ? call("ingest-w2-structured", w2) : reply("Your W-2 is in.");
};

/* Any connection while a document is read would be the document, or a model for reading it, on the move. */
const connect = vi.spyOn(net.Socket.prototype, "connect");
const fetched = vi.spyOn(globalThis, "fetch");
beforeEach(() => {
  connect.mockClear();
  fetched.mockClear();
});
afterEach(() => setScript(() => reply("Understood.")));

describe("an uploaded W-2, REDACT_IDS on", () => {
  it("reaches the model as text with tokens, and the tool as the numbers they stand for", async () => {
    setScript(ingest);
    const turn = await send("return", upload);
    expect(turn.sent).toHaveLength(3);
    const shown = JSON.stringify(conversationOf(turn.sent[0]).at(-1));
    expect(shown).toContain(`[Document \\"w2 [SSN-1].pdf\\", 1 page, read on the user's computer]`);
    expect(shown).toMatch(/b Employer identification number \(EIN\).*\[EIN-1\]/s);
    expect(shown).toContain("79,000.00");
    for (const prompt of turn.sent) {
      for (const value of [SSN, EIN, data.slice(0, 60)]) expect(prompt).not.toContain(value);
    }
    /* Both addresses too, by the document's text: Cade's instructions have one of them as an example. */
    expect(shown).not.toMatch(/Embarcadero|Lakeshore|Apt 3|Oakland|94606/i);
    expect(shown).toContain("[CITY-1], CA [ZIP-1]");
    const held = (await allValues(scope)).map(({ token, value }) => `${token} ${value}`);
    expect(held).toEqual(
      expect.arrayContaining([
        `[SSN-1] ${SSN}`,
        `[EIN-1] ${EIN}`,
        "[ADDR-1] 1800 Embarcadero",
        "[ADDR-2] 2245 Lakeshore Ave",
        "[ADDR-3] Apt 3",
        "[CITY-1] Oakland",
        "[ZIP-1] 94606",
      ]),
    );
    const facts = await listFacts(scope, { filingId: scope.filingId });
    expect(facts.find((fact) => fact.key === "identity.ssn")?.value).toBe(SSN);
    expect(JSON.stringify(facts)).toContain(EIN);
    expect(JSON.stringify(facts)).not.toMatch(/\[(?:SSN|EIN)-/);
    expect(connect).not.toHaveBeenCalled();
    expect(fetched).not.toHaveBeenCalled();
  });

  it("is read here as well when it is a picture, and is named as not read when it is too blurred", async () => {
    const pictures = resolve(__dirname, "../fixtures/halvorsen_ng_2024/pictures");
    const [fax, blurred] = ["fax.png", "blurry-photo.jpg"].map((name) =>
      readFileSync(resolve(pictures, name)).toString("base64"),
    );
    const file = (filename: string, bytes: string) => ({
      type: "file",
      mediaType: filename.endsWith("png") ? "image/png" : "image/jpeg",
      filename,
      data: bytes,
    });
    const content = [
      { type: "text", text: "Uploaded" },
      file("ssa.png", fax),
      file("w2.jpg", blurred),
    ];
    const turn = await send("return", [{ role: "user", content }]);
    const shown = JSON.stringify(conversationOf(turn.sent[0]).at(-1));
    expect(shown).toContain(`[Document \\"ssa.png\\", 1 page, read on the user's computer]`);
    expect(shown).toMatch(/SSN \(Claim Number\).*\[SSN-\d\]-A.*9,840\./s);
    expect(shown).toContain(`[Document \\"w2.jpg\\" was not read. It is a picture`);
    for (const value of ["666-47-3826", fax.slice(0, 60), blurred.slice(0, 60)]) {
      expect(turn.sent[0]).not.toContain(value);
    }
    expect(connect).not.toHaveBeenCalled();
    expect(fetched).not.toHaveBeenCalled();
  }, 60_000);

  it("is saved as that text, and a later turn replays it", async () => {
    const stored = (await storedMessages()).join("\n");
    expect(stored).toContain("79,000.00");
    for (const value of [SSN, EIN, data.slice(0, 60)]) expect(stored).not.toContain(value);
    const turn = await send("return", "What was box 1?");
    expect(turn.sent[0]).toContain("79,000.00");
    expect(turn.sent[0]).not.toContain(SSN);
  });

  it("is read again when a thread from before the setting was on replays the file", async () => {
    await seed("deductions", [
      {
        role: "user",
        content: {
          parts: [
            { type: "text", text: "old upload" },
            { type: "file", mimeType: "application/pdf", filename: "w2.pdf", data },
          ],
        },
      },
      { role: "assistant", content: { parts: [{ type: "text", text: "Read." }] } },
    ]);
    const turn = await send("deductions", "What was box 1?");
    expect(turn.sent[0]).toContain("79,000.00");
    for (const value of [SSN, data.slice(0, 60)]) expect(turn.sent[0]).not.toContain(value);
  });
});
