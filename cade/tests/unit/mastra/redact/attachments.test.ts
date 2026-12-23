import { describe, expect, it } from "vitest";
import {
  ATTACHMENT_WITHHELD,
  withholdDataUrls,
  withholdFiles,
} from "../../../../src/mastra/redact/attachments";

/* File bytes that arrive as plain strings: found by their form, so ordinary text is never hit. */

const BYTES = "JVBERi0xLjQgU1NOIDY2Ni0xMi0zNDU2";

describe("withholdDataUrls", () => {
  it.each([
    [`data:application/pdf;base64,${BYTES}`, ATTACHMENT_WITHHELD],
    [`see data:image/png;base64,${BYTES}, ok?`, `see ${ATTACHMENT_WITHHELD}, ok?`],
    [`DATA:IMAGE/JPEG;BASE64,${BYTES}`, ATTACHMENT_WITHHELD],
    [`data:text/plain;charset=utf-8;base64,${BYTES}`, ATTACHMENT_WITHHELD],
    [`data:;base64,${BYTES}`, ATTACHMENT_WITHHELD],
    /* Twelve characters hold nine digits: the shortest run that can carry an ID. */
    ["data:text/plain;base64,NjY2MTIzNDU2", ATTACHMENT_WITHHELD],
    [
      `<img src="data:image/png;base64,${BYTES}"> and data:image/png;base64,${BYTES}`,
      `<img src="${ATTACHMENT_WITHHELD}"> and ${ATTACHMENT_WITHHELD}`,
    ],
  ])("withholds %s", (text, expected) => {
    expect(withholdDataUrls(text)).toBe(expected);
  });

  it.each([
    "The data: 85000 in box 1, base64 is not involved.",
    "An inline image starts with data:image/png;base64, and then the bytes.",
    "data:image/png;base64,short",
    "data:text/plain,666-12-3456",
    "My wages were 85000 and my employer is Acme Robotics.",
    "https://files.example.com/w2.pdf",
    "account.bank-1.interest",
    "",
  ])("leaves %j as it is", (text) => {
    expect(withholdDataUrls(text)).toBe(text);
  });

  it("stays quick on a long paste that only looks like the start of one", () => {
    const paste = "data:".repeat(200_000) + "a/".repeat(200_000);
    const started = performance.now();
    expect(withholdDataUrls(paste)).toBe(paste);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});

describe("withholdFiles", () => {
  const withheld = { type: "text", text: ATTACHMENT_WITHHELD };

  it.each([
    { type: "image", data: BYTES, mimeType: "image/png" },
    { type: "audio", data: BYTES, mimeType: "audio/wav" },
    { type: "file", data: BYTES, mediaType: "application/pdf" },
    { type: "media", data: BYTES, mediaType: "image/png" },
    { type: "image", image: `data:image/png;base64,${BYTES}` },
    { type: "image-url", url: "https://files.example.com/w2.png" },
    { type: "file-data", data: BYTES, mediaType: "application/pdf" },
  ])("withholds a $type part in a tool's data, wherever it sits", (part) => {
    expect(withholdFiles(part)).toEqual(withheld);
    expect(withholdFiles([{ type: "text", text: "see" }, part])).toEqual([
      { type: "text", text: "see" },
      withheld,
    ]);
    expect(withholdFiles({ content: [part], isError: false })).toEqual({
      content: [withheld],
      isError: false,
    });
  });

  it("withholds a data URL inside any string of the data", () => {
    const url = `data:image/png;base64,${BYTES}`;
    expect(withholdFiles({ note: `scan: ${url}`, pages: [url] })).toEqual({
      note: `scan: ${ATTACHMENT_WITHHELD}`,
      pages: [ATTACHMENT_WITHHELD],
    });
  });

  /* Ordinary tool results: a `type` field alone, or a word that is also a part type, is not a file. */
  it.each([
    { facts: [{ key: "wages.acme", value: 85000, type: "file" }] },
    { documents: [{ type: "image", filename: "w2.png", id: "doc-1" }] },
    { type: "file", data: { pages: 2 } },
    { forms: [{ type: "w2", data: "box 1: 85000" }], next: { step: "close" } },
    [1, "two", null, true, { nested: ["plain"] }],
    "plain text",
    85000,
    null,
    undefined,
  ])("returns %j itself, unchanged", (value) => {
    expect(withholdFiles(value)).toBe(value);
  });

  it("copies only what it changes and never edits its input", () => {
    const kept = { key: "wages.acme", value: 85000 };
    const input = { facts: [kept], scan: { type: "image", data: BYTES } };
    const before = structuredClone(input);
    const out = withholdFiles(input) as typeof input;
    expect(input).toEqual(before);
    expect(out.facts).toBe(input.facts);
    expect(out.scan).toEqual(withheld);
  });
});
