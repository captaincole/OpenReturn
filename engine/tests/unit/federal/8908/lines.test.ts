/*
 * Form 8908's pure arithmetic (federal/8908/lines.ts). The instructions have
 * no worked example with numbers; each test names the rule it checks.
 */

import { describe, expect, it } from "vitest";
import type { EnergyEfficientHomeFactValue } from "../../../../src/facts/index.js";
import {
  CREDIT_ROWS,
  certificationsOnPartII,
  certifierRowsOf,
  creditOfHome,
  differentCertifiers,
  homesOnPartI,
  itemAnswersOf,
  line8Of,
  partIRows,
  rowOfHome,
  type HomeTerms,
} from "../../../../src/federal/8908/lines.js";

const single = (certification: HomeTerms["certification"]): HomeTerms => ({
  program: "residential_new_construction",
  certification,
});
const manufactured = (certification: HomeTerms["certification"]): HomeTerms => ({
  program: "manufactured_new_homes",
  certification,
});
const multi = (certification: HomeTerms["certification"], prevailingWage?: boolean): HomeTerms => ({
  program: "multifamily_new_construction",
  certification,
  prevailingWage,
});
const times = (count: number, home: HomeTerms) => Array.from({ length: count }, () => home);

const byLine = (homes: HomeTerms[]) =>
  Object.fromEntries(partIRows(homes).map((row) => [row.line, row]));

