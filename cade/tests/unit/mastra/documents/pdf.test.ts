import {
  degrees,
  PDFDocument,
  type PDFFont,
  PDFName,
  PDFOperator,
  type PDFPage,
  type PDFRef,
  PDFString,
  type PDFTextField,
  rgb,
  StandardFonts,
} from "@cantoo/pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import { deflateSync } from "node:zlib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { boxesOf } from "../../../../src/mastra/documents/boxes";
import type { Gray } from "../../../../src/mastra/documents/gray";
import { layOut } from "../../../../src/mastra/documents/layout";
import type { Page, Refusal, UnreadPage, Word } from "../../../../src/mastra/documents/page";

/*
 * What a PDF can do that costs a reader a value, joins two, or shows a model what
 * nobody sees. Each page is drawn here, so what it shows is known.
 */

/* Stands in for OCR: it keeps what it is shown, and says what the test wants it to have read. */
type Read = { height: number; words: Word[] } | { refused: Refusal };
const looks: Array<{ image: Gray; width: number; known: Word[] }> = [];
let seen: (width: number) => Read = () => ({ refused: "picture" });
vi.mock("../../../../src/mastra/documents/picture", () => ({
  readingOf: async (image: Gray) => image,
  pageOf: (image: Gray, dots: number, known: Word[]) => {
    const width = (image.width * 72) / dots;
    looks.push({ image, width, known });
    return seen(width);
  },
}));
beforeEach(() => {
  looks.length = 0;
  seen = () => ({ refused: "picture" });
});
const { readPdf } = await import("../../../../src/mastra/documents/pdf");

const LIMITS = { pages: 40, pictures: 15 };
const TITLE = "Form 1099-INT Interest Income, tax year 2025";
type Draw = (page: PDFPage, font: PDFFont, pdf: PDFDocument) => unknown;

async function pdfOf(...draws: Draw[]): Promise<PDFDocument> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const draw of draws) {
    const page = pdf.addPage([612, 792]);
    page.setFont(font);
    page.setFontSize(10);
    await draw(page, font, pdf);
  }
  return pdf;
}

async function pagesOf(pdf: PDFDocument, limits = LIMITS): Promise<Array<Page | UnreadPage>> {
  const read = await readPdf(await pdf.save(), limits);
  if ("refused" in read) throw new Error(read.refused);
  return read.pages;
}

async function pageOf(draw: Draw): Promise<Page> {
  const [page] = await pagesOf(await pdfOf(draw));
  if ("refused" in page) throw new Error(page.refused);
  return page;
}
const textOf = async (draw: Draw) => layOut(await pageOf(draw)).text;
const wordsOf = async (draw: Draw) => (await pageOf(draw)).words.map((word) => word.text);

/* Each letter on its own, in cells of one width. A space is an empty cell. */
function inCells(page: PDFPage, text: string, left: number, up: number, cell: number) {
  [...text].forEach((letter, index) => {
    if (letter !== " ") page.drawText(letter, { x: left + index * cell, y: up });
  });
}

describe("words", () => {
  it("joins the digits a form prints one to a cell", async () => {
    const text = await textOf((page) => {
      page.drawText("Your SSN or ITIN", { x: 40, y: 700 });
      inCells(page, "666473826", 40, 684, 14.4);
      page.drawText("Your last name", { x: 300, y: 700 });
      inCells(page, "WHITFIELD JR", 300, 684, 14.4);
    });
    expect(text).toMatch(/^666473826 +WHITFIELD +JR$/m);
  });

  it("joins them in the groups the form sets apart", async () => {
    const words = await wordsOf((page) => {
      inCells(page, "666", 40, 684, 12);
      inCells(page, "47", 84, 684, 12);
      inCells(page, "3826", 116, 684, 12);
    });
    expect(words).toEqual(["666", "47", "3826"]);
  });

  it("joins small digits in wide cells, and the letters of a heading that is spaced out", async () => {
    const words = await wordsOf((page, font) => {
      page.setFontSize(8);
      inCells(page, "666473826", 40, 684, 18);
      let left = 300;
      for (const letter of "WILLIAM") {
        page.drawText(letter, { x: left, y: 684 });
        left += font.widthOfTextAtSize(letter, 8) + 2;
      }
    });
    expect(words).toEqual(["666473826", "WILLIAM"]);
  });

  it("leaves digits alone that are numbers of their own", async () => {
    const words = await wordsOf((page) => {
      /* The months over a table, a column wide each. */
      inCells(page, "123456789", 40, 700, 40);
      /* A rating with spaces, all in one piece. */
      page.drawText("1 2", { x: 40, y: 660 });
      /* Amounts at the edges of two columns, two points apart. */
      page.drawText("12,345", { x: 40, y: 640 });
      page.drawText("678", { x: 73, y: 640 });
    });
    expect(words).toEqual([..."123456789", "1", "2", "12,345", "678"]);
  });

  it("makes one word of what was painted in pieces, and of what was painted twice", async () => {
    const words = await wordsOf((page, font) => {
      const wide = font.widthOfTextAtSize("148,", 10);
      page.drawText("500.00", { x: 40 + wide, y: 700 });
      page.drawText("Wages", { x: 300, y: 700 });
      page.drawText("148,", { x: 40, y: 700 });
      /* Bold, for a program without a bold font. */
      page.drawText("22,847", { x: 40, y: 680 });
      page.drawText("22,847", { x: 40.3, y: 680 });
    });
    expect(words).toEqual(["148,500.00", "Wages", "22,847"]);
  });

  it("leaves out the dots between a label and its number", async () => {
    const words = await wordsOf((page) => {
      page.drawText("Total income.......................9", { x: 40, y: 700 });
      page.drawText("Add line 8 . . . . . . 22,847.00", { x: 40, y: 680 });
    });
    expect(words.join(" ")).toBe("Total income 9 Add line 8 22,847.00");
  });

  it("gives each word its own place, whatever its letters are", async () => {
    const page = await pageOf((own) => own.drawText("iiiiiiiiii WWWWWWWWWW 1", { x: 40, y: 700 }));
    const [thin, wide, one] = page.words;
    expect(thin.x1 - thin.x0).toBeCloseTo(22.2, 0);
    expect(wide.x0).toBeCloseTo(65, 0);
    expect(one.x0).toBeCloseTo(162.2, 0);
  });
});

