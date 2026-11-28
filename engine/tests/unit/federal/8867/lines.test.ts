/*
 * Form 8867's pure rules (src/federal/8867/lines.ts): the skips and the N/A
 * boxes the return settles, and the answers each return asks for. The form
 * holds no amounts, and its instructions have no example with numbers; the
 * two examples they give (lines 3 and 4, and the two Forms 8867 of one
 * return) are named below where they apply.
 */

import { describe, expect, it } from "vitest";
import {
  DOCUMENTS_LINE_MAX_CHARACTERS,
  NOT_APPLICABLE,
  TAX_YEAR_DIGITS,
  answersAsked,
  answersStillOpen,
  claimsOnlyHoh,
  creditQuestionLine,
  ctcResidencyLine,
  documentsLine,
  eicChildLine,
  inquiryLine,
  partLine,
  preparerStillOpen,
  recertificationLine,
  scheduleCLine,
  tiebreakerLine,
  yesNo,
  yesNoOrNotApplicable,
  type Answers,
  type Claims,
  type ReturnContext,
} from "../../../../src/federal/8867/lines.js";
import { unsupported } from "../../../../src/types.js";

const GAP = unsupported("a gap on the credit's line");
const claims = (overrides: Partial<Claims>): Claims => ({
  eic: false,
  ctc: false,
  aotc: false,
  hoh: false,
  ...overrides,
});

describe("Form 8867 header and answers", () => {
  it("prints the tax year as its last two digits", () => {
    expect(TAX_YEAR_DIGITS).toBe("25");
  });

  it("maps a stated answer to its box and leaves an unstated one blank", () => {
    expect(yesNo(true)).toBe("yes");
    expect(yesNo(false)).toBe("no");
    expect(yesNo(undefined)).toBeUndefined();
    expect(yesNoOrNotApplicable(NOT_APPLICABLE)).toBe("na");
    expect(yesNoOrNotApplicable(false)).toBe("no");
  });
});

describe("Form 8867 head of household alone (irs-8867-inst-2025::sec::line-2::b01, ::line-7::b01)", () => {
  it("is true only with the HOH box and no credit box", () => {
    expect(claimsOnlyHoh(claims({ hoh: true }))).toBe(true);
    expect(claimsOnlyHoh(claims({ hoh: true, eic: true }))).toBe(false);
    expect(claimsOnlyHoh(claims({ ctc: true }))).toBe(false);
  });

  it("waits while a credit box waits, and carries a credit box's gap", () => {
    expect(claimsOnlyHoh(claims({ hoh: true, aotc: undefined }))).toBeUndefined();
    expect(claimsOnlyHoh(claims({ hoh: true, ctc: GAP }))).toBe(GAP);
    // A checked credit settles it, whatever the other boxes do.
    expect(claimsOnlyHoh(claims({ hoh: true, ctc: GAP, eic: true }))).toBe(false);
  });

  it("checks N/A on lines 2 and 7, and else prints the preparer's answer", () => {
    expect(creditQuestionLine(true, undefined)).toBe("na");
    expect(creditQuestionLine(true, false)).toBe("na");
    expect(creditQuestionLine(false, true)).toBe("yes");
    expect(creditQuestionLine(false, undefined)).toBeUndefined();
    expect(creditQuestionLine(GAP, true)).toBe(GAP);
  });
});

describe("Form 8867 lines 4a and 4b (irs-8867-face-2025::sec::face-part-i::b02)", () => {
  it("lines 3 and 4, Example 1: inconsistent information makes line 4 Yes, and 4a and 4b print", () => {
    const answers: Answers = { informationAppearedIncorrect: true };
    expect(inquiryLine(answers, true)).toBe("yes");
    expect(inquiryLine(answers, false)).toBe("no");
  });

  it("are skipped when line 4 is No, whatever is stated", () => {
    expect(inquiryLine({ informationAppearedIncorrect: false }, true)).toBeUndefined();
  });
});

describe("Form 8867 line 5's list (irs-8867-inst-2025::sec::line-5::b01)", () => {
  it("lists each document once, in order, and is blank with none", () => {
    expect(documentsLine([" School records ", "", "Form 1098-T"])).toBe(
      "School records; Form 1098-T",
    );
    expect(documentsLine([])).toBeUndefined();
  });

  it("is a gap when the list is longer than the box's five printed lines", () => {
    // 18 of these are 655 characters, and the box shows the first 15; 12 are 433 and fit in four lines.
    const documents = Array.from(
      { length: 18 },
      (_, i) => `Form 1098-T number ${i + 1} for a student`,
    );
    const text = documents.join("; ");
    expect(text.length).toBeGreaterThan(DOCUMENTS_LINE_MAX_CHARACTERS);
    expect(documentsLine(documents)).toEqual(
      unsupported(
        `Line 5's list of documents is ${text.length} characters, more than the ${DOCUMENTS_LINE_MAX_CHARACTERS} that fit in the space provided; the engine attaches no continuation statement.`,
      ),
    );
    expect(documentsLine(documents.slice(0, 12))).toBe(documents.slice(0, 12).join("; "));
  });
});

