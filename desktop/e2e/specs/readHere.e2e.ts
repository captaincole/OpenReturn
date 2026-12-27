/*
 * "Read documents on this computer" in the real window: the reader's Web Worker, its OCR engine
 * and the request to the model. A scripted server stands in for the model and keeps what it gets.
 */
import { PDFDocument } from "@cantoo/pdf-lib";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { $, browser, expect } from "@wdio/globals";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { fileWith, readerLimitCases } from "../../../cade/tests/unit/mastra/documents/pages.ts";
import { invoke, openApp, openNewSampleReturn, reloadApp, screenshot } from "../support/app.ts";
import { desktopDir } from "../support/paths.ts";

/* A made-up W-2, and what of it no model may see. */
const W2 = join(desktopDir, "../cade/tests/fixtures/halvorsen_ng_2024/pdfs/fw2.pdf");
// 2847 is a street number. The tool also reports $22,847 withheld as 22847.
const PRIVATE =
  /3826|2917463|halvorsen|magnus|pinnacle|greenwood|(?<!\d)2847(?!\d)|stuart|denver|80212|148273/i;
/* A file in a request: base64 of a PDF, a PNG or a JPEG, or a part that carries one. */
const FILE = /JVBERi0|iVBORw0|\/9j\/|image_url|"document"/;

interface Asked {
  messages: { role: string; content: unknown }[];
}

