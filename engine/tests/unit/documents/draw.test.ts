import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import {
  drawText,
  PAGE_H,
  PAGE_W,
  widthOf,
  type DrawnValue,
} from "../../scenarios/documents/draw.js";

describe("the recorder of drawn values", () => {
  it("gives a box as wide as the ink: letters are drawn with no kerning", async () => {
    const doc = await PDFDocument.create();
    const reg = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([PAGE_W, PAGE_H]);
    /* Helvetica's A and V are 667 thousandths wide each. As a pair they kern. */
    expect(reg.widthOfTextAtSize("AV", 1000)).toBeLessThan(1334);
    expect(widthOf(reg, "AV", 1000)).toBe(1334);
    const drawn: DrawnValue[] = [];
    drawText({ page, reg, bold: reg, italic: reg, drawn }, "AV", 40, 100, { size: 10, field: "a" });
    expect(drawn).toHaveLength(1);
    expect(drawn[0]).toMatchObject({ field: "a", text: "AV", page: 1 });
    expect(drawn[0]?.box[0]).toBe(40);
    expect(drawn[0]?.box[2]).toBeCloseTo(13.34);
  });
});