describe("Form 8867 line 7a (irs-8867-face-2025::sec::face-part-i::b03)", () => {
  it("is skipped with no earlier denial", () => {
    expect(recertificationLine(false, false, false)).toBeUndefined();
  });

  it("is Yes when the return attaches Form 8862, and N/A when it needs none", () => {
    expect(recertificationLine(false, true, true)).toBe("yes");
    expect(recertificationLine(false, true, false)).toBe("na");
  });

  it("waits with Form 8862's boxes and carries their gap", () => {
    expect(recertificationLine(false, true, undefined)).toBeUndefined();
    expect(recertificationLine(false, true, GAP)).toBe(GAP);
  });

  it("is N/A for head of household alone with a denial, and skipped with none", () => {
    expect(recertificationLine(true, true, false)).toBe("na");
    // Line 7 is N/A, but the face's arrow sends a return with no denial to question 8.
    expect(recertificationLine(true, false, false)).toBeUndefined();
  });
});

describe("Form 8867 line 8 (irs-8867-inst-2025::sec::line-8::b01)", () => {
  it("is N/A with no Schedule C, and the preparer's answer with one", () => {
    expect(scheduleCLine(false, true)).toBe("na");
    expect(scheduleCLine(true, false)).toBe("no");
    expect(scheduleCLine(true, undefined)).toBeUndefined();
  });
});

describe("Form 8867 Parts II to V (irs-8867-face-2025::sec::face-part-ii::b01)", () => {
  it("prints a part only when its benefit's box is checked", () => {
    expect(partLine(true, () => "yes")).toBe("yes");
    expect(partLine(false, () => "yes")).toBeUndefined();
    expect(partLine(undefined, () => "yes")).toBeUndefined();
    expect(partLine(GAP, () => "yes")).toBe(GAP);
  });

  it("skips lines 9b and 9c with no EIC qualifying child (line-9a::b01)", () => {
    expect(eicChildLine(0, true)).toBeUndefined();
    expect(tiebreakerLine(0, true)).toBeUndefined();
    expect(eicChildLine(undefined, true)).toBeUndefined();
    expect(eicChildLine(2, true)).toBe("yes");
    expect(tiebreakerLine(1, NOT_APPLICABLE)).toBe("na");
  });

  it("checks line 11's N/A when no child is claimed for the child tax credit", () => {
    expect(ctcResidencyLine(0, true)).toBe("na");
    expect(ctcResidencyLine(1, false)).toBe("no");
    expect(ctcResidencyLine(undefined, true)).toBeUndefined();
  });
});

const EVERY_BENEFIT: ReturnContext = {
  creditPossible: true,
  eicPossible: true,
  eicChildren: 2,
  ctcPossible: true,
  ctcChildren: 1,
  aotcPossible: true,
  hoh: true,
  scheduleC: true,
};

describe("Form 8867 asks only the questions this return reaches", () => {
  it("asks every question of a return with every benefit, line 4 Yes and a Schedule C", () => {
    const asked = answersAsked({ informationAppearedIncorrect: true }, EVERY_BENEFIT);
    expect(asked).toHaveLength(20);
    expect(asked[0]).toBe("usedTaxYearInformation");
    expect(asked.at(-1)).toBe("certifiesAnswers");
  });

  it("asks Part I, line 14 and line 15 only for head of household alone", () => {
    const hohOnly: ReturnContext = {
      creditPossible: false,
      eicPossible: false,
      ctcPossible: false,
      aotcPossible: false,
      hoh: true,
      scheduleC: false,
    };
    expect(answersAsked({ informationAppearedIncorrect: false }, hohOnly)).toEqual([
      "usedTaxYearInformation",
      "satisfiedKnowledge",
      "informationAppearedIncorrect",
      "satisfiedRecordRetention",
      "documentsReliedOn",
      "askedForSubstantiation",
      "hohEligibilityDetermined",
      "certifiesAnswers",
    ]);
  });

  it("does not ask lines 9b, 9c and 11 while the children wait, nor with none", () => {
    const waiting = { ...EVERY_BENEFIT, eicChildren: undefined, ctcChildren: undefined };
    const asked = answersAsked({}, waiting);
    expect(asked).not.toContain("askedChildResidency");
    expect(asked).not.toContain("explainedEicTiebreakerRules");
    expect(asked).not.toContain("explainedCtcResidencyRule");
    expect(answersAsked({}, { ...EVERY_BENEFIT, ctcChildren: 0 })).not.toContain(
      "explainedCtcResidencyRule",
    );
  });

  it("lists the asked answers not stated yet, and an empty list of documents counts as stated", () => {
    const open = answersStillOpen(
      { usedTaxYearInformation: true, documentsReliedOn: [] },
      { ...EVERY_BENEFIT, scheduleC: false },
    );
    expect(open).not.toContain("usedTaxYearInformation");
    expect(open).not.toContain("documentsReliedOn");
    expect(open).toContain("certifiesAnswers");
  });

  it("asks the preparer's name and PTIN until both are stated", () => {
    expect(preparerStillOpen(undefined)).toEqual(["name", "ptin"]);
    expect(preparerStillOpen({ name: "A. Preparer" })).toEqual(["ptin"]);
    expect(preparerStillOpen({ name: "A. Preparer", ptin: "P00000001" })).toEqual([]);
  });
});
