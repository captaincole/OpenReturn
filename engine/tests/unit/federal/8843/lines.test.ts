/*
 * Form 8843 pure rules: the substantial presence test, the teacher and student
 * limits (lines 8 and 12) and the return the form goes with. Each published
 * example is named by its source.
 */

import { describe, expect, it } from "vitest";
import {
  countedDays,
  line12Yes,
  line4b,
  line8Yes,
  medicalMaxExcludedDays,
  residency2025,
  studentMayExclude,
  substantialPresence,
  teacherMayExclude,
  weightedDays,
  type DaysOfPresence,
} from "../../../../src/federal/8843/lines.js";

const days = (counted2025: number, counted2024: number, counted2023: number): DaysOfPresence => ({
  daysPresent2025: counted2025,
  daysPresent2024: counted2024,
  daysPresent2023: counted2023,
  daysExcluded2025: 0,
  otherDaysNotCounted2025: 0,
  daysNotCounted2024: 0,
  daysNotCounted2023: 0,
});

describe("substantial presence test", () => {
  it("Pub. 519, substantial presence test example: 120 days in each year is 180 days, not a resident", () => {
    const presence = substantialPresence(days(120, 120, 120));
    expect(weightedDays(presence)).toBe(180);
    expect(presence.met).toBe(false);
  });

  it("leaves out the line 4b days and the other days the test does not count", () => {
    const presence = substantialPresence({
      ...days(358, 352, 361),
      daysExcluded2025: 214,
      otherDaysNotCounted2025: 4,
      daysNotCounted2024: 52,
      daysNotCounted2023: 1,
    });
    expect([presence.counted2025, presence.counted2024, presence.counted2023]).toEqual([
      140, 300, 360,
    ]);
    expect(weightedDays(presence)).toBe(140 + 100 + 60);
    expect(presence.met).toBe(true);
  });

  it("needs at least 31 days in 2025, whatever the earlier years hold", () => {
    expect(substantialPresence(days(30, 365, 365)).met).toBe(false);
    expect(substantialPresence(days(31, 365, 365)).met).toBe(true);
  });

  it("meets the test at exactly 183 weighted days, a third of a day short does not", () => {
    expect(substantialPresence(days(122, 183, 0)).met).toBe(true);
    expect(substantialPresence(days(122, 182, 0)).met).toBe(false);
    expect(substantialPresence(days(180, 0, 18)).met).toBe(true);
    expect(substantialPresence(days(180, 0, 17)).met).toBe(false);
  });

  it("a year never counts fewer than 0 days", () => {
    expect(countedDays(10, 25)).toBe(0);
    expect(countedDays(200, 25)).toBe(175);
  });
});

describe("line 8 and the teacher or trainee limit", () => {
  it("Pub. 519, Carla: exempt as a teacher the 2 years before, no foreign pay, is not exempt", () => {
    const years = [2023, 2024];
    expect(line8Yes(years)).toBe(true);
    expect(teacherMayExclude(years, false)).toBe(false);
  });

  it("Pub. 519, Carla: with foreign pay in those 2 years, she is exempt", () => {
    expect(teacherMayExclude([2023, 2024], true)).toBe(true);
  });

  it("Regulations 301.7701(b)-3(b)(7)(v), Example 1: an exempt student the past 3 years cannot be an exempt teacher", () => {
    expect(teacherMayExclude([2022, 2023, 2024], false)).toBe(false);
  });

  it("Regulations, Examples 2 and 3: 2 years as a teacher, foreign pay only in 2025 no; foreign pay throughout yes", () => {
    expect(teacherMayExclude([2023, 2024], false)).toBe(false);
    expect(teacherMayExclude([2023, 2024], true)).toBe(true);
  });

  it("Regulations, Example 4: arriving in December of the second year before still counts that year", () => {
    expect(line8Yes([2023, 2024])).toBe(true);
    expect(teacherMayExclude([2023, 2024], false)).toBe(false);
  });

  it("one exempt year of the six is No, and the teacher may exclude with no other answer", () => {
    expect(line8Yes([2024])).toBe(false);
    expect(teacherMayExclude([2024], undefined)).toBe(true);
  });

  it("the Exception stops at 3 of the 6 years: 4 years never qualify", () => {
    expect(teacherMayExclude([2021, 2022, 2023], true)).toBe(true);
    expect(teacherMayExclude([2020, 2021, 2022, 2023], true)).toBe(false);
  });

  it("only 2019 to 2024 count for line 8; a year listed twice counts once", () => {
    expect(line8Yes([2017, 2018, 2024])).toBe(false);
    expect(line8Yes([2024, 2024])).toBe(false);
    expect(line8Yes([2025, 2024])).toBe(false);
  });

  it("waits for the Exception answer only when line 8 is Yes and the years allow it", () => {
    expect(teacherMayExclude([2023, 2024], undefined)).toBeUndefined();
  });
});

