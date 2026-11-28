/*
 * FTB 3596's pure rules (state/ca/3596/lines.ts). The form holds no amounts
 * and its instructions have no worked example, so each test is a stated rule
 * of the form face or its instructions.
 */

import { describe, expect, it } from "vitest";
import {
  DOCUMENT_LINES,
  NOT_APPLICABLE,
  answersAsked,
  answersStillOpen,
  childResidencyLine,
  documentLines,
  inquiryLine,
  licenseStateLine,
  licenseTypeOtherLine,
  preparerStillOpen,
  selfEmploymentLine,
  tiebreakerLine,
  yesNo,
  type Answers,
} from "../../../../../src/state/ca/3596/lines.js";

const FULL: Answers = {
  completedForm3514: true,
  completedWorksheet: true,
  satisfiedKnowledge: true,
  informationAppearedIncorrect: false,
  satisfiedRecordRetention: true,
  documentsReliedOn: [],
  askedForSubstantiation: true,
  eligibleForChildrenClaimed: true,
  certifiesAnswers: true,
};

describe("FTB 3596 line 1c (ca-3596-face-2025::sec::face-part-i::b01)", () => {
  it("enters the state for a CPA, an attorney and Other, not for an EA or a CTEC registrant", () => {
    const withType = (licenseType: "cpa" | "ea" | "attorney" | "ctec" | "other") =>
      licenseStateLine({ licenseType, licenseState: "CA" });
    expect(withType("cpa")).toBe("CA");
    expect(withType("attorney")).toBe("CA");
    expect(withType("other")).toBe("CA");
    expect(withType("ea")).toBeUndefined();
    expect(withType("ctec")).toBeUndefined();
  });

  it("prints the Other text only with the Other box", () => {
    expect(licenseTypeOtherLine({ licenseType: "other", licenseTypeOther: "X" })).toBe("X");
    expect(licenseTypeOtherLine({ licenseType: "cpa", licenseTypeOther: "X" })).toBeUndefined();
  });

  it("asks the state and the Other text only where the line prints them", () => {
    expect(preparerStillOpen({ licenseType: "ctec" })).toEqual(["name", "ptin", "licenseNumber"]);
    expect(preparerStillOpen({ licenseType: "other" })).toEqual([
      "name",
      "ptin",
      "licenseNumber",
      "licenseTypeOther",
      "licenseState",
    ]);
    expect(preparerStillOpen({})).toEqual(["name", "ptin", "licenseType", "licenseNumber"]);
  });
});

describe("FTB 3596 lines 5a and 5b (face-part-i::b02: 'If No, go to question 6')", () => {
  it("are blank when line 5 is No, whatever is stated", () => {
    expect(inquiryLine({ informationAppearedIncorrect: false }, true)).toBeUndefined();
  });

  it("print the answer when line 5 is Yes", () => {
    expect(inquiryLine({ informationAppearedIncorrect: true }, true)).toBe("yes");
    expect(inquiryLine({ informationAppearedIncorrect: true }, false)).toBe("no");
  });

  it("are asked only when line 5 is Yes", () => {
    expect(answersAsked(FULL, {})).not.toContain("madeReasonableInquiries");
    const yes = { ...FULL, informationAppearedIncorrect: true };
    expect(answersStillOpen(yes, {})).toEqual(["madeReasonableInquiries", "documentedInquiries"]);
  });
});

describe("FTB 3596 line 6's list (ca-3596-inst-2025::sec::line-6::b01)", () => {
  it("has four lines", () => {
    expect(DOCUMENT_LINES).toBe(4);
    expect(documentLines([])).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("puts one document on each line, in order, and drops empty entries", () => {
    expect(documentLines(["A", " ", "B "])).toEqual(["A", "B", undefined, undefined]);
  });

  it("joins a fifth and later document on the fourth line, so none is left off", () => {
    expect(documentLines(["A", "B", "C", "D", "E", "F"])).toEqual(["A", "B", "C", "D; E; F"]);
  });

  it("asks for the list even when it is empty ('if any')", () => {
    const { documentsReliedOn: _, ...withoutList } = FULL;
    expect(answersStillOpen(withoutList, {})).toEqual(["documentsReliedOn"]);
    expect(answersStillOpen(FULL, {})).toEqual([]);
  });
});

describe("FTB 3596 line 8 (ca-3596-inst-2025::sec::line-8::b01)", () => {
  it("checks N/A with no self-employment income, whatever the preparer stated", () => {
    expect(selfEmploymentLine(false, true)).toBe(NOT_APPLICABLE);
    expect(selfEmploymentLine(false, undefined)).toBe(NOT_APPLICABLE);
  });

  it("prints the preparer's answer with self-employment income", () => {
    expect(selfEmploymentLine(true, true)).toBe("yes");
    expect(selfEmploymentLine(true, false)).toBe("no");
    expect(selfEmploymentLine(true, undefined)).toBeUndefined();
  });

  it("asks the answer only with self-employment income", () => {
    expect(answersStillOpen(FULL, { selfEmploymentReported: true })).toEqual([
      "askedSelfEmploymentQuestions",
    ]);
    expect(answersStillOpen(FULL, { selfEmploymentReported: false })).toEqual([]);
  });
});

describe("FTB 3596 lines 9b and 9c (ca-3596-inst-2025::sec::line-9a::b01, line-9c::b01)", () => {
  it("are skipped with no qualifying child", () => {
    expect(childResidencyLine(0, true)).toBeUndefined();
    expect(tiebreakerLine(0, true)).toBeUndefined();
    expect(answersStillOpen(FULL, { children: 0 })).toEqual([]);
  });

  it("wait while the children are not settled", () => {
    expect(childResidencyLine(undefined, true)).toBeUndefined();
    expect(tiebreakerLine(undefined, NOT_APPLICABLE)).toBeUndefined();
  });

  it("print the answers with a qualifying child; 9c takes N/A", () => {
    expect(childResidencyLine(2, false)).toBe("no");
    expect(tiebreakerLine(1, true)).toBe("yes");
    expect(tiebreakerLine(1, NOT_APPLICABLE)).toBe(NOT_APPLICABLE);
    expect(answersStillOpen(FULL, { children: 1 })).toEqual([
      "askedChildResidency",
      "explainedTiebreakerRules",
    ]);
  });
});

describe("FTB 3596 Yes and No", () => {
  it("never defaults an answer", () => {
    expect(yesNo(undefined)).toBeUndefined();
    expect(yesNo(true)).toBe("yes");
    expect(yesNo(false)).toBe("no");
  });

  it("asks every question of a return with every branch open, in form order", () => {
    expect(
      answersAsked(
        { informationAppearedIncorrect: true },
        { selfEmploymentReported: true, children: 1 },
      ),
    ).toEqual([
      "completedForm3514",
      "completedWorksheet",
      "satisfiedKnowledge",
      "informationAppearedIncorrect",
      "madeReasonableInquiries",
      "documentedInquiries",
      "satisfiedRecordRetention",
      "documentsReliedOn",
      "askedForSubstantiation",
      "askedSelfEmploymentQuestions",
      "eligibleForChildrenClaimed",
      "askedChildResidency",
      "explainedTiebreakerRules",
      "certifiesAnswers",
    ]);
  });
});
