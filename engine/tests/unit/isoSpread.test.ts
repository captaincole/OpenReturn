/*
 * The incentive stock option spread: from the Forms 3921, else the stated amount.
 * The $10,000 limit on a stated spread is a product rule (a large amount needs
 * its document); the spread on a form is box 4 less box 3, times box 5
 * (irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01).
 */

import { describe, expect, it } from "vitest";
import {
  AMT_KEYS,
  makeIsoExerciseFactKey,
  makeIsoExerciseTermsKey,
  type IsoExerciseFactValue,
  type IsoExerciseTerms,
} from "../../src/facts/index.js";
import { resolveIsoSpread } from "../../src/isoSpread.js";
import { makeResolverInputs } from "../../src/resolverInputs.js";

const exercise = (date: string, shares: number): IsoExerciseFactValue => ({
  employerName: "Employers Name",
  box1: "03/15/2021",
  box2: date,
  box3: 20,
  box4: 75,
  box5: shares,
});
const form = (isoDate: string, value: IsoExerciseFactValue) => ({
  key: makeIsoExerciseFactKey("employers-name", isoDate),
  category: "other",
  value,
});
const stated = (value: number) => ({ key: AMT_KEYS.isoExerciseSpread, category: "other", value });
const held = (value: boolean) => ({
  key: AMT_KEYS.isoSharesHeldAtYearEnd,
  category: "other",
  value,
});
const vestedNothingPaid = (value: boolean) => ({
  key: AMT_KEYS.isoVestedNothingPaid,
  category: "other",
  value,
});
const resolve = (facts: Array<{ key: string; category: string; value: unknown }>) =>
  resolveIsoSpread(makeResolverInputs({ facts, decisions: [] }));

describe("resolveIsoSpread", () => {
  it("asks for the spread when nothing is on record", () => {
    expect(resolve([])).toEqual({
      spread: undefined,
      hasExercise: false,
      soldInYear: false,
      missing: [AMT_KEYS.isoExerciseSpread],
    });
  });

  it("takes a stated spread of $10,000 with no form", () => {
    const iso = resolve([stated(10_000)]);
    expect(iso.spread).toBe(10_000);
    expect(iso.missing).toEqual([]);
  });

  it("uses a stated spread above $10,000 and waits for the Form 3921", () => {
    const iso = resolve([stated(10_001)]);
    expect(iso.spread).toBe(10_001);
    expect(iso.missing).toEqual([AMT_KEYS.isoForm3921]);
  });

  it("asks whether the shares were held when a form is on file", () => {
    const iso = resolve([form("2025-06-16", exercise("06/16/2025", 5000))]);
    expect(iso.spread).toBeUndefined();
    expect(iso.hasExercise).toBe(true);
    expect(iso.missing).toEqual([AMT_KEYS.isoSharesHeldAtYearEnd]);
  });

  it("adds the spread of each form, and the forms replace a stated spread", () => {
    const iso = resolve([
      stated(300_000),
      form("2025-06-16", exercise("06/16/2025", 5000)),
      form("2025-09-02", exercise("09/02/2025", 100)),
      held(true),
      vestedNothingPaid(true),
    ]);
    expect(iso.spread).toBe(275_000 + 5_500);
    expect(iso.missing).toEqual([]);
  });

  it("does not handle shares sold in the year of exercise", () => {
    const iso = resolve([form("2025-06-16", exercise("06/16/2025", 5000)), held(false)]);
    expect(iso.spread).toBeUndefined();
    expect(iso.soldInYear).toBe(true);
    expect(iso.missing).toEqual([]);
  });
});

/*
 * Law audit 6251-F7: line 2i is the value "when your rights in the acquired
 * stock first become transferable or when these rights are no longer subject
 * to a substantial risk of forfeiture" less "The amount you paid for the
 * stock, including any amount you paid for the ISO"
 * (irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01).
 */
describe("resolveIsoSpread: vesting and the price of the option", () => {
  const early = { ...exercise("02/03/2025", 1000), box3: 10, box4: 25 };
  const onFile = form("2025-02-03", early);
  const terms = (value: IsoExerciseTerms) => ({
    key: makeIsoExerciseTermsKey(onFile.key),
    category: "other",
    value,
  });

  it("asks one question for the common case once the shares are held", () => {
    expect(resolve([onFile, held(true)])).toMatchObject({
      spread: undefined,
      missing: [AMT_KEYS.isoVestedNothingPaid],
    });
    expect(resolve([onFile, held(true), vestedNothingPaid(true)]).spread).toBe(15000);
  });

  it("the audit's case: 1,000 shares exercised early and still unvested at year end: no 2025 amount", () => {
    const base = [onFile, held(true), vestedNothingPaid(false)];
    expect(resolve(base).missing).toEqual([makeIsoExerciseTermsKey(onFile.key)]);
    expect(resolve([...base, terms({ vesting: "after_year" })]).spread).toBe(0);
  });

  it("vested later in 2025 at $30: the value on that date less the price", () => {
    const facts = [onFile, held(true), vestedNothingPaid(false)];
    const vested = terms({ vesting: "in_year", fmvPerShareWhenVested: 30 });
    expect(resolve([...facts, vested]).spread).toBe(20000);
    expect(resolve([...facts, terms({ vesting: "in_year" })]).missing).toEqual([
      makeIsoExerciseTermsKey(onFile.key),
    ]);
  });

  it("vested at exercise, $2,000 paid for the options: it comes off", () => {
    const facts = [onFile, held(true), vestedNothingPaid(false)];
    expect(resolve([...facts, terms({ vesting: "at_exercise", optionCost: 2000 })]).spread).toBe(
      13000,
    );
  });
});