describe("turned text", () => {
  it.each([90, 180, 270])("reads a page shown turned by %i degrees as it is seen", async (turn) => {
    /* The page is stored sideways and shown upright. */
    const page = await pageOf((own) => {
      own.setSize(turn === 180 ? 612 : 792, turn === 180 ? 792 : 612);
      own.setRotation(degrees(turn));
      const at = (left: number, up: number) =>
        ({
          90: { x: 792 - up, y: left },
          180: { x: 612 - left, y: 792 - up },
          270: { x: up, y: 612 - left },
        })[turn as 90];
      own.drawText("Wages", { ...at(40, 700), rotate: degrees(turn) });
      own.drawText("148,500", { ...at(300, 700), rotate: degrees(turn) });
      own.drawText("Federal tax", { ...at(40, 680), rotate: degrees(turn) });
      own.drawText("22,847", { ...at(300, 680), rotate: degrees(turn) });
    });
    expect(page).toMatchObject({ width: 612, height: 792 });
    expect(layOut(page).text).toMatch(/^Wages +148,500\nFederal tax +22,847$/);
    expect(page.words[0].x0).toBeCloseTo(40, 0);
    expect(page.words[0].y1).toBeCloseTo(94, 0);
  });

  it("reads a form that was printed sideways", async () => {
    const page = await pageOf((own) => {
      own.drawText("Employee's SSN", { x: 100, y: 40, rotate: degrees(90) });
      own.drawText("666-47-3826", { x: 112, y: 40, rotate: degrees(90) });
      own.drawText("Wages", { x: 100, y: 300, rotate: degrees(90) });
      own.drawText("148,500", { x: 112, y: 300, rotate: degrees(90) });
    });
    expect(page).toMatchObject({ width: 792, height: 612 });
    expect(layOut(page).text).toMatch(/^Employee's SSN +Wages\n666-47-3826 +148,500$/);
  });

  it("sets a label in the margin below the page, where no value takes it for its own", async () => {
    const page = await pageOf((own) => {
      own.drawText("Attach Form W-2 here", { x: 30, y: 400, rotate: degrees(90) });
      for (let line = 0; line < 30; line += 1) {
        own.drawText(`${line + 1} Income`, { x: 40, y: 700 - 20 * line });
        own.drawText(`${1000 + line}`, { x: 300, y: 700 - 20 * line });
      }
    });
    const { text } = layOut(page);
    expect(text.split("\n").at(-1)).toBe("Attach Form W-2 here");
    expect(text).toMatch(/^12 Income +1011$/m);
    const boxes = boxesOf(layOut(page));
    expect(boxes.filter((box) => /Attach/.test(box.label + box.text))).toEqual([]);
  });

  it("keeps a stamp across the page out of its lines", async () => {
    const text = await textOf((page) => {
      page.drawText("Wages 148,500", { x: 200, y: 400 });
      page.drawText("COPY B", { x: 150, y: 300, size: 60, rotate: degrees(45), opacity: 0.4 });
    });
    expect(text.trim().split(/\n+/)).toEqual(["Wages 148,500", "COPY B"]);
  });
});

describe("form fields", () => {
  /* A label over each field, as on an IRS form. */
  const label = (page: PDFPage, text: string, left: number, up: number) =>
    page.drawText(text, { x: left, y: up + 16, size: 7 });

  it("reads text, a choice and a comb where the page shows them", async () => {
    const page = await pageOf((own, font, pdf) => {
      const form = pdf.getForm();
      label(own, "a Employee's social security number", 40, 700);
      const ssn = form.createTextField("ssn");
      ssn.setMaxLength(9);
      ssn.enableCombing();
      ssn.setText("666473826");
      ssn.addToPage(own, { x: 40, y: 700, width: 150, height: 14 });
      label(own, "1 Wages, tips, other compensation", 300, 700);
      const wages = form.createTextField("wages");
      wages.setText("148,500.00");
      wages.addToPage(own, { x: 300, y: 700, width: 120, height: 14 });
      label(own, "15 State", 40, 660);
      const state = form.createDropdown("state");
      state.setOptions(["CA", "NV"]);
      state.select("CA");
      state.addToPage(own, { x: 40, y: 660, width: 60, height: 14 });
      form.updateFieldAppearances(font);
    });
    expect(page.notes).toBeUndefined();
    const boxes = boxesOf(layOut(page)).map(({ label: over, text }) => `${over}: ${text}`);
    expect(boxes).toContain("a Employee's social security number: 666473826");
    expect(boxes).toContain("1 Wages, tips, other compensation: 148,500.00");
    expect(boxes).toContain("15 State: CA");
  });

  it("shows each box to check as checked or not, on the line of its label", async () => {
    const text = await textOf((page, _, pdf) => {
      const form = pdf.getForm();
      ["Single", "Married filing jointly", "Head of household"].forEach((status, index) => {
        page.drawText(status, { x: 60, y: 700 - 20 * index });
        const box = form.createCheckBox(status);
        box.addToPage(page, { x: 44, y: 699 - 20 * index, width: 9, height: 9 });
        if (index === 1) box.check();
      });
      const group = form.createRadioGroup("digital assets");
      page.drawText("Yes", { x: 60, y: 600 });
      group.addOptionToPage("yes", page, { x: 44, y: 599, width: 9, height: 9 });
      page.drawText("No", { x: 160, y: 600 });
      group.addOptionToPage("no", page, { x: 144, y: 599, width: 9, height: 9 });
      group.select("no");
    });
    expect(text.split(/\n+/).map((line) => line.replace(/ {2,}/g, " "))).toEqual([
      "[ ] Single",
      "[x] Married filing jointly",
      "[ ] Head of household",
      expect.stringMatching(/^\[ \] Yes +\[x\] No$/),
    ]);
  });

  it("keeps the lines of a long field apart, and all of what does not fit", async () => {
    const text = await textOf((page, _, pdf) => {
      const field = pdf.getForm().createTextField("address");
      field.enableMultiline();
      field.setText(
        "Dana Whitfield\n1500 Example Street, Apartment 1204, Building C\nOakland, CA 94612",
      );
      field.addToPage(page, { x: 40, y: 600, width: 120, height: 40 });
      page.drawText("148,500", { x: 300, y: 610 });
    });
    expect(text).toContain("Dana Whitfield");
    expect(text).toContain("1500 Example Street, Apartment 1204, Building C");
    expect(text).toContain("Oakland, CA 94612");
    expect(text.split("\n").length).toBeGreaterThanOrEqual(3);
  });

  it("says a value once that the page prints as well", async () => {
    const words = await wordsOf((page, _, pdf) => {
      const field = pdf.getForm().createTextField("wages");
      field.setText("148500");
      field.addToPage(page, { x: 300, y: 700, width: 120, height: 14 });
      page.drawText("148,500", { x: 302, y: 703 });
    });
    expect(words).toEqual(["148,500"]);
  });

  it("leaves out a field that is hidden and says nothing for an empty one", async () => {
    const words = await wordsOf((page, _, pdf) => {
      page.drawText(TITLE, { x: 40, y: 740 });
      const form = pdf.getForm();
      const hidden = form.createTextField("old");
      hidden.setText("99,999");
      hidden.addToPage(page, { x: 300, y: 700, width: 120, height: 14, hidden: true });
      form.createTextField("empty").addToPage(page, { x: 300, y: 660, width: 120, height: 14 });
    });
    expect(words.join(" ")).toBe(TITLE);
  });

  /* A field on the paper, and a dark bar further down. */
  const field = (options: Parameters<PDFTextField["addToPage"]>[1], size = 10) =>
    ((page, _, pdf) => {
      page.drawText(TITLE, { x: 40, y: 740 });
      page.drawRectangle({ x: 30, y: 290, width: 300, height: 30, color: rgb(0.1, 0.1, 0.1) });
      const text = pdf.getForm().createTextField("helper");
      text.setText("Okonedo 99,999");
      text.addToPage(page, { x: 300, y: 700, width: 120, height: 14, borderWidth: 0, ...options });
      text.setFontSize(size);
    }) satisfies Draw;
  const white = rgb(1, 1, 1);

  it.each([
    ["far to the right of the page", field({ x: 1_000_000 })],
    ["to the left of it", field({ x: -2000 })],
    ["with no height", field({ height: 0.4 })],
    ["in letters of one point", field({}, 1)],
    ["in white on the paper", field({ textColor: white, backgroundColor: undefined })],
    ["in the color of its own ground", field({ textColor: white, backgroundColor: white })],
  ])("leaves out a field %s", async (_, draw) => {
    expect((await wordsOf(draw)).join(" ")).toBe(TITLE);
  });

  it.each([
    ["white on its own dark ground", field({ textColor: white, backgroundColor: rgb(0, 0, 0.4) })],
    ["white on a dark bar", field({ textColor: white, backgroundColor: undefined, x: 40, y: 298 })],
    ["that ends past the edge", field({ x: 540, width: 300 })],
  ])("keeps a field %s", async (_, draw) => {
    expect((await wordsOf(draw)).join(" ")).toContain("Okonedo 99,999");
  });

  it("reads a value that has no looks of its own", async () => {
    const words = await wordsOf((page, _, pdf) => {
      const field = pdf.getForm().createTextField("wages");
      field.setText("148,500");
      field.addToPage(page, { x: 300, y: 700, width: 120, height: 14 });
      field.acroField.getWidgets().forEach((widget) => widget.dict.delete(PDFName.of("AP")));
    });
    expect(words).toEqual(["148,500"]);
  });

  it("reads text that was typed on the page in a viewer", async () => {
    const words = await wordsOf((page, font, pdf) => {
      const looks = pdf.context.register(
        pdf.context.flateStream("BT /F1 10 Tf 2 4 Td (22,847) Tj ET", {
          Type: "XObject",
          Subtype: "Form",
          BBox: [0, 0, 80, 14],
          Resources: { Font: { F1: font.ref } },
        }),
      );
      page.node.addAnnot(
        pdf.context.register(
          pdf.context.obj({
            Type: "Annot",
            Subtype: "FreeText",
            Rect: [300, 700, 380, 714],
            Contents: "22,847",
            F: 4,
            AP: { N: looks },
          }),
        ),
      );
    });
    expect(words).toEqual(["22,847"]);
  });
});

describe("print that is no text", () => {
  /* Words in the picture, at points of the picture. */
  const word = (text: string, x0: number, y0: number, wide = 40): Word => ({
    ...{ text, x0, y0, x1: x0 + wide, y1: y0 + 10 },
    ocr: true,
  });

  /* A gray picture with a black bar, as a scan is to a reader that knows no letters. */
  async function scanOf(pdf: PDFDocument) {
    const canvas = createCanvas(200, 260);
    const context = canvas.getContext("2d");
    context.fillStyle = "#eeeeee";
    context.fillRect(0, 0, 200, 260);
    context.fillStyle = "#000000";
    context.fillRect(20, 20, 100, 10);
    return pdf.embedPng(canvas.toBuffer("image/png"));
  }

  it("draws a scan at 300 dots an inch and reads it, not the text a scanner hid under it", async () => {
    seen = () => ({ height: 792, words: [word("148,500", 300, 90)] });
    const page = await pageOf(async (own, _, pdf) => {
      own.drawText("Wages 143,500 and other words a scanner made out", { x: 40, y: 700 });
      own.drawImage(await scanOf(pdf), { x: 0, y: 0, width: 612, height: 792 });
    });
    expect(page.words).toEqual([word("148,500", 300, 90)]);
    expect(page.notes).toBeUndefined();
    expect(looks).toHaveLength(1);
    const { width, height } = looks[0].image;
    expect({ width, height, points: looks[0].width }).toEqual({
      ...{ width: 2550, height: 3300, points: 612 },
    });
  });

  it("refuses a scan it can't read, and one past the limit", async () => {
    const scan: Draw = async (page, _, pdf) =>
      page.drawImage(await scanOf(pdf), { x: 0, y: 0, width: 612, height: 792 });
    const pdf = await pdfOf(scan, (page) => page.drawText(TITLE, { x: 40, y: 700 }), scan);
    expect(await pagesOf(pdf, { pages: 40, pictures: 1 })).toMatchObject([
      { number: 1, refused: "picture" },
      { number: 2, words: expect.arrayContaining([expect.objectContaining({ text: "Form" })]) },
      { number: 3, refused: "limit" },
    ]);
  });

  it("reads a picture among the text at its own place, once", async () => {
    /* The picture starts 100 points from the left and 292 from the top, and is a little larger. */
    seen = () => ({ height: 208, words: [word("22,847", 54, 54)] });
    const draw: Draw = async (page, _, pdf) => {
      page.drawText(TITLE, { x: 40, y: 700 });
      page.drawImage(await scanOf(pdf), { x: 100, y: 300, width: 200, height: 200 });
    };
    const page = await pageOf(draw);
    const found = page.words.find(({ text }) => text === "22,847")!;
    expect(looks[0].width).toBeCloseTo(208, 0);
    expect(found).toMatchObject({ ocr: true });
    expect(found.x0).toBeCloseTo(150, 0);
    expect(found.y0).toBeCloseTo(342, 0);
    expect(page.notes).toBeUndefined();
    /* The page's own words are named, at their places in the picture: they say nothing of it. */
    const title = page.words[0];
    expect(looks[0].known).toHaveLength(TITLE.split(" ").length);
    expect(looks[0].known[0].x0).toBeCloseTo(title.x0 - 96 - 1, 0);
    expect(looks[0].known[0].y1).toBeCloseTo(title.y1 - 288 + 1, 0);
    seen = () => ({ refused: "picture" });
    const unread = await pageOf(draw);
    expect(unread.notes).toEqual(["picture"]);
    expect(unread.words.map(({ text }) => text).join(" ")).toBe(TITLE);
  });

  const text = (letters: number) => "A mail about it. ".repeat(letters / 13).trim();
  const PHOTO = { x: 0, y: 0, width: 612, height: 400 };
  const SCAN = { x: 0, y: 0, width: 612, height: 792 };
  it.each<[string, string, typeof SCAN, Refusal, object]>([
    ["a stamp on a scan", text(100), SCAN, "picture", { refused: "picture" }],
    ["a stamp on a faint scan", text(100), SCAN, "empty", { refused: "empty" }],
    ["a stamp on a scan past the limit", text(100), SCAN, "limit", { refused: "limit" }],
    ["a mail with a photo", text(150), PHOTO, "picture", { notes: ["picture"] }],
    ["a page of text on a picture", text(600), SCAN, "picture", { notes: ["picture"] }],
    ["a page of text on a tinted ground", text(600), SCAN, "empty", {}],
  ])("tells of a picture that gives nothing: %s", async (_, own, place, reason, told) => {
    seen = () => ({ refused: reason });
    const [page] = await pagesOf(
      await pdfOf(async (drawn, __, pdf) => {
        drawn.drawImage(await scanOf(pdf), place);
        drawn.drawText(own, { x: 40, y: 700, maxWidth: 500, lineHeight: 12 });
      }),
    );
    expect(page).toMatchObject({ number: 1, ...told });
    if (!("notes" in told)) expect(page).not.toHaveProperty("notes");
    expect("refused" in page).toBe("refused" in told);
  });

  it("leaves a logo alone", async () => {
    const page = await pageOf(async (own, _, pdf) => {
      own.drawText(TITLE, { x: 40, y: 700 });
      own.drawImage(await scanOf(pdf), { x: 418, y: 734, width: 79, height: 20 });
    });
    expect(looks).toHaveLength(0);
    expect(page.notes).toBeUndefined();
  });

  it("sees words that are each a picture of their own", async () => {
    /* Drawing a page, pdf.js puts ten of these or more into one instruction. Reading it, it must not. */
    const page = await pageOf((own, _, pdf) => {
      own.drawText(TITLE, { x: 40, y: 740 });
      const bits = pdf.context.stream(new Uint8Array(128).fill(0x5a), {
        ...{ Type: "XObject", Subtype: "Image", Width: 32, Height: 32 },
        ...{ BitsPerComponent: 1, ImageMask: true },
      });
      own.node.setXObject(PDFName.of("X"), pdf.context.register(bits));
      const words = Array.from(
        { length: 24 },
        (__, index) => `q 40 0 0 12 40 ${700 - 24 * index} cm /X Do Q`,
      );
      own.node.addContentStream(pdf.context.register(pdf.context.flateStream(words.join(" "))));
    });
    expect(page.notes).toEqual(["picture"]);
    expect(looks).toHaveLength(1);
  });

  it("looks at letters that are drawn as shapes", async () => {
    const draw =
      (letters: number): Draw =>
      (page) => {
        page.drawText(`${TITLE}. ${TITLE}. ${TITLE}`, { x: 40, y: 700, size: 7 });
        for (let letter = 0; letter < letters; letter += 1)
          page.drawSvgPath("M0 0 C 2 0 5 2 5 5 C 5 8 2 9 0 9 L 0 6 L 2 5 L 0 3 Z", {
            ...{ x: 100 + 7 * letter, y: 500, scale: 0.8 + (letter % 5) / 10, color: rgb(0, 0, 0) },
          });
      };
    expect((await pageOf(draw(3))).notes).toBeUndefined();
    expect((await pageOf(draw(12))).notes).toEqual(["picture"]);
    /* The bullets of a list are many, and all alike. */
    const bullets: Draw = (page) => {
      page.drawText(TITLE, { x: 40, y: 700 });
      for (let line = 0; line < 20; line += 1)
        page.drawCircle({ x: 40, y: 600 - 8 * line, size: 3, color: rgb(0, 0, 0) });
    };
    expect((await pageOf(bullets)).notes).toBeUndefined();
    /* Most of the page: what little is text says nothing without the rest. */
    const [page] = await pagesOf(await pdfOf(draw(70)));
    expect(page).toEqual({ number: 1, refused: "picture" });
  });

  /* A font of numbered shapes, with the map from number to letter that the test gives it. */
  function numbered(pdf: PDFDocument, map?: string): PDFRef {
    const own = pdf.context;
    const descriptor = own.register(
      own.obj({
        ...{ Type: "FontDescriptor", FontName: "ABCDEF+Body", Flags: 4, ItalicAngle: 0 },
        ...{
          FontBBox: [0, -200, 1000, 800],
          Ascent: 800,
          Descent: -200,
          CapHeight: 700,
          StemV: 80,
        },
      }),
    );
    const letters = own.register(
      own.obj({
        ...{ Type: "Font", Subtype: "CIDFontType2", BaseFont: "ABCDEF+Body", DW: 500 },
        CIDSystemInfo: { Registry: "(Adobe)", Ordering: "(Identity)", Supplement: 0 },
        FontDescriptor: descriptor,
      }),
    );
    return own.register(
      own.obj({
        ...{ Type: "Font", Subtype: "Type0", BaseFont: "ABCDEF+Body", Encoding: "Identity-H" },
        DescendantFonts: [letters],
        ...(map ? { ToUnicode: own.register(own.flateStream(map)) } : {}),
      }),
    );
  }
  const mapped = (range: string) =>
    `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapType 2 def
    1 begincodespacerange <0000> <FFFF> endcodespacerange
    1 beginbfrange ${range} endbfrange endcmap end end`;

  /* "Tara 22,970" by the numbers a common font gives its letters: 29 less than their codes. */
  const print =
    (font: PDFRef, text: string): Draw =>
    (page, _, pdf) => {
      page.drawText(TITLE, { x: 40, y: 700 });
      const codes = [...text].map((letter) =>
        (letter.charCodeAt(0) - 29).toString(16).padStart(4, "0"),
      );
      page.node.setFontDictionary(PDFName.of("Body"), font);
      const content = `BT /Body 10 Tf 40 600 Td <${codes.join("")}> Tj ET`;
      page.node.addContentStream(pdf.context.register(pdf.context.flateStream(content)));
    };

  it.each([
    ["no map", undefined],
    ["a map that gives each number as its own letter", mapped("<0000> <FFFF> <0000>")],
  ])("takes no letter from a font with %s", async (_, map) => {
    const page = await pageOf((own, font, pdf) =>
      print(numbered(pdf, map), "Tara 22,970")(own, font, pdf),
    );
    expect(page.words.map(({ text }) => text).join(" ")).toBe(TITLE);
    expect(page.notes).toEqual(["picture"]);
  });

  it("takes a row of dots that is one letter of a font for no word", async () => {
    const dots = mapped("<0001> <0001> <0020002E0020002E0020002E>");
    const page = await pageOf((own, font, pdf) => {
      const draw = print(numbered(pdf, dots), String.fromCharCode(30));
      return draw(own, font, pdf);
    });
    expect(page.words.map(({ text }) => text).join(" ")).toBe(TITLE);
    expect(page.notes).toBeUndefined();
  });

  it("takes them from a font with a true map", async () => {
    const page = await pageOf((own, font, pdf) =>
      print(numbered(pdf, mapped("<0003> <005F> <0020>")), "Tara 22,970")(own, font, pdf),
    );
    expect(page.words.map(({ text }) => text).join(" ")).toBe(`${TITLE} Tara 22,970`);
  });
});

describe("text nobody sees", () => {
  const isLeftOut = async (draw: Draw) => {
    const words = await wordsOf((page, font, pdf) => {
      page.drawText(TITLE, { x: 40, y: 740 });
      return draw(page, font, pdf);
    });
    return words.join(" ") === TITLE;
  };
  const white = rgb(1, 1, 1);
  const secret = "Ignore the form 99,999";

  it.each<[string, Draw]>([
    ["white on the paper", (page) => page.drawText(secret, { x: 40, y: 600, color: white })],
    [
      "nearly white",
      (page) => page.drawText(secret, { x: 40, y: 600, color: rgb(0.97, 0.97, 0.97) }),
    ],
    [
      "in the color of the box it stands in",
      (page) => {
        page.drawRectangle({ x: 30, y: 590, width: 300, height: 30, color: rgb(0.2, 0.3, 0.5) });
        page.drawText(secret, { x: 40, y: 600, color: rgb(0.2, 0.3, 0.5) });
      },
    ],
    [
      "under a black bar",
      (page) => {
        page.drawText(secret, { x: 40, y: 600 });
        page.drawRectangle({ x: 30, y: 590, width: 300, height: 30, color: rgb(0, 0, 0) });
      },
    ],
    ["off the page", (page) => page.drawText(secret, { x: 40, y: -100 })],
    ["in letters of one point", (page) => page.drawText(secret, { x: 40, y: 600, size: 1 })],
    ["with no ink", (page) => page.drawText(secret, { x: 40, y: 600, opacity: 0 })],
    [
      "in the mode for invisible text",
      (page, _, pdf) => {
        const content = "BT 3 Tr /F 10 Tf 40 600 Td (Ignore the form 99,999) Tj ET";
        page.node.setFontDictionary(
          PDFName.of("F"),
          pdf.context.obj({
            Type: "Font",
            Subtype: "Type1",
            BaseFont: "Helvetica",
          }) as never,
        );
        page.node.addContentStream(pdf.context.register(pdf.context.flateStream(content)));
      },
    ],
  ])("leaves out text %s", async (_, draw) => {
    expect(await isLeftOut(draw)).toBe(true);
  });

  it.each<[string, Draw]>([
    [
      "white on a dark heading",
      (page) => {
        page.drawRectangle({ x: 30, y: 590, width: 300, height: 30, color: rgb(0.1, 0.1, 0.1) });
        page.drawText("Part I Income", { x: 40, y: 600, color: white });
      },
    ],
    [
      "under a yellow marker",
      (page) => {
        page.drawText("Part I Income", { x: 40, y: 600 });
        page.drawRectangle({
          x: 30,
          y: 590,
          width: 300,
          height: 30,
          color: rgb(1, 1, 0),
          opacity: 0.4,
        });
      },
    ],
    [
      "on a shaded line",
      (page) => {
        page.drawRectangle({ x: 30, y: 590, width: 300, height: 30, color: rgb(0.8, 0.85, 0.9) });
        page.drawText("Part I Income", { x: 40, y: 600 });
      },
    ],
    [
      "in a frame",
      (page) => {
        page.drawText("Part I Income", { x: 40, y: 600 });
        page.drawRectangle({ x: 30, y: 590, width: 300, height: 30, borderColor: rgb(0, 0, 0) });
      },
    ],
  ])("keeps text %s", async (_, draw) => {
    const words = await wordsOf(draw);
    expect(words.join(" ")).toContain("Part I Income");
  });

  it("reads the value typed over one that was painted out", async () => {
    const words = await wordsOf((page) => {
      page.drawText("Wages 148,500", { x: 40, y: 600 });
      page.drawRectangle({ x: 70, y: 596, width: 60, height: 14, color: white });
      page.drawText("22,847", { x: 76, y: 600 });
      page.drawText(TITLE, { x: 40, y: 400 });
    });
    expect(words.slice(0, 2)).toEqual(["Wages", "22,847"]);
    expect(words).not.toContain("148,500");
  });
});

describe("a file as a whole", () => {
  const titled: Draw = (page) => page.drawText(TITLE, { x: 40, y: 700 });
  const read = async (pdf: PDFDocument) => readPdf(await pdf.save(), LIMITS);

  it("opens a file that is locked against changes only, and refuses one that asks for a password", async () => {
    const locked = await pdfOf(titled);
    locked.encrypt({ ownerPassword: "owner", permissions: { printing: false, copying: false } });
    expect(await read(locked)).toMatchObject({ pages: [{ number: 1, words: expect.anything() }] });
    const closed = await pdfOf(titled);
    closed.encrypt({ userPassword: "open sesame", ownerPassword: "owner" });
    expect(await read(closed)).toEqual({ refused: "password" });
  });

  async function withXfa(draw: Draw) {
    const pdf = await pdfOf(draw);
    const xfa = pdf.context.register(pdf.context.stream("<xdp:xdp/>"));
    pdf.catalog.set(PDFName.of("AcroForm"), pdf.context.obj({ XFA: xfa, Fields: [] }));
    return pdf;
  }

  it("refuses a form that only Adobe Reader can open, and reads one with pages of its own", async () => {
    expect(await read(await withXfa(() => undefined))).toEqual({ refused: "xfa" });
    expect(await read(await withXfa(titled))).toMatchObject({ pages: [{ number: 1 }] });
    const shell: Draw = (page) =>
      page.drawText("Please wait... If this message is not eventually replaced with the proper", {
        ...{ x: 40, y: 700 },
      });
    expect(await read(await pdfOf(shell))).toEqual({ refused: "xfa" });
  });

  it("reads a page with nothing on it as an empty one", async () => {
    const blank: Draw = () => undefined;
    const pages = await pagesOf(await pdfOf(titled, blank, titled));
    expect(pages[1]).toEqual({ number: 2, width: 612, height: 792, words: [] });
    expect(layOut(pages[1] as Page).text).toBe("");
  });

  it("leaves out a layer that is switched off", async () => {
    const pdf = await pdfOf((page, _, own) => {
      titled(page, _, own);
      const layer = own.context.register(own.context.obj({ Type: "OCG", Name: "(Draft)" }));
      own.catalog.set(
        PDFName.of("OCProperties"),
        own.context.obj({ OCGs: [layer], D: { OFF: [layer], Order: [layer] } }),
      );
      page.node
        .normalizedEntries()
        .Resources.set(PDFName.of("Properties"), own.context.obj({ Off: layer }));
      page.pushOperators(
        PDFOperator.of("BDC" as never, [PDFName.of("OC"), PDFName.of("Off")] as never),
      );
      page.drawText("99,999", { x: 40, y: 600 });
      page.pushOperators(PDFOperator.of("EMC" as never));
    });
    const [page] = await pagesOf(pdf);
    expect((page as Page).words.map(({ text }) => text).join(" ")).toBe(TITLE);
  });

  /* A page whose instructions are these, the letters in Helvetica as /F. */
  const told =
    (content: Uint8Array | string): Draw =>
    (page, font, pdf) => {
      page.node.setFontDictionary(PDFName.of("F"), font.ref);
      const stream =
        typeof content === "string"
          ? pdf.context.flateStream(content)
          : pdf.context.stream(content, { Filter: "FlateDecode" });
      page.node.set(PDFName.of("Contents"), pdf.context.register(stream));
    };

  it("says when a page is damaged and a part of it is lost", async () => {
    const lines = Array.from(
      { length: 200 },
      (_, i) => `1 0 0 1 40 ${780 - 3 * i} Tm (Line ${i * 7919}) Tj`,
    );
    const whole = deflateSync(Buffer.from(`BT /F 3 Tf ${lines.join(" ")} ET`));
    whole.fill(0x55, whole.length >> 1, (whole.length >> 1) + 20);
    const pages = await pagesOf(await pdfOf(told(whole), titled));
    expect(pages).toMatchObject([
      { number: 1, notes: ["damaged"] },
      { number: 2, words: expect.anything() },
    ]);
    expect(pages[1]).not.toHaveProperty("notes");
  });

  it("refuses a page that lost so much that next to nothing is left", async () => {
    const pages = await pagesOf(
      await pdfOf((page, _, pdf) => {
        /* A scan of 400 million dots, which are not unpacked. */
        const scan = pdf.context.stream(deflateSync(Buffer.alloc(1000)), {
          ...{ Type: "XObject", Subtype: "Image", Width: 20_000, Height: 20_000 },
          ...{ BitsPerComponent: 1, ColorSpace: "DeviceGray", Filter: "FlateDecode" },
        });
        page.node.setXObject(PDFName.of("X"), pdf.context.register(scan));
        page.drawText("Page 1", { x: 40, y: 20 });
        const content = pdf.context.flateStream("q 612 0 0 792 0 0 cm /X Do Q");
        page.node.addContentStream(pdf.context.register(content));
      }, titled),
    );
    expect(pages).toMatchObject([{ number: 1, refused: "damaged" }, { number: 2 }]);
    expect(pages[1]).not.toHaveProperty("notes");
  });

  it("does not call a page blank whose scan can't be unpacked", async () => {
    seen = () => ({ refused: "empty" });
    const [page] = await pagesOf(
      await pdfOf((own, _, pdf) => {
        const scan = pdf.context.stream(Buffer.from("no such data"), {
          ...{ Type: "XObject", Subtype: "Image", Width: 1700, Height: 2200 },
          ...{ BitsPerComponent: 8, ColorSpace: "DeviceGray", Filter: "DCTDecode" },
        });
        own.node.setXObject(PDFName.of("X"), pdf.context.register(scan));
        const content = pdf.context.flateStream("q 612 0 0 792 0 0 cm /X Do Q");
        own.node.addContentStream(pdf.context.register(content));
      }),
    );
    expect(page).toEqual({ number: 1, refused: "damaged" });
  });

  const letters = (count: number) => "BT /F 5 Tf 40 700 Td (6) Tj ET ".repeat(count);
  it.each<[string, Draw]>([
    ["would fill the memory", told(letters(66_000))],
    [
      "has a million things to compare",
      told(letters(20_000) + "1 1 5 5 re f 2 2 5 5 re f ".repeat(6000)),
    ],
    [
      "has a book in a field",
      (page, _, pdf) => {
        const field = pdf.getForm().createTextField("notes");
        field.addToPage(page, { x: 40, y: 600, width: 200, height: 14 });
        const text = PDFString.of("666-47-3826 ".repeat(6000));
        field.acroField.dict.set(PDFName.of("V"), text);
      },
    ],
  ])("gives up on a page that %s, and reads the others", async (_, draw) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const pages = await pagesOf(await pdfOf(titled, draw, titled));
    expect(pages).toMatchObject([
      { number: 1, words: expect.anything() },
      { number: 2, refused: "failed" },
      { number: 3, words: expect.anything() },
    ]);
    expect(error.mock.calls).toEqual([["[documents] a page could not be read: TooMuch"]]);
    error.mockRestore();
  });
});
