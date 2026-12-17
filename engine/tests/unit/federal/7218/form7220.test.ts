/*
 * The Form 7220 join of Form 7218 (federal/7218/form7220.ts, decision
 * 7218-1): a facility with line 7 Yes waits for a Form 7220 that covers it,
 * and its increased amount is a gap when that form is declined or names
 * another form on line 6. The abell scenario is the base: its biorefinery
 * answers line 7 Yes and states its Form 7220; its digester answers No.
 */

import { describe, expect, it } from "vitest";
import type { CleanFuelFacilityFactValue } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { rowCellKey } from "../../../../src/federal/7218/cells.js";
import { resolve7218Info } from "../../../../src/federal/7218/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { isGap, scenarioHarness } from "../../../helpers/scenarioHarness.js";
import {
  BIOREFINERY_KEY,
  BIOREFINERY_PWA_KEY,
  DIGESTER_KEY,
  biorefinery,
  biorefineryPwa,
} from "../../../scenarios/synthetic/abell/facts.js";
import { abellScenario as base } from "../../../scenarios/synthetic/abell/index.js";

const LINE_1 = "0.part2.1_amount_from_part3_line25h";
const LINE_3 = "0.part2.3_add_lines_1_and_2";
const LINE_25 = "1.part3.25_total_of_column_h";
const LINE_1Q = "2.part3.1q_form_7218_part_ii_col_e";

const { row, factsWith, decisionsWith, evaluate } = scenarioHarness(base, {
  filingId: "form-7218-7220-test",
});

const info = (facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) =>
  resolve7218Info(makeResolverInputs({ facts, decisions }));

const biorefineryCopy = (facts: TaxFactRow[], decisions?: AIDecisionRow[]) =>
  info(facts, decisions).form7218Copies?.find((copy) => copy.key === BIOREFINERY_KEY);

/* The abell facts with the biorefinery changed and its Form 7220 removed. */
const withoutForm7220 = (value: Partial<CleanFuelFacilityFactValue>) =>
  factsWith({ [BIOREFINERY_KEY]: { ...biorefinery, ...value }, [BIOREFINERY_PWA_KEY]: undefined });

describe("Form 7218 line 7 Yes and Form 7220", () => {
  it("with a covering Form 7220 the increased amount is figured", () => {
    const copy = biorefineryCopy(base.facts);
    expect(copy?.waiting).toBe(false);
    expect(copy?.cells[rowCellKey(1, "g")]).toBe("1.06");
    expect(typeof copy?.line3).toBe("number");
    expect(info(base.facts).missingInputs?.["form-7218"]).toEqual([]);
  });

  it("without one the facility waits, names the Form 7220 fact, and blanks the increased cells", () => {
    const facts = factsWith({ [BIOREFINERY_PWA_KEY]: undefined });
    const copy = biorefineryCopy(facts);
    expect(copy?.waiting).toBe(true);
    expect(info(facts).missingInputs?.["form-7218"]).toEqual([BIOREFINERY_PWA_KEY]);
    expect(copy?.cells[rowCellKey(1, "f")]).toBe(40_000);
    expect(copy?.cells[rowCellKey(1, "g")]).toBeUndefined();
    expect(copy?.cells[rowCellKey(1, "h")]).toBeUndefined();
    expect(copy?.cells[LINE_25]).toBeUndefined();
    expect(copy?.cells[LINE_3]).toBeUndefined();
    expect(evaluate(facts).missingOf("form-3800")).toContain(BIOREFINERY_PWA_KEY);
  });

  it("a Form 7220 that names the facility by creditFactKey under another key covers it", () => {
    const other = row("other", "pwa.facility.biorefinery", biorefineryPwa);
    const copy = biorefineryCopy(factsWith({ [BIOREFINERY_PWA_KEY]: undefined }, [other]));
    expect(copy?.waiting).toBe(false);
  });

  it("a declined Form 7220 makes columns (g) and (h), line 25, lines 1 and 3 and line 1q gaps", () => {
    const decisions = decisionsWith("decisions.scope.must_file_7220", false);
    const copy = biorefineryCopy(base.facts, decisions);
    for (const key of [rowCellKey(1, "g"), rowCellKey(1, "h"), LINE_25, LINE_1, LINE_3]) {
      expect(isGap(copy?.cells[key])).toBe(true);
    }
    expect(copy?.cells[rowCellKey(1, "f")]).toBe(40_000);
    expect(isGap(evaluate(base.facts, decisions).field("form-3800", LINE_1Q))).toBe(true);
  });

  it("a Form 7220 that checks another form on line 6 makes line 3 a gap", () => {
    const facts = factsWith({ [BIOREFINERY_PWA_KEY]: { ...biorefineryPwa, claimedOn: "7210" } });
    expect(isGap(biorefineryCopy(facts)?.line3)).toBe(true);
  });

  it("construction before January 29, 2023 still needs one (no BOC exception for section 45Z)", () => {
    const facts = withoutForm7220({
      constructionBegan: "2022-06-01",
      placedInService: "2024-05-01",
    });
    expect(info(facts).missingInputs?.["form-7218"]).toEqual([BIOREFINERY_PWA_KEY]);
  });

  it("line 7 No needs no Form 7220 and keeps the base amount", () => {
    const facts = withoutForm7220({ meetsWageAndApprenticeship: false });
    const copy = biorefineryCopy(facts);
    expect(copy?.waiting).toBe(false);
    expect(copy?.cells[rowCellKey(1, "g")]).toBe("0.21");
    expect(info(facts).missingInputs?.["form-7218"]).toEqual([]);
  });

  it("the digester (line 7 No) never waits for one", () => {
    const copies = info(factsWith({ [BIOREFINERY_PWA_KEY]: undefined })).form7218Copies ?? [];
    expect(copies.find((copy) => copy.key === DIGESTER_KEY)?.waiting).toBe(false);
  });

  it("a missing answer of the facility comes first", () => {
    const sales = biorefinery.sales.map((sale) => ({
      ...sale,
      gallonsProducedBeforeRegistration: undefined,
    }));
    const facts = withoutForm7220({ sales });
    expect(info(facts).missingInputs?.["form-7218"]).toEqual([BIOREFINERY_KEY]);
  });
});
