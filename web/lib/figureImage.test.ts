import { describe, expect, it } from "vitest";
import { figureImageUrl } from "./figureImage";

describe("figureImageUrl", () => {
  it("gives the picture of a cited chart", () => {
    const citation = {
      docId: "irs-8915f-face-2025",
      blockId: "irs-8915f-face-2025::sec::figure-chart-2::b01",
    };
    expect(figureImageUrl(citation)).toMatch(
      /\/app\/refdocs\/irs-8915f-face-2025\/figures\/chart-2$/,
    );
  });

  it("gives nothing for a block that is not a chart", () => {
    const citation = {
      docId: "irs-8915f-face-2025",
      blockId: "irs-8915f-face-2025::sec::face-part-i::b01",
    };
    expect(figureImageUrl(citation)).toBeNull();
  });
});
