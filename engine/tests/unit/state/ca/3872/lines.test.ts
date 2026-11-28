/*
 * FTB 3872's pure rules (state/ca/3872/lines.ts). The instructions publish no
 * example with numbers, so each test is a stated rule or an edge of one.
 */

import { describe, expect, it } from "vitest";
import type { CaDisasterReliefFactValue } from "../../../../../src/facts/index.js";
import {
  RELIEF_REQUEST_LAW_BEGINS,
  dateBeganLine,
  disasterLine,
  documentationOf,
  explanationLine,
  hasAdditionalReliefPeriod,
  isIsoDate,
  locationLine,
  reliefLawApplies,
  requestFiles,
  requestWaits,
} from "../../../../../src/state/ca/3872/lines.js";

const LOCATION = {
  street: "88 Oak Bend Rd",
  city: "Magalia",
  county: "Butte",
  state: "CA",
  zip: "95954",
};

const COMPLETE: CaDisasterReliefFactValue = {
  disasterName: "Test Fire",
  dateBegan: "2025-08-02",
  location: LOCATION,
  federalPostponementEnds: "2026-05-01",
  statePostponementEnds: "2026-02-01",
  documentation: ["insurance_claim"],
};

describe("FTB 3872 who must file (b-who-must-file::b01)", () => {
  it("the state period ending first leaves an additional relief period", () => {
    expect(hasAdditionalReliefPeriod("2026-10-15", "2026-06-15")).toBe(true);
  });

  it("the same end date leaves none", () => {
    expect(hasAdditionalReliefPeriod("2026-10-15", "2026-10-15")).toBe(false);
  });

  it("the state period ending later leaves none", () => {
    expect(hasAdditionalReliefPeriod("2026-10-15", "2026-10-16")).toBe(false);
  });

  it("no state postponement: the whole federal period ('if any')", () => {
    expect(hasAdditionalReliefPeriod("2026-10-15", null)).toBe(true);
  });

  it("no federal postponement: no period", () => {
    expect(hasAdditionalReliefPeriod(null, null)).toBe(false);
    expect(hasAdditionalReliefPeriod(null, "2026-06-15")).toBe(false);
  });

  it("the request law applies from June 27, 2024 (general-information::b02)", () => {
    expect(RELIEF_REQUEST_LAW_BEGINS).toBe("2024-06-27");
    expect(reliefLawApplies("2024-06-26")).toBe(false);
    expect(reliefLawApplies("2024-06-27")).toBe(true);
  });

  it("a complete request with a period files", () => {
    expect(requestFiles(COMPLETE)).toBe(true);
  });

  it("a disaster before June 27, 2024 does not file", () => {
    expect(requestFiles({ ...COMPLETE, dateBegan: "2024-06-26" })).toBe(false);
  });

  it("both periods stated with no additional period does not file", () => {
    expect(requestFiles({ ...COMPLETE, statePostponementEnds: "2026-05-01" })).toBe(false);
  });

  it("no federal postponement does not file, even with the state one unstated", () => {
    const { statePostponementEnds: _unused, ...rest } = COMPLETE;
    expect(requestFiles({ ...rest, federalPostponementEnds: null })).toBe(false);
  });

  it("a period not stated yet keeps the request, so it is asked", () => {
    const { federalPostponementEnds: _unused, ...rest } = COMPLETE;
    expect(requestFiles(rest)).toBe(true);
    expect(requestWaits(rest)).toBe(true);
  });
});

describe("FTB 3872 lines", () => {
  it("line 1 prints the name, the FEMA number, or both ('and/or')", () => {
    expect(disasterLine("Test Fire", undefined)).toBe("Test Fire");
    expect(disasterLine(undefined, "FEMA-4000-DR")).toBe("FEMA-4000-DR");
    expect(disasterLine("Test Fire", "FEMA-4000-DR")).toBe("Test Fire, FEMA-4000-DR");
    expect(disasterLine(" ", "")).toBeUndefined();
  });

  it("line 2 prints mm/dd/yyyy and waits on a date that is not one", () => {
    expect(dateBeganLine("2026-01-14")).toBe("01/14/2026");
    expect(dateBeganLine("2026-02-30")).toBeUndefined();
    expect(dateBeganLine("01/14/2026")).toBeUndefined();
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2025-02-29")).toBe(false);
  });

  it("line 3 prints address, city, county, state and ZIP, and waits on a missing part", () => {
    expect(locationLine(LOCATION)).toBe("88 Oak Bend Rd, Magalia, Butte, CA 95954");
    expect(locationLine({ ...LOCATION, county: "" })).toBeUndefined();
    expect(locationLine(undefined)).toBeUndefined();
  });

  it("Part II line 1 keeps the known kinds and waits on none", () => {
    expect(documentationOf(["insurance_claim", "postcard"])).toEqual(new Set(["insurance_claim"]));
    expect(documentationOf([])).toBeUndefined();
    expect(documentationOf(undefined)).toBeUndefined();
  });

  it("Part II line 2 is required with box g only (g-other::b01)", () => {
    expect(requestWaits(COMPLETE)).toBe(false);
    expect(requestWaits({ ...COMPLETE, documentation: ["other"] })).toBe(true);
    expect(requestWaits({ ...COMPLETE, documentation: ["other"], explanation: "Why" })).toBe(false);
    expect(explanationLine("  Why  ")).toBe("Why");
  });

  it("box g only when the relief is not due to boxes a to f (g-other::b01)", () => {
    expect(documentationOf(["other"])).toEqual(new Set(["other"]));
    expect(documentationOf(["insurance_claim", "other"])).toEqual(new Set(["insurance_claim"]));
    // Every listed kind and "other": box g stays unchecked, and line 2 does not wait.
    expect(requestWaits({ ...COMPLETE, documentation: ["fema_approval_letter", "other"] })).toBe(
      false,
    );
  });

  it("each missing part of the request makes it wait", () => {
    expect(requestWaits({ ...COMPLETE, disasterName: undefined })).toBe(true);
    expect(requestWaits({ ...COMPLETE, dateBegan: undefined })).toBe(true);
    expect(requestWaits({ ...COMPLETE, location: undefined })).toBe(true);
    expect(requestWaits({ ...COMPLETE, statePostponementEnds: undefined })).toBe(true);
    expect(requestWaits({ ...COMPLETE, documentation: [] })).toBe(true);
    expect(requestWaits({ ...COMPLETE, statePostponementEnds: null })).toBe(false);
  });
});