/* Records the SSN by the token that stands in the box of the W-2, and then says so. */
const requests: string[] = [];
let turns = 0;
let currentNumber: string | undefined;
function answerTo(body: string): object {
  requests.push(body);
  const { messages } = JSON.parse(body) as Asked;
  const latest = JSON.stringify(messages.at(-1));
  if (latest.includes("Page 2: not read") && latest.includes("--- Page 3 ---"))
    return { content: "Read the surrounding pages." };
  const token = /\[SSN-\d+\]/.exec(latest)?.[0];
  if (messages.at(-1)!.role === "tool") {
    const recorded = currentNumber;
    currentNumber = undefined;
    return { content: `Recorded ${recorded}, turn ${(turns += 1)}.` };
  }
  /*
   * Read only the newest message. An earlier W-2 in the history must
   * not stand in for a picture that failed to read this turn.
   */
  const wage = /148,500\./.exec(latest)?.[0];
  const withheld = /22,847\./.exec(latest)?.[0];
  if (!token || !wage || !withheld) return { content: "Missing W-2 fields." };
  currentNumber = token;
  const input = {
    year: 2025,
    facts: [
      { category: "identity", key: "identity.ssn", value: token, sourceNote: "W-2 box a" },
      {
        category: "wages",
        key: "employer.sample",
        value: {
          owner: "taxpayer",
          employerName: "Sample",
          employerEin: "00-0000666",
          box1: Number(wage.replace(",", "")),
          box2: Number(withheld.replace(",", "")),
        },
        sourceNote: "W-2 boxes 1 and 2",
      },
    ],
  };
  const call = { name: "record-tax-facts", arguments: JSON.stringify(input) };
  return { tool_calls: [{ index: 0, id: `call-${requests.length}`, function: call }] };
}
const server = createServer((request, response) => {
  const chunks: Buffer[] = [];
  request.on("data", (chunk: Buffer) => chunks.push(chunk));
  request.on("end", () => {
    const delta = answerTo(Buffer.concat(chunks).toString());
    response.setHeader("content-type", "text/event-stream");
    response.end(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`);
  });
});

const setting = (key: string, value: string) =>
  invoke("db_execute", {
    sql: `INSERT INTO desktop_settings (key, value) VALUES (?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    params: [key, value],
  });

/* A picture of the W-2 as it was taken. One drawn here from the PDF needs the computer's fonts. */
const picture = (name: string) =>
  readFileSync(join(desktopDir, "../cade/tests/fixtures/halvorsen_ng_2024/pictures", name));
type Kind = "pdf" | "png" | "photo" | "packet" | "unreadable";
async function sample(kind: Kind) {
  if (kind === "unreadable")
    return { name: "unreadable.png", type: "image/png", bytes: Buffer.from("No image here") };
  if (kind === "photo")
    return { name: "phone.jpg", type: "image/jpeg", bytes: picture("photo.jpg") };
  if (kind === "png") {
    const scan = await loadImage(picture("sideways-scan.jpg"));
    const canvas = createCanvas(scan.width, scan.height);
    const page = canvas.getContext("2d");
    /* Less noise makes the PNG small enough for the driver. */
    page.filter = "grayscale(1) contrast(3)";
    page.drawImage(scan, 0, 0);
    return { name: "w2-halvorsen.png", type: "image/png", bytes: canvas.toBuffer("image/png") };
  }
  const source = readFileSync(W2);
  if (kind === "pdf") return { name: "w2-halvorsen.pdf", type: "application/pdf", bytes: source };
  const doc = await PDFDocument.create();
  const one = await PDFDocument.load(source);
  const pages = await doc.copyPages(one, Array<number>(40).fill(0));
  for (const page of pages) doc.addPage(page);
  return { name: "packet.pdf", type: "application/pdf", bytes: Buffer.from(await doc.save()) };
}

async function attach({ name, type, bytes }: Awaited<ReturnType<typeof sample>>) {
  await browser.execute(
    (base64: string, filename: string, mime: string) => {
      const data = new DataTransfer();
      const bytes = Uint8Array.from(atob(base64), (byte) => byte.charCodeAt(0));
      data.items.add(new File([bytes], filename, { type: mime }));
      const input = document.querySelector<HTMLInputElement>('form input[type="file"]')!;
      input.files = data.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    },
    bytes.toString("base64"),
    name,
    type,
  );
  return bytes.toString("base64");
}

/* Time on the page, independent of the driver or the model server. */
const startClock = () =>
  browser.execute(() => {
    let last = performance.now(),
      longest = 0;
    const tick = () => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
    };
    const timer = window.setInterval(tick, 20);
    Object.assign(window, {
      endReadClock: () => {
        window.clearInterval(timer);
        tick();
        return Math.round(longest);
      },
    });
  });
const stopClock = () =>
  browser.execute(() => (window as Window & { endReadClock?: () => number }).endReadClock!());

describe("Read documents on this computer", () => {
  let filingId = "";
  const previous = new Map<string, string | undefined>();

  before(async () => {
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    await openApp();
    if (process.env.OPENRETURN_E2E_PACKAGED === "1") {
      const page = await browser.execute(() => window.location.href);
      expect(page).toMatch(/^(?:tauri:\/\/localhost|https?:\/\/tauri\.localhost)(?:\/|$)/);
    }
    const { port } = server.address() as AddressInfo;
    // The next evaluation may use this same sandbox.
    for (const key of ["readHere", "provider", "model", "customUrl"]) {
      const [saved] = await invoke<{ value: string }[]>("db_query", {
        sql: "SELECT value FROM desktop_settings WHERE key = ?",
        params: [key],
      });
      previous.set(key, saved?.value);
    }
    await setting("readHere", "false");
    await setting("provider", "custom");
    await setting("model", "scripted");
    await setting("customUrl", `http://127.0.0.1:${port}/v1`);
    filingId = await openNewSampleReturn();
  });
  after(async () => {
    server.close();
    for (const [key, value] of previous) {
      if (value === undefined)
        await invoke("db_execute", {
          sql: "DELETE FROM desktop_settings WHERE key = ?",
          params: [key],
        });
      else await setting(key, value);
    }
    if (previous.size) await reloadApp();
  });

  /* How often the number on the W-2 was stored: as it is printed there, and no token. */
  const timesStored = async () => {
    const facts = await invoke<{ fact_value: string }[]>("db_query", {
      sql: "SELECT fact_value FROM tax_facts WHERE filing_id = ? AND fact_key = 'identity.ssn'",
      params: [filingId],
    });
    return facts.filter(({ fact_value }) => fact_value === '"666 47 3826"').length;
  };

  it("is off until the person turns it on, and says what it does not cover", async () => {
    await $('button[title^="Settings"]').click();
    const box = $('#settings-documents input[type="checkbox"]');
    expect(await box.isSelected()).toBe(false);
    await box.click();
    await browser.waitUntil(async () => (await box.isSelected()) === true);
    await box.scrollIntoView();
    await screenshot("read-here-setting");
  });

  const savedSwitch = async () => {
    const [saved] = await invoke<{ value: string }[]>("db_query", {
      sql: "SELECT value FROM desktop_settings WHERE key = 'readHere'",
      params: [],
    });
    return saved?.value === "true";
  };

  for (const kind of ["pdf", "png", "photo", "packet"] as const) {
    it(`gives the model the text of a ${kind}, and a tool the real number`, async () => {
      requests.length = 0;
      currentNumber = undefined;
      const answer = `Recorded …3826, turn ${turns + 1}.`;
      await $("nav").$("button*=Talk to Cade").click();
      await browser.waitUntil(savedSwitch, { timeoutMsg: "Local reading was not saved." });
      const original = await attach(await sample(kind));
      if (kind === "packet") await startClock();
      await $("button=Send").click();
      await browser.waitUntil(async () => (await $("main").getText()).includes(answer), {
        timeout: 90_000,
        timeoutMsg: "Cade did not answer.",
      });
      if (kind === "packet") {
        const ms = await stopClock();
        console.info(`Longest UI pause for 40 pages: ${ms} ms`);
        expect(ms).toBeLessThanOrEqual(500);
        expect(requests[0]).toContain("--- Page 40 ---");
      }
      await screenshot(`read-here-${kind}`);
      expect(requests).toHaveLength(2);
      for (const request of requests) {
        expect(request).toContain("148,500.");
        expect(request).toContain("22,847.");
        expect(request).toMatch(/\[SSN-\d+\]/);
        expect(request.includes(original)).toBe(false);
        expect(request).not.toMatch(FILE);
        expect(request).not.toMatch(PRIVATE);
      }
      const identified = await invoke<{ value: string }[]>("db_query", {
        sql: "SELECT value FROM id_vault WHERE filing_id = ?",
        params: [filingId],
      });
      expect(identified.length).toBeGreaterThan(0);
      // Only report a count, even on failure. A value can be escaped in the JSON body.
      const exposed = identified.filter(({ value }) =>
        requests.some(
          (body) => body.includes(value) || body.includes(JSON.stringify(value).slice(1, -1)),
        ),
      );
      expect(exposed.length).toBe(0);
      expect(await timesStored()).toBe(turns);
      const wages = await invoke<{ fact_value: string }[]>("db_query", {
        sql: "SELECT fact_value FROM tax_facts WHERE filing_id = ? AND fact_key = 'employer.sample'",
        params: [filingId],
      });
      expect(wages).toHaveLength(turns);
      for (const row of wages)
        expect(JSON.parse(row.fact_value)).toMatchObject({ box1: 148500, box2: 22847 });
    });
  }
  for (const [description, makePage] of readerLimitCases) {
    it(`keeps the other pages when the second page ${description}`, async () => {
      requests.length = 0;
      const bytes = Buffer.from(await fileWith(makePage));
      const original = await attach({ name: "statement.pdf", type: "application/pdf", bytes });
      await startClock();
      await $("button=Send").click();
      await browser.waitUntil(
        async () =>
          requests.length > 0 &&
          (await $("main").getText()).includes("Read the surrounding pages."),
        { timeout: 90_000 },
      );
      expect(await stopClock()).toBeLessThan(1000);
      expect(requests).toHaveLength(1);
      const asked = JSON.parse(requests[0]) as Asked;
      const latest = JSON.stringify(asked.messages.at(-1));
      expect(latest).toContain("--- Page 1 ---");
      expect(latest).toContain("Page 2: not read");
      expect(latest).toContain("--- Page 3 ---");
      expect(requests[0].includes(original)).toBe(false);
      expect(requests[0]).not.toMatch(FILE);
      expect(requests[0]).not.toMatch(PRIVATE);
    });
  }

  it("lets the person enter the figures by hand without sending an unreadable file", async () => {
    requests.length = 0;
    await attach(await sample("unreadable"));
    await $("button=Send").click();
    await browser.waitUntil(async () => (await $("main").getText()).includes("Nothing was sent."), {
      timeout: 20_000,
    });
    expect(requests).toHaveLength(0);
    await screenshot("read-here-refusal");
  });
});
