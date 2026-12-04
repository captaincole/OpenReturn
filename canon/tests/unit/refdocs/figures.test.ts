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
import { frameOf } from "../../../src/refdocs/figures/figureFrame.js";
import { renderFigureImage } from "../../../src/refdocs/figures/figureImage.js";
import { figureRows } from "../../../src/refdocs/figures/figureText.js";
import { placeFigures } from "../../../src/refdocs/figures/placeFigures.js";
import { appendFigures, takeProseFigures } from "../../../src/refdocs/figures/proseFigures.js";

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
  it("makes the title row, then one row per box that an arrow leaves, with each outcome in place", () => {
    expect(figureRows(CHART)).toEqual([
      "CHART A: Can you use this form?",
      "Box 1 (start here): Did you pay the tax this year? If Yes, go to box 2. If No: STOP! You can’t use this form.",
      "Box 2: Did you pay it late? If No: Complete Part I. If Yes: STOP! You can’t use this form.",
    ]);
  });

  it("writes an arrow with no word as a plain step", () => {
    const plain = { ...CHART, arrows: [...CHART.arrows, { from: "use", to: "stop" }] };
    expect(figureRows(plain)[3]).toBe(
      "Box 3: Complete Part I. Then: STOP! You can’t use this form.",
    );
  });

  it("uses the chart's own labels when each asking box prints one, and puts notes under the title", () => {
    const lettered: Figure = {
      ...CHART,
      notes: ["Go through this chart once."],
      boxes: {
        ...CHART.boxes,
        paid: "A Did you pay the tax this year?",
        late: "B Did you pay it late?",
      },
    };
    expect(figureRows(lettered)).toEqual([
      "CHART A: Can you use this form?",
      "Go through this chart once.",
      "Start here: A Did you pay the tax this year? If Yes, go to box B. If No: STOP! You can’t use this form.",
      "B Did you pay it late? If No: Complete Part I. If Yes: STOP! You can’t use this form.",
    ]);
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
    expect(placed[0].rows).toHaveLength(3);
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
    expect(charts[1].text).toMatch(/If No: STOP! You can’t use Form 8915-F\.$/);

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

describe("a chart with a shared title, a printed arrow word and a note", () => {
  const worksheet: Figure = {
    id: "limit-chart",
    page: 1,
    title: "Limit Chart and Worksheet",
    keepTitle: true,
    notes: ["Go through this chart for each month."],
    start: "coverage",
    boxes: {
      coverage: "What type of coverage did you have?",
      selfOnly: "Enter $100.",
      family: "Enter $200.",
    },
    arrows: [
      { from: "coverage", answer: "Self-only coverage", to: "selfOnly" },
      { from: "coverage", answer: "Family coverage", to: "family" },
    ],
  };
  const page: PositionedText[] = [
    at("Limit Chart and Worksheet", 40, 700),
    at("Go through this chart for each month.", 40, 680),
    at("Start Here", 40, 660),
    at("What type of coverage did you have?", 40, 645),
    at("Self-only coverage", 40, 625),
    at("Family coverage", 200, 625),
    at("Enter $100.", 40, 610),
    at("Enter $200.", 200, 610),
    at("$", 40, 600),
    at("January", 40, 500),
  ];

  it("leaves the title and the worksheet on the page, and takes the rest", () => {
    const { rest, placed } = placeFigures(page, [worksheet]);
    expect(rest.map((item) => item.str)).toEqual(["Limit Chart and Worksheet", "January"]);
    expect(placed[0].rows.at(-1)).toBe(
      "Box 1 (start here): What type of coverage did you have? If Self-only coverage: Enter $100. If Family coverage: Enter $200.",
    );
  });

  it("fails when the page does not print an arrow's words", () => {
    const wrong = {
      ...worksheet,
      arrows: [worksheet.arrows[0], { from: "coverage", answer: "Other coverage", to: "family" }],
    };
    expect(() => placeFigures(page, [wrong])).toThrow(/the arrow word "Other coverage"/);
  });

  it("does not spell a box with words of the box beside it", () => {
    const twoColumns: PositionedText[] = [
      at("Two Boxes", 40, 700),
      at("You must file", 40, 600),
      at("You must", 300, 600),
      at("page 1 only.", 40, 590),
      at("figure your penalty.", 300, 590),
    ];
    const figure: Figure = {
      id: "two",
      page: 1,
      title: "Two Boxes",
      start: "right",
      boxes: { right: "You must figure your penalty.", left: "You must file page 1 only." },
      arrows: [{ from: "right", to: "left" }],
    };
    expect(placeFigures(twoColumns, [figure]).rest).toEqual([]);
  });
});

describe("a chart taken out of a page of prose", () => {
  // Form 2210 is a form, but its page 1 serves: the function reads any page the same way.
  const blank = join(SOURCES_ROOT, "2025/forms/federal/2210/blank.pdf");

  it("takes the chart's words out of its page's text and leaves every other page alone", async () => {
    const extracted = await extractPdf(blank);
    const texts = extracted.pages.map((page) =>
      extracted.canonicalText.slice(page.charStart, page.charEnd),
    );
    const bytes = new Uint8Array(await readFile(blank));
    const taken = await takeProseFigures(bytes, texts, await loadFigures(blank));

    const pageText = (pageNum: number) => {
      const page = taken.pages[pageNum - 1];
      return taken.canonicalText.slice(page.charStart, page.charEnd);
    };
    expect(texts[0]).toContain("You must figure your penalty.");
    expect(pageText(1)).not.toContain("You must figure your penalty.");
    expect(pageText(1)).not.toContain("Do You Have To File Form 2210?");
    expect(pageText(1)).toContain("Required Annual Payment");
    expect(pageText(2)).toBe(texts[1]);
    expect(taken.placed.map(({ pageNum, figure }) => [pageNum, figure.id])).toEqual([
      [1, "do-you-have-to-file"],
    ]);

    const doc = appendFigures(
      { canonicalText: taken.canonicalText, sections: [], blocks: [] },
      "doc",
      taken.placed,
    );
    expect(doc.sections[0].sectionId).toBe("doc::sec::figure-do-you-have-to-file");
    expect(doc.sections[0].heading).toBe("Figure: Do You Have To File Form 2210?");
    expect(doc.blocks[0].blockId).toBe("doc::sec::figure-do-you-have-to-file::b01");
    expect(doc.blocks[0].blockType).toBe("figure");
    expect(doc.blocks[0].text).toMatch(/^Do You Have To File Form 2210\?\nBox 1 \(start here\): /);
    expect(doc.canonicalText.slice(doc.blocks[0].charStart, doc.blocks[0].charEnd)).toBe(
      doc.blocks[0].text,
    );
  });
});

describe("what publications print in a chart", () => {
  it('spells a footnote mark that sits above its line, and takes "Start Here:"', () => {
    const marked = { ...CHART, boxes: { ...CHART.boxes, late: "Did you1 pay it late?" } };
    const page = PAGE.flatMap((item) => {
      if (item.str === "Start") return [at("Start Here:", 40, 482)];
      if (item.str !== "Did you pay it late?") return [item];
      return [at("Did you", 80, 440), at("1", 116, 444.5), at("pay it late?", 122, 440)];
    });
    const { rest } = placeFigures(page, [marked]);
    expect(rest.map((item) => item.str)).toEqual([
      "C",
      "1 Enter the amount from line 4",
      "2 Subtract line 1 from line 3",
    ]);
  });

  it("marks each start of a figure that prints two charts", () => {
    const two: Figure = {
      ...CHART,
      start: ["paid", "other"],
      boxes: { ...CHART.boxes, other: "Did you pay another tax?" },
      arrows: [...CHART.arrows, { from: "other", answer: "Yes", to: "stop" }],
    };
    const rows = figureRows(two);
    expect(rows[1]).toMatch(/^Box 1 \(start here\): Did you pay the tax this year\?/);
    expect(rows[3]).toBe(
      "Box 3 (start here): Did you pay another tax? If Yes: STOP! You can’t use this form.",
    );
  });

  it('uses a printed label with a letter ("2a.")', () => {
    const lettered: Figure = {
      ...CHART,
      boxes: { ...CHART.boxes, paid: "1. Did you pay the tax?", late: "2a. Did you pay it late?" },
    };
    expect(figureRows(lettered)[1]).toBe(
      "Start here: 1. Did you pay the tax? If Yes, go to box 2a. If No: STOP! You can’t use this form.",
    );
  });
});

describe("frameOf", () => {
  const words = { left: 100, right: 300, bottom: 400, top: 500 };

  it("takes more of the page than the words when nothing is near", () => {
    expect(frameOf(words, [])).toEqual({ left: 52, right: 348, bottom: 340, top: 504 });
  });

  it("stops before the text beside and below the chart", () => {
    const column = { left: 320, right: 560, bottom: 420, top: 428 };
    const nextLine = { left: 100, right: 300, bottom: 372, top: 380 };
    const frame = frameOf(words, [column, nextLine]);
    expect(frame.right).toBe(318);
    expect(frame.bottom).toBe(382);
  });
});

describe("a box that is not checked against the page", () => {
  // The box "late" holds a table on the page: a label, a wide gap, an amount.
  const page = PAGE.flatMap((item) =>
    item.str === "Did you pay it late?"
      ? [at("Late by", 80, 440), at("Single", 84, 432), at("$100", 190, 432)]
      : [item],
  );
  const loose: Figure = {
    ...CHART,
    uncheckedBoxes: ["late"],
    boxes: { ...CHART.boxes, late: "Late by more than this amount? Single: $100." },
  };

  it("keeps the box's text as written, and takes its printed words off the page", () => {
    const { rest, placed } = placeFigures(page, [loose]);
    expect(rest.map((item) => item.str)).toEqual([
      "C",
      "1 Enter the amount from line 4",
      "2 Subtract line 1 from line 3",
    ]);
    expect(placed[0].rows[2]).toMatch(/^Box 2: Late by more than this amount\? Single: \$100\. /);
  });

  it("still checks every other box", () => {
    const wrong = { ...loose, boxes: { ...loose.boxes, use: "Complete Part II." } };
    expect(() => placeFigures(page, [wrong])).toThrow(/box "use".*does not print/);
  });

  it("refuses a name that is not a box", () => {
    const file = { figures: [{ ...CHART, uncheckedBoxes: ["missing"] }] };
    expect(() => parseFigureFile(JSON.stringify(file))).toThrow(/no box is named "missing"/);
  });
});
