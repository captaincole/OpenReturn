import { SOURCES_ROOT } from "@openreturn/sources";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractPdf } from "../../../src/refdocs/extract.js";
import { readFacePages } from "../../../src/refdocs/face/detectFace.js";
import type { PositionedText } from "../../../src/refdocs/face/pageLines.js";
import { parseFace } from "../../../src/refdocs/face/parseFace.js";
import {
  loadFigures,
  parseFigureFile,
  type Figure,
} from "../../../src/refdocs/figures/figureFile.js";
import { renderFigureImage } from "../../../src/refdocs/figures/figureImage.js";
import { figureRows } from "../../../src/refdocs/figures/figureText.js";
import { placeFigures } from "../../../src/refdocs/figures/placeFigures.js";

const CHART: Figure = {
  id: "chart-a",
  page: 1,
  title: "CHART A: Can you use this form?",
  start: "paid",
  boxes: {
    paid: "Did you pay the tax this year?",
    late: "Did you pay it late?",
    use: "Complete Part I.",
    stop: "STOP! You can’t use this form.",
  },
  arrows: [
    { from: "paid", answer: "Yes", to: "late" },
    { from: "paid", answer: "No", to: "stop" },
    { from: "late", answer: "No", to: "use" },
    { from: "late", answer: "Yes", to: "stop" },
  ],
};

const at = (str: string, left: number, baseline: number): PositionedText => ({
  str,
  x: left,
  y: baseline,
  width: str.length * 5,
});

/* The chart as a page prints it: two columns of boxes, each box on two lines. */
const PAGE: PositionedText[] = [
  at("C", 40, 700),
  at("1 Enter the amount from line 4", 40, 600),
  at("CHART A: Can you use this form?", 40, 500),
  at("Start", 40, 482),
  at("Did you pay the tax", 80, 480),
  at("No", 200, 484),
  at("STOP! You can’t", 300, 480),
  at("this year?", 80, 470),
  at("use this form.", 300, 470),
  at("Yes", 90, 455),
  at("▶", 82, 455),
  at("Did you pay it late?", 80, 440),
  at("Yes", 200, 444),
  at("No", 90, 425),
  at("Complete Part I.", 80, 410),
  at("2 Subtract line 1 from line 3", 40, 300),
];

describe("figureRows", () => {
  it("makes the title row, then one row per box with where its arrows go", () => {
    expect(figureRows(CHART)).toEqual([
      "CHART A: Can you use this form?",
      "Box 1 (start here): Did you pay the tax this year? If Yes, go to box 2. If No, go to box 4.",
      "Box 2: Did you pay it late? If No, go to box 3. If Yes, go to box 4.",
      "Box 3: Complete Part I.",
      "Box 4: STOP! You can’t use this form.",
    ]);
  });

  it("writes an arrow with no word as a plain step", () => {
    const plain = { ...CHART, arrows: [...CHART.arrows, { from: "use", to: "stop" }] };
    expect(figureRows(plain)[3]).toBe("Box 3: Complete Part I. Then go to box 4.");
  });
});

describe("parseFigureFile", () => {
  it("refuses an arrow to a box that has no text", () => {
    const file = { figures: [{ ...CHART, arrows: [{ from: "paid", to: "missing" }] }] };
    expect(() => parseFigureFile(JSON.stringify(file))).toThrow(/no box is named "missing"/);
  });

  it("refuses a box that no arrow goes to", () => {
    const file = { figures: [{ ...CHART, arrows: CHART.arrows.slice(0, 2) }] };
    expect(() => parseFigureFile(JSON.stringify(file))).toThrow(/no arrow goes to box "use"/);
  });
});

describe("placeFigures", () => {
  it("takes the chart's words and arrow words off the page, and leaves the form's lines", () => {
    const { rest, placed } = placeFigures(PAGE, [CHART]);
    expect(rest.map((item) => item.str)).toEqual([
      "C",
      "1 Enter the amount from line 4",
      "2 Subtract line 1 from line 3",
    ]);
    expect(placed[0].rows).toHaveLength(5);
  });

  it("fails when a box has a word the page does not print", () => {
    const wrong = { ...CHART, boxes: { ...CHART.boxes, late: "Did you pay it early?" } };
    expect(() => placeFigures(PAGE, [wrong])).toThrow(/box "late".*does not print/);
  });

  it("fails when the page prints a box the transcription leaves out", () => {
    const { late: _late, ...boxes } = CHART.boxes;
    const short = {
      ...CHART,
      boxes,
      arrows: [
        { from: "paid", answer: "Yes", to: "use" },
        { from: "paid", answer: "No", to: "stop" },
      ],
    };
    expect(() => placeFigures(PAGE, [short])).toThrow(/prints "Did you pay it late\?" inside/);
  });
});

describe("the charts on Form 8915-F", () => {
  const blank = join(SOURCES_ROOT, "2025/forms/federal/8915-f/blank.pdf");

  it("every box is on page 1, and each chart is one block in its own section", async () => {
    const extracted = await extractPdf(blank);
    const texts = extracted.pages.map((page) =>
      extracted.canonicalText.slice(page.charStart, page.charEnd),
    );
    const bytes = new Uint8Array(await readFile(blank));
    const pages = await readFacePages(bytes, texts, await loadFigures(blank));
    const face = parseFace(pages, "irs-8915f-face-2025");

    const charts = face.blocks.filter((block) => block.blockType === "figure");
    expect(charts.map((block) => block.blockId)).toEqual([
      "irs-8915f-face-2025::sec::figure-chart-1::b01",
      "irs-8915f-face-2025::sec::figure-chart-2::b01",
    ]);
    expect(charts[1].text).toMatch(
      /^CHART 2: .*\nBox 1 \(start here\): Were qualified disaster distributions/,
    );
    expect(charts[1].text).toMatch(/\nBox 12: STOP! You can’t use Form 8915-F\.$/);

    const printed = face.blocks.filter(
      (block) => block.blockType === "form_face" && block.pageNum === 1,
    );
    const faceText = printed.map((block) => block.text).join("\n");
    expect(faceText).toContain("Which lines on this form should I use? See CHARTS 1 and 2 below.");
    expect(faceText).not.toMatch(/CHART 1:|STOP!|▶/);
  });

  it("cuts each chart from page 1 as a PNG, as wide as the page's text", async () => {
    const extracted = await extractPdf(blank);
    const texts = extracted.pages.map((page) =>
      extracted.canonicalText.slice(page.charStart, page.charEnd),
    );
    const bytes = new Uint8Array(await readFile(blank));
    const [page] = await readFacePages(bytes, texts, await loadFigures(blank));
    const chart2 = page.figures?.find((figure) => figure.id === "chart-2");
    expect(chart2?.region.right).toBeGreaterThan(500);
    expect(chart2?.region.top).toBeLessThan(300);
    const png = await renderFigureImage(bytes, 1, chart2!.region);
    expect(Buffer.from(png.slice(1, 4)).toString("latin1")).toBe("PNG");
  });
});