describe("line 12 and the student limit", () => {
  it("4 earlier years and 2025 make 5: No, and the student may exclude", () => {
    expect(line12Yes([2021, 2022, 2023, 2024])).toBe(false);
    expect(studentMayExclude([2021, 2022, 2023, 2024], undefined)).toBe(true);
  });

  it("DECISION 8843-1: 5 earlier years make 2025 the 6th, so Yes", () => {
    const years = [2020, 2021, 2022, 2023, 2024];
    expect(line12Yes(years)).toBe(true);
    expect(studentMayExclude(years, undefined)).toBeUndefined();
    expect(studentMayExclude(years, false)).toBe(false);
    expect(studentMayExclude(years, true)).toBe(true);
  });

  it("counts every earlier year, also those before 2019", () => {
    expect(line12Yes([2016, 2017, 2018, 2023, 2024])).toBe(true);
  });

  it("26 CFR 301.7701(b)-3(b)(7)(iv): pre-1985 exempt years do not count toward the 5-year limit", () => {
    const pre1985 = [1982, 1983, 1984, 2023, 2024];
    expect(line12Yes(pre1985)).toBe(false);
    expect(studentMayExclude(pre1985, undefined)).toBe(true);
    expect(line12Yes([1985, 2021, 2022, 2023, 2024])).toBe(true);
  });
});

describe("line 4b and the return the form goes with", () => {
  it("prints the claimed days, or 0 when a limit stops the exclusion", () => {
    expect(line4b(214, true)).toBe(214);
    expect(line4b(214, false)).toBe(0);
  });

  it("not met: a nonresident alien for 2025", () => {
    expect(residency2025(false, true, false)).toBe("nonresident");
    expect(residency2025(false, undefined, false)).toBe("nonresident");
  });

  it("met with residency in 2024: a resident all year, unless residency ends in 2025", () => {
    expect(residency2025(true, true, false)).toBe("resident_all_year");
    expect(residency2025(true, true, true)).toBe("dual_status");
  });

  it("met with no residency in 2024: the residency starting date decides; the 2024 answer is needed first", () => {
    expect(residency2025(true, false, false, false)).toBe("dual_status");
    expect(residency2025(true, false, false, true)).toBe("resident_all_year");
    expect(residency2025(true, false, false)).toBeUndefined();
    expect(residency2025(true, false, true)).toBe("dual_status");
    expect(residency2025(true, undefined, false)).toBeUndefined();
  });
});

describe("medical condition departure window", () => {
  it("counts 2025 days in (intendedDepartureDate, actualDepartureDate]", () => {
    expect(medicalMaxExcludedDays("2025-04-05", "2025-05-20")).toBe(45);
    expect(medicalMaxExcludedDays("2025-05-31", "2025-05-31")).toBe(0);
    expect(medicalMaxExcludedDays("2025-06-01", "2025-05-31")).toBe(0);
    expect(medicalMaxExcludedDays("2024-12-20", "2025-01-10")).toBe(10);
    expect(medicalMaxExcludedDays("2025-12-01", "2026-01-15")).toBe(30);
    expect(medicalMaxExcludedDays("2024-12-20", "2026-01-10")).toBe(365);
    expect(medicalMaxExcludedDays("2024-05-01", "2024-06-01")).toBe(0);
    expect(medicalMaxExcludedDays("2026-01-05", "2026-01-20")).toBe(0);
  });
});