describe("the amount for each home (irs-8908-face-2025, lines 1b to 6b; instructions lines 1 to 6)", () => {
  it.each([
    ["1", single("energy_star"), 2500],
    ["1", manufactured("energy_star"), 2500],
    ["2", single("zero_energy_ready"), 5000],
    ["2", manufactured("zero_energy_ready"), 5000],
    ["3", multi("energy_star", true), 2500],
    ["4", multi("zero_energy_ready", true), 5000],
    ["5", multi("energy_star", false), 500],
    ["6", multi("zero_energy_ready", false), 1000],
  ])("line %s: %o is $%i", (line, home, amount) => {
    expect(rowOfHome(home)?.line).toBe(line);
    expect(creditOfHome(home)).toBe(amount);
  });

  it("a single-family home has no prevailing wage split: the answer does not move it", () => {
    expect(rowOfHome({ ...single("energy_star"), prevailingWage: true })?.line).toBe("1");
    expect(rowOfHome({ ...single("zero_energy_ready"), prevailingWage: false })?.line).toBe("2");
  });

  it("a multifamily home waits on its prevailing wage answer", () => {
    expect(rowOfHome(multi("energy_star"))).toBeUndefined();
    expect(creditOfHome(multi("zero_energy_ready"))).toBeUndefined();
  });

  it("every home of every program has exactly one row", () => {
    const homes = [
      single("energy_star"),
      single("zero_energy_ready"),
      multi("energy_star", true),
      multi("zero_energy_ready", true),
      multi("energy_star", false),
      multi("zero_energy_ready", false),
    ];
    expect(homes.map((home) => rowOfHome(home)?.line)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(CREDIT_ROWS).toHaveLength(6);
  });
});

describe("Part I lines a and b", () => {
  it("hand example 1: one Energy Star house and two zero energy ready houses", () => {
    const rows = byLine([single("energy_star"), ...times(2, single("zero_energy_ready"))]);
    expect(rows["1"]).toEqual({ line: "1", homes: 1, credit: 2500 });
    expect(rows["2"]).toEqual({ line: "2", homes: 2, credit: 10000 });
    expect(rows["3"]).toEqual({ line: "3" });
    expect(
      line8Of(
        partIRows([single("energy_star"), ...times(2, single("zero_energy_ready"))]),
        undefined,
      ),
    ).toBe(12500);
  });

  it("hand example 2: ten multifamily units on lines 3 to 6", () => {
    const homes = [
      ...times(4, multi("energy_star", true)),
      ...times(2, multi("zero_energy_ready", true)),
      ...times(3, multi("energy_star", false)),
      multi("zero_energy_ready", false),
    ];
    const rows = partIRows(homes);
    expect(rows.map((row) => row.credit)).toEqual([undefined, undefined, 10000, 10000, 1500, 1000]);
    expect(line8Of(rows, undefined)).toBe(22500);
    expect(homesOnPartI(rows)).toBe(10);
  });

  it("a line with no homes is blank, not 0", () => {
    const rows = partIRows([]);
    expect(rows.every((row) => row.homes === undefined && row.credit === undefined)).toBe(true);
    expect(line8Of(rows, undefined)).toBeUndefined();
  });

  it("line 8 adds line 7 to lines 1b to 6b, and with only line 7 it is line 7", () => {
    expect(line8Of(partIRows([multi("energy_star", false)]), 2000)).toBe(2500);
    expect(line8Of(partIRows([]), 7500)).toBe(7500);
  });

  it("line 8 equals the sum of its parts, and every b line is its a line times the row's amount", () => {
    const homes = [
      ...times(3, single("energy_star")),
      ...times(5, multi("zero_energy_ready", true)),
      ...times(7, multi("energy_star", false)),
    ];
    const rows = partIRows(homes);
    for (const row of rows) {
      const perHome = CREDIT_ROWS.find((each) => each.line === row.line)!.perHome;
      expect(row.credit ?? 0).toBe((row.homes ?? 0) * perHome);
    }
    expect(line8Of(rows, 100)).toBe(3 * 2500 + 5 * 5000 + 7 * 500 + 100);
  });
});

const home = (changes: Partial<EnergyEfficientHomeFactValue>) => ({
  address: { street: "1 Test Way", city: "Austin", state: "TX", zip: "78701" },
  substantiallyCompletedOn: "2025-05-01",
  acquiredOn: "2025-06-01",
  eligibleContractor: true,
  basisDuringConstruction: true,
  certifiedBeforeAcquisition: true,
  ...changes,
});

describe("items A to C (specific-instructions::b01)", () => {
  it("a home in a state, acquired in 2025, with every answer Yes, answers Yes to each item", () => {
    expect(itemAnswersOf(home({}))).toEqual({ A: true, B: true, C: true });
  });

  it("the District of Columbia is in the United States; a territory is not (qualified-new-energy-efficient-home::b01)", () => {
    expect(itemAnswersOf(home({ address: { ...home({}).address, state: "DC" } })).A).toBe(true);
    expect(itemAnswersOf(home({ address: { ...home({}).address, state: "PR" } })).A).toBe(false);
    expect(itemAnswersOf(home({ address: { ...home({}).address, state: "GU" } })).A).toBe(false);
  });

  it("a home acquired outside 2025 fails item B, the tax year edges included", () => {
    expect(itemAnswersOf(home({ acquiredOn: "2025-01-01" })).B).toBe(true);
    expect(itemAnswersOf(home({ acquiredOn: "2025-12-31" })).B).toBe(true);
    expect(itemAnswersOf(home({ acquiredOn: "2024-12-31" })).B).toBe(false);
    expect(itemAnswersOf(home({ acquiredOn: "2026-01-01" })).B).toBe(false);
  });

  it("a home acquired after June 30, 2026 is not a qualified home (what-s-new::b01)", () => {
    expect(itemAnswersOf(home({ acquiredOn: "2026-06-30" })).A).toBe(true);
    expect(itemAnswersOf(home({ acquiredOn: "2026-07-01" })).A).toBe(false);
  });

  it("each answer No is that item's No", () => {
    expect(itemAnswersOf(home({ eligibleContractor: false })).A).toBe(false);
    expect(itemAnswersOf(home({ basisDuringConstruction: false })).B).toBe(false);
    expect(itemAnswersOf(home({ certifiedBeforeAcquisition: false })).C).toBe(false);
  });

  it("8908-F4: a home must be substantially completed after August 8, 2005 (qualified-new-energy-efficient-home::b01)", () => {
    expect(itemAnswersOf(home({ substantiallyCompletedOn: "2005-08-08" })).A).toBe(false);
    expect(itemAnswersOf(home({ substantiallyCompletedOn: "2005-08-09" })).A).toBe(true);
  });
});

describe("Part II and items D and E (part-ii-certifier-information::b01)", () => {
  const rater = { name: "Rater One", state: "TX" };
  const other = { name: "Rater Two", state: "OK" };

  it("one row for each certifier, in the order recorded, with its homes and modified certifications", () => {
    const rows = certifierRowsOf([
      { certifier: rater },
      { certifier: other, certificationModified: true },
      { certifier: rater, certificationModified: true },
      { certifier: rater, certificationModified: false },
    ]);
    expect(rows).toEqual([
      { name: "Rater One", state: "TX", homes: 3, modified: 1 },
      { name: "Rater Two", state: "OK", homes: 1, modified: 1 },
    ]);
    expect(differentCertifiers(rows)).toBe(2);
    expect(certificationsOnPartII(rows)).toBe(4);
  });

  it("item D counts different names: one certifier in two states is two rows and one certifier", () => {
    const rows = certifierRowsOf([{ certifier: rater }, { certifier: { ...rater, state: "NM" } }]);
    expect(rows).toHaveLength(2);
    expect(differentCertifiers(rows)).toBe(1);
  });

  it("item E equals the sum of lines 1a to 6a", () => {
    const homes = [
      { ...single("energy_star"), certifier: rater },
      { ...multi("zero_energy_ready", false), certifier: other },
      { ...multi("zero_energy_ready", false), certifier: other },
    ];
    expect(certificationsOnPartII(certifierRowsOf(homes))).toBe(homesOnPartI(partIRows(homes)));
  });
});
