/*
 * IRA Deduction Worksheet line 8: "If you received income from a nonqualified
 * deferred compensation plan or nongovernmental section 457 plan that is
 * included in box 1 of your Form W-2 ... don't include that income on line 8 of
 * the worksheet. The income should be shown in (a) box 11 of your Form W-2, (b)
 * box 12 of your Form W-2 with code Z" (irs-1040-inst-2025::sec::use-the-ira-deduction-worksheet-to::b01,
 * ::b02; usc-26-2025::sec::s219::f-1: compensation "does not include any amount
 * received as deferred compensation").
 */

import { describe, expect, it } from "vitest";
import { makeW2FactKey, type W2FactValue } from "../../../../src/facts/index.js";
import { iraAnswers } from "../../../../src/federal/schedule-1/iraAnswers.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const inputs = (w2: Partial<W2FactValue>) =>
  makeResolverInputs({
    facts: [
      {
        key: makeW2FactKey("employer"),
        category: "wages",
        value: { owner: "taxpayer", employerName: "Employer", box2: 0, box1: 0, ...w2 },
      },
    ],
    decisions: [],
  });

describe("schedule-1-F2: IRA compensation leaves out W-2 box 12 code Z", () => {
  it("$5,000 in box 1, all of it code Z: no compensation", () => {
    const answers = iraAnswers(inputs({ box1: 5000, box12: [{ code: "Z", amount: 5000 }] }));
    expect(answers.iraWages).toBe(0);
  });
  it("box 1 less box 11 and code Z, plus code Q", () => {
    const answers = iraAnswers(
      inputs({
        box1: 60000,
        box11: 4000,
        box12: [
          { code: "Z", amount: 6000 },
          { code: "Q", amount: 1000 },
        ],
      }),
    );
    expect(answers.iraWages).toBe(51000);
  });
});
