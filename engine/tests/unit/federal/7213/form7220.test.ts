/*
 * Form 7213 Part II line 11 and its Form 7220 (federal/7213/form7220.ts): the
 * increased credit waits for a Form 7220 that covers the facility, is a gap
 * when that Form 7220 cannot count, and line 10 never needs one. The
 * synthetic dain scenario is the base: its station claims the increase and
 * its Form 7220 covers it.
 */

import { describe, expect, it } from "vitest";
import { MUST_FILE_7220_DECISION } from "../../../../src/facts/kinds/pwaVerification.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { PART_II_SECTION_2, PART_II_TOTAL } from "../../../../src/federal/7213/copies.js";
import { nuclearProductionSources } from "../../../../src/federal/7213/form3800.js";
import { resolve7213Info } from "../../../../src/federal/7213/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { scenarioHarness } from "../../../helpers/scenarioHarness.js";
import {
  ADVANCED_KEY,
  olderStation,
  STATION_KEY,
  STATION_PWA_KEY,
  stationPwa,
} from "../../../scenarios/synthetic/dain/facts.js";
import { dainScenario as base } from "../../../scenarios/synthetic/dain/index.js";

const { decision, factsWith } = scenarioHarness(base);

const LINE_10 = `${PART_II_SECTION_2}10_line3_minus_line9`;
const LINE_11 = `${PART_II_SECTION_2}11_increased_credit_amount`;

const isGap = (value: unknown) =>
  (value as { unsupported?: boolean } | undefined)?.unsupported === true;

const inputsOf = (facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) =>
  makeResolverInputs({ facts, decisions });

function stationOf(facts: TaxFactRow[], decisions?: AIDecisionRow[]) {
  const info = resolve7213Info(inputsOf(facts, decisions));
  const copy = (info.form7213Copies ?? []).find((each) => each.key === STATION_KEY);
  return { cells: copy!.cells, missing: info.missingInputs?.["form-7213"] ?? [] };
}

const withoutForm7220 = () => factsWith({ [STATION_PWA_KEY]: undefined });

describe("Form 7213 line 11 and Form 7220 (line-11::b01)", () => {
  it("computes the increased credit when a Form 7220 covers the facility", () => {
    const { cells, missing } = stationOf(base.facts);
    expect(cells[LINE_10]).toBe(9360);
    expect(cells[LINE_11]).toBe(46800);
    expect(cells[PART_II_TOTAL]).toBe(46800);
    expect(missing).toEqual([]);
  });

  it("waits with no Form 7220 and names the Form 7220 fact, not the facility", () => {
    const facts = withoutForm7220();
    const { cells, missing } = stationOf(facts);
    expect(cells[LINE_10]).toBe(9360);
    expect(cells[LINE_11]).toBeUndefined();
    expect(cells[PART_II_TOTAL]).toBeUndefined();
    expect(missing).toEqual([STATION_PWA_KEY]);
    const forCredit = nuclearProductionSources(inputsOf(facts));
    expect(forCredit.missing).toEqual([STATION_PWA_KEY]);
    expect(forCredit.sources.map((source) => source.credit.key)).toEqual([ADVANCED_KEY]);
  });

  it("a Form 7220 with no creditFactKey covers the facility by its key", () => {
    const facts = factsWith({ [STATION_PWA_KEY]: { ...stationPwa, creditFactKey: undefined } });
    expect(stationOf(facts).cells[LINE_11]).toBe(46800);
  });

  it("is a gap when the return declines Form 7220; line 10 stays", () => {
    const decisions = [...base.decisions, decision(MUST_FILE_7220_DECISION, false)];
    const { cells, missing } = stationOf(base.facts, decisions);
    expect(cells[LINE_10]).toBe(9360);
    expect(isGap(cells[LINE_11])).toBe(true);
    expect(isGap(cells[PART_II_TOTAL])).toBe(true);
    expect(missing).toEqual([]);
  });

  it("is a gap when the covering Form 7220 checks another form on line 6", () => {
    const facts = factsWith({ [STATION_PWA_KEY]: { ...stationPwa, claimedOn: "8835" } });
    const { cells } = stationOf(facts);
    expect(isGap(cells[LINE_11])).toBe(true);
    expect(String((cells[LINE_11] as { reason?: string }).reason)).toContain('"8835"');
  });

  it("line 11 without the increase (line 10) needs no Form 7220", () => {
    const facts = factsWith({
      [STATION_KEY]: { ...olderStation, credit: { ...olderStation.credit, prevailingWage: false } },
      [STATION_PWA_KEY]: undefined,
    });
    const { cells, missing } = stationOf(facts);
    expect(cells[LINE_11]).toBe(9360);
    expect(missing).toEqual([]);
  });

  it("has no exception: an old construction date still needs Form 7220 (45U(d))", () => {
    const facts = withoutForm7220();
    expect(olderStation.credit.placedInService < "2023-01-29").toBe(true);
    expect(stationOf(facts).missing).toEqual([STATION_PWA_KEY]);
  });

  it("a facility of a later date is the Part II gap, with no Form 7220 wait", () => {
    const facts = factsWith({
      [STATION_KEY]: {
        ...olderStation,
        credit: { ...olderStation.credit, placedInService: "2023-03-01" },
      },
      [STATION_PWA_KEY]: undefined,
    });
    const { cells, missing } = stationOf(facts);
    expect(isGap(cells[LINE_11])).toBe(true);
    expect(missing).toEqual([]);
  });
});
