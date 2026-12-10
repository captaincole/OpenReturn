/*
 * The sale of a main home (law audit schedule-d-F6): a Form 8949 row from the
 * sale fact that names its Form 1099-S, with the section 121 exclusion as code
 * H. The base is the daerid couple: a $546,600 gain, $98,400 of selling
 * expenses not on the Form 1099-S, a joint return.
 */

import { describe, expect, it } from "vitest";
import { BASE_FORM, LINE_16, ROW, SALE_KEY, homeSale, run } from "./homeSaleHelpers.js";

describe("schedule-d-F6: a main home sale, the simple rule", () => {
  it("a joint return excludes $500,000: codes EH, (g) -598,400, (h) 46,600", () => {
    const joint = run({});
    expect(joint.value("form-8949", ROW.code)).toBe("EH");
    expect(joint.value("form-8949", ROW.amount)).toBe(-598400);
    expect(joint.value("form-8949", ROW.gain)).toBe(46600);
    expect(joint.value("schedule-d", LINE_16)).toBe(46600);
    expect(joint.value("form-1040", "line.7a")).toBe(46600);
  });

  /* The excluded gain is not net investment income (irs-8960-inst-2025::sec::line-4b-adjustment-for-net-income-or-loss::b03). */
  it("Form 8960 line 5a takes only the taxable gain", () => {
    expect(run({}).value("form-8960", "0.line.5a")).toBe(46600);
  });

  it("a single return excludes $250,000: (h) 296,600", () => {
    const single = run({ status: "single" });
    expect(single.value("form-8949", ROW.amount)).toBe(-348400);
    expect(single.value("form-8949", ROW.gain)).toBe(296600);
  });

  /* usc-26-2025::sec::s121::b-2: the sum of each spouse's own limit. */
  it("a joint return where the spouse did not live there 2 years excludes $250,000", () => {
    const sale = homeSale({ spouseUseTestMet: false, claimsPartialExclusion: false });
    expect(run({ sale }).value("form-8949", ROW.gain)).toBe(296600);
  });

  it("a gain the exclusion covers is code EH with (h) -0-, and nothing reaches line 7a", () => {
    const sale = homeSale({}, { basis: 1100000 });
    const covered = run({ sale });
    expect(covered.value("form-8949", ROW.code)).toBe("EH");
    expect(covered.value("form-8949", ROW.amount)).toBe(-420000);
    expect(covered.value("form-8949", ROW.gain)).toBe(0);
    expect(covered.value("schedule-d", LINE_16)).toBe(0);
  });

  /* irs-1040sd-inst-2025::sec::capital-assets-held-for::b02, b03: code L, (g) is (e) minus (d). */
  it("a loss with a Form 1099-S is reported, codes EL, (h) -0-", () => {
    const sale = homeSale({}, { basis: 1600000 });
    const loss = run({ sale });
    expect(loss.value("form-8949", ROW.code)).toBe("EL");
    expect(loss.value("form-8949", ROW.amount)).toBe(80000);
    expect(loss.value("form-8949", ROW.gain)).toBe(0);
  });

  /* irs-1040sd-inst-2025::sec::sale-of-your-home::b01: no Form 1099-S and all of the gain excluded. */
  it("no Form 1099-S and the whole gain excluded: nothing is reported", () => {
    const sale = homeSale({}, { form1099SKey: undefined, grossProceeds: 1520000, basis: 1100000 });
    const none = run({ sale, form: undefined });
    expect(none.files("form-8949")).toBe(false);
    expect(none.value("form-1040", "line.7a")).toBeUndefined();
  });

  /* irs-8949-inst-2025::sec::part-ii::b17: with no form, (d) is the net proceeds and code E is not used. */
  it("no Form 1099-S and a taxable part: (d) net of expenses, code H only", () => {
    const sale = homeSale({}, { form1099SKey: undefined, grossProceeds: 1520000 });
    const noForm = run({ sale, form: undefined });
    expect(noForm.value("form-8949", ROW.proceeds)).toBe(1421600);
    expect(noForm.value("form-8949", ROW.code)).toBe("H");
    expect(noForm.value("form-8949", ROW.gain)).toBe(46600);
  });

  /* usc-26-2025::sec::s121::f */
  it("an election to report the gain leaves no code H", () => {
    const elected = run({ sale: homeSale({ electsToReportGain: true }) });
    expect(elected.value("form-8949", ROW.code)).toBe("E");
    expect(elected.value("form-8949", ROW.gain)).toBe(546600);
  });
});

describe("schedule-d-F6: the Form 1099-S link and the answers a sale waits for", () => {
  it("a Form 1099-S that the sale names asks for nothing", () => {
    expect(run({}).pendingFacts).not.toContain(SALE_KEY);
  });

  it("a Form 1099-S that no sale names asks for the sale, and line 16 waits", () => {
    const unnamed = run({ sale: undefined });
    expect(unnamed.files("schedule-d")).toBe(true);
    expect(unnamed.pendingFacts).toContain(SALE_KEY);
    expect(unnamed.value("schedule-d", LINE_16)).toBeUndefined();
    expect(unnamed.gapOf("schedule-d", LINE_16)).toBeUndefined();
  });

  it("a joint return waits for the spouse's answers", () => {
    const sale = homeSale({ spouseUseTestMet: undefined });
    const waits = run({ sale });
    expect(waits.pendingFacts).toContain(SALE_KEY);
    expect(waits.value("schedule-d", LINE_16)).toBeUndefined();
    expect(run({ sale, status: "single" }).pendingFacts).not.toContain(SALE_KEY);
  });

  it("a test not met waits for the partial exclusion answer", () => {
    const sale = homeSale({ useTestMet: false });
    expect(run({ sale }).pendingFacts).toContain(SALE_KEY);
    const answered = run({ sale: homeSale({ useTestMet: false, claimsPartialExclusion: false }) });
    expect(answered.value("form-8949", ROW.gain)).toBe(296600);
  });

  it("no test met and no partial exclusion: the whole gain is taxed, code E alone", () => {
    const sale = homeSale({
      ownershipTestMet: false,
      claimsPartialExclusion: false,
    });
    const taxed = run({ sale });
    expect(taxed.value("form-8949", ROW.code)).toBe("E");
    expect(taxed.value("form-8949", ROW.gain)).toBe(546600);
  });

  /* irs-8949-inst-2025::sec::part-ii::b18: box 4 checked, the correct proceeds go in (d). */
  it("a Form 1099-S with box 4 checked waits for the proceeds, then reports them", () => {
    const form = { ...BASE_FORM, box4: true };
    expect(run({ form }).pendingFacts).toContain(SALE_KEY);
    const stated = run({ form, sale: homeSale({}, { grossProceeds: 1540000 }) });
    expect(stated.value("form-8949", ROW.proceeds)).toBe(1540000);
    expect(stated.value("form-8949", ROW.gain)).toBe(66600);
  });
});
