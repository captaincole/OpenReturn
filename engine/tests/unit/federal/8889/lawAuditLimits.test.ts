/*
 * Law-audit findings 8889-F3, F4, F5, F9 and F10 (docs/law-audit/fixes/8889.md):
 * who is an eligible individual, and the limit on line 3. Each test is the
 * finding's dollar example on the carlinya scenario (harness.ts).
 */

import { describe, expect, it } from "vitest";
import { CA_DEPENDENT_OF_ANOTHER_KEYS } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  FORM,
  SINGLE,
  SPOUSE_W2,
  TAXPAYER_W2,
  answer,
  born1985,
  evaluate,
  noCodeW,
  spouse,
  taxpayer,
  w2WithCodeW,
} from "./harness.js";

const LINE_3 = "0.line.3_annual_hsa_contribution_limit";
const LINE_13 = "0.line.13_hsa_deduction";
const born1985Taxpayer = answer("identity.dob", "04/04/1985", "identity");

describe("8889-F3: a change between family and self-only coverage in the year", () => {
  /* Family January to June, self-only July to December, eligible all year, under 55. */
  const run = (facts: TaxFactRow[]) =>
    evaluate(
      [
        ...noCodeW,
        born1985Taxpayer,
        answer(taxpayer.coverageMonths, 12),
        answer(taxpayer.familyCoverageMonths, 6),
        answer(taxpayer.ownContributions, 0),
        ...facts,
      ],
      [SINGLE],
    );

  it("line 1 family, self-only on December 1: the greater of $6,425 and $4,300", () => {
    const family = run([
      answer(taxpayer.coverageType, "family"),
      answer(taxpayer.decemberCoverageType, "self-only"),
    ]);
    expect(family.value(FORM, LINE_3)).toBe(6425);
  });

  it("line 1 self-only: the same $6,425", () => {
    expect(run([answer(taxpayer.coverageType, "self-only")]).value(FORM, LINE_3)).toBe(6425);
  });
});

describe("8889-F4: no deduction for a month enrolled in Medicare", () => {
  /* Self-only all year, 65 in June 2025, $5,300 contributed. */
  const run = (facts: TaxFactRow[]) =>
    evaluate(
      [
        ...noCodeW,
        answer("identity.dob", "06/20/1960", "identity"),
        answer(taxpayer.coverageType, "self-only"),
        answer(taxpayer.coverageMonths, 12),
        answer(taxpayer.ownContributions, 5300),
        ...facts,
      ],
      [SINGLE],
    );

  it("Medicare from July: line 3 is 6 × $5,300 ÷ 12 = $2,650, and so is line 13", () => {
    const medicare = run([answer(taxpayer.medicareMonths, 6)]);
    expect(medicare.value(FORM, LINE_3)).toBe(2650);
    expect(medicare.value(FORM, LINE_13)).toBe(2650);
    expect(medicare.missing()).not.toContain(taxpayer.eligibleOnDecember1);
  });

  it("65 or older with no answer: the Medicare months are asked and line 3 waits", () => {
    const open = run([]);
    expect(open.missing()).toContain(taxpayer.medicareMonths);
    expect(open.value(FORM, LINE_3)).toBeUndefined();
  });

  it("no Medicare month: line 3 is $5,300", () => {
    expect(run([answer(taxpayer.medicareMonths, 0)]).value(FORM, LINE_3)).toBe(5300);
  });

  it("under 65 all year: no new question", () => {
    const young = evaluate(
      [
        ...noCodeW,
        born1985Taxpayer,
        answer(taxpayer.coverageType, "self-only"),
        answer(taxpayer.coverageMonths, 12),
        answer(taxpayer.ownContributions, 4300),
      ],
      [SINGLE],
    );
    expect(young.missing()).toEqual([]);
    expect(young.value(FORM, LINE_3)).toBe(4300);
  });
});

describe("8889-F5: a person someone can claim as a dependent", () => {
  /* Self-only all year, $2,000 contributed, and a parent can claim the filer. */
  const run = evaluate(
    [
      ...noCodeW,
      answer("identity.dob", "04/04/2004", "identity"),
      answer(taxpayer.coverageType, "self-only"),
      answer(taxpayer.coverageMonths, 12),
      answer(taxpayer.ownContributions, 2000),
      answer(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer, true, "filing_status"),
    ],
    [SINGLE],
  );

  it("is not an eligible individual: line 3 and line 13 are $0", () => {
    expect(run.value(FORM, LINE_3)).toBe(0);
    expect(run.value(FORM, LINE_13)).toBe(0);
    expect(run.value("schedule-1", "1.line.13")).toBe(0);
  });
});

describe("8889-F9: own contributions alone file the form", () => {
  const run = evaluate(
    [...noCodeW, born1985Taxpayer, answer(taxpayer.ownContributions, 4300)],
    [SINGLE],
  );

  it("Form 8889 files and asks for the coverage", () => {
    expect(run.files(FORM)).toBe(true);
    expect(run.pending()).toContain(taxpayer.coverageType);
    expect(run.pending()).toContain(taxpayer.coverageMonths);
  });
});

describe("8889-F10: line 4 with no Archer MSA", () => {
  const run = evaluate(
    [
      ...noCodeW,
      born1985Taxpayer,
      answer(taxpayer.coverageType, "self-only"),
      answer(taxpayer.coverageMonths, 12),
      answer(taxpayer.ownContributions, 1000),
    ],
    [SINGLE],
  );

  it("is blank, not a gap, and line 5 is line 3", () => {
    expect(run.copies[0]["0.line.4_archer_msa_contributions"]).toBeUndefined();
    expect(run.value(FORM, "0.line.5_subtract_line4_from_line3")).toBe(4300);
  });
});

describe("a spouse whose own answers are missing", () => {
  /* The taxpayer self-only all year; the spouse has code W and no coverage answer yet. */
  const run = evaluate([
    ...born1985,
    w2WithCodeW(TAXPAYER_W2, 0),
    w2WithCodeW(SPOUSE_W2, 2000),
    answer(taxpayer.coverageType, "self-only"),
    answer(taxpayer.coverageMonths, 12),
    answer(taxpayer.ownContributions, 1000),
  ]);

  it("the taxpayer's line 3 waits: the spouse's family coverage would make it family", () => {
    expect(run.copies[0][LINE_3]).toBeUndefined();
    expect(run.missing()).toContain(spouse.coverageType);
  });
});
