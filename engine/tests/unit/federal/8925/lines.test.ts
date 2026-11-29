/*
 * Form 8925 lines. The form and its instructions (Rev. September 2017) publish
 * no example with numbers, so these are limit tests that need no source: each
 * line prints the stated answer, line 4a follows the count on line 4b, and an
 * answer that breaks the form's own words is a gap.
 */

import { describe, expect, it } from "vitest";
import type { EmployerOwnedLifeInsuranceFactValue } from "../../../../src/facts/index.js";
import {
  INSURED_OVER_EMPLOYEES,
  NOT_AN_AMOUNT,
  NOT_A_COUNT,
  WITHOUT_CONSENT_OVER_INSURED,
  form8925Lines,
} from "../../../../src/federal/8925/lines.js";

const answers = (
  overrides: Partial<EmployerOwnedLifeInsuranceFactValue> = {},
): EmployerOwnedLifeInsuranceFactValue => ({
  owner: "taxpayer",
  typeOfBusiness: "Machine shop",
  employeesAtYearEnd: 20,
  employeesInsured: 5,
  insuranceInForce: 1500000,
  employeesWithoutValidConsent: 0,
  ...overrides,
});

describe("Form 8925 lines print the stated answers", () => {
  it("lines 1 to 3 are the counts and the amount; every consent valid is Yes with 4b blank", () => {
    expect(form8925Lines(answers())).toEqual({
      line1: 20,
      line2: 5,
      line3: 1500000,
      line4aYes: true,
      line4b: undefined,
    });
  });

  it("an employee without a valid consent is No, and 4b is the count", () => {
    expect(form8925Lines(answers({ employeesWithoutValidConsent: 2 }))).toMatchObject({
      line4aYes: false,
      line4b: 2,
    });
  });

  it("no employee with a valid consent: 4b equals line 2", () => {
    expect(form8925Lines(answers({ employeesWithoutValidConsent: 5 }))).toMatchObject({
      line2: 5,
      line4aYes: false,
      line4b: 5,
    });
  });

  it("line 3 rounds to the nearest dollar", () => {
    expect(form8925Lines(answers({ insuranceInForce: 250000.49 }))).toMatchObject({
      line3: 250000,
    });
    expect(form8925Lines(answers({ insuranceInForce: 250000.5 }))).toMatchObject({
      line3: 250001,
    });
  });

  it("every employee insured: line 2 may equal line 1", () => {
    expect(form8925Lines(answers({ employeesInsured: 20 }))).toMatchObject({
      line1: 20,
      line2: 20,
    });
  });

  it("no employee insured at year end: lines 2 and 3 are 0 and line 4a is Yes", () => {
    expect(form8925Lines(answers({ employeesInsured: 0, insuranceInForce: 0 }))).toEqual({
      line1: 20,
      line2: 0,
      line3: 0,
      line4aYes: true,
      line4b: undefined,
    });
  });
});

describe("Form 8925 answers that break the form", () => {
  it("line 2 more than line 1", () => {
    expect(form8925Lines(answers({ employeesInsured: 21 }))).toBe(INSURED_OVER_EMPLOYEES);
  });

  it("line 4b more than line 2", () => {
    expect(form8925Lines(answers({ employeesWithoutValidConsent: 6 }))).toBe(
      WITHOUT_CONSENT_OVER_INSURED,
    );
  });

  it("a count that is not a whole number of 0 or more", () => {
    expect(form8925Lines(answers({ employeesAtYearEnd: 12.5 }))).toBe(NOT_A_COUNT);
    expect(form8925Lines(answers({ employeesInsured: -1 }))).toBe(NOT_A_COUNT);
    expect(form8925Lines(answers({ employeesWithoutValidConsent: Number.NaN }))).toBe(NOT_A_COUNT);
  });

  it("an amount of insurance below 0 or not a number", () => {
    expect(form8925Lines(answers({ insuranceInForce: -1 }))).toBe(NOT_AN_AMOUNT);
    expect(form8925Lines(answers({ insuranceInForce: Number.NaN }))).toBe(NOT_AN_AMOUNT);
  });
});
