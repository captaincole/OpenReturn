/* Schedule A (Form 8911) Part I as printed: the coordinate boxes of line 3b and the dates of lines 4 and 5. */

import { describe, expect, it } from "vitest";
import {
  LATITUDE_DEGREE_BOXES,
  LONGITUDE_DEGREE_BOXES,
  coordinateBoxes,
  formDate,
} from "../../../../src/federal/8911-schedule-a/details.js";

describe("Schedule A (Form 8911) line 3b", () => {
  it("a sign, the whole degrees and six decimal digits", () => {
    expect(coordinateBoxes("47.659214", LATITUDE_DEGREE_BOXES)).toEqual({
      sign: "+",
      degrees: "47",
      decimal: "659214",
    });
    expect(coordinateBoxes("-117.438205", LONGITUDE_DEGREE_BOXES)).toEqual({
      sign: "-",
      degrees: "117",
      decimal: "438205",
    });
  });

  it("fills short parts with zeros and cuts a seventh digit", () => {
    expect(coordinateBoxes("+5.25", LATITUDE_DEGREE_BOXES)).toEqual({
      sign: "+",
      degrees: "05",
      decimal: "250000",
    });
    expect(coordinateBoxes("-80.1234567", LONGITUDE_DEGREE_BOXES)).toEqual({
      sign: "-",
      degrees: "080",
      decimal: "123456",
    });
    expect(coordinateBoxes("19", LATITUDE_DEGREE_BOXES)?.decimal).toBe("000000");
  });

  it("blank with no coordinate", () => {
    expect(coordinateBoxes(undefined, LATITUDE_DEGREE_BOXES)).toBeUndefined();
  });
});

describe("Schedule A (Form 8911) lines 4 and 5", () => {
  it("MM/DD/YYYY", () => {
    expect(formDate("2022-12-05")).toBe("12/05/2022");
    expect(formDate(undefined)).toBeUndefined();
  });
});
