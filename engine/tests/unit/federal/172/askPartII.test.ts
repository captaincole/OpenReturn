/*
 * When Form 172 asks Part II's answers (the farming loss carryback waiver and
 * the 2023 and 2024 return amounts): only while a farm loss can make an NOL.
 * The wages bound (wagesRuleOutNol) is a limit test; edarra (a farm loss and
 * a salary, line 1 +$91,250) and galina (a farm NOL) are the whole returns;
 * carrybackOf's guard makes Part II a gap when the bound misses an NOL.
 */

import { describe, expect, it } from "vitest";
import {
  makeCasualtyEventFactKey,
  NOL_KEYS,
  type CasualtyEventFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { carrybackOf, NOL_BOUND_GAP } from "../../../../src/federal/172/figures.js";
import type { Form172Figures } from "../../../../src/federal/172/filingInfo.js";
import { CAPITAL_LOSS_LIMIT, wagesRuleOutNol } from "../../../../src/federal/172/lines.js";
import type { Info } from "../../../../src/federal/172/reads.js";
import { nolRuledOut, resolve172Info } from "../../../../src/federal/172/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { edarraScenario as edarra } from "../../../scenarios/synthetic/edarra/index.js";
import { return2023, return2024 } from "../../../scenarios/synthetic/galina/facts.js";
import { galinaScenario as galina } from "../../../scenarios/synthetic/galina/index.js";

type Base = typeof galina;

function inputsOf(base: Base, facts: TaxFactRow[] = base.facts) {
  return makeResolverInputs({
    facts: facts.map((fact) => ({ key: fact.key, value: fact.value, category: fact.category })),
    decisions: base.decisions.map((row) => ({
      decisionKey: row.decisionKey,
      decision: row.decision,
    })),
  });
}

const without = (base: Base, key: string) => base.facts.filter((fact) => fact.key !== key);

const flood: CasualtyEventFactValue = {
  description: "Flood",
  federallyDeclaredDisaster: true,
  qualifiedDisasterLoss: false,
  properties: [],
};
const casualtyRow = (base: Base): TaxFactRow => ({
  ...base.facts[0]!,
  id: "f-casualty",
  category: "other",
  key: makeCasualtyEventFactKey("flood"),
  value: flood,
});

describe("the wages bound", () => {
  it("rules out an NOL when the wages are at least the losses and $3,000", () => {
    expect(wagesRuleOutNol(43000 + CAPITAL_LOSS_LIMIT, 43000)).toBe(true);
    expect(wagesRuleOutNol(420000, 388000)).toBe(true);
  });

  it("one dollar less, or no wages, keeps an NOL possible", () => {
    expect(wagesRuleOutNol(43000 + CAPITAL_LOSS_LIMIT - 1, 43000)).toBe(false);
    expect(wagesRuleOutNol(0, 1)).toBe(false);
  });
});

describe("the resolver asks Part II's answers only while an NOL can exist", () => {
  it("edarra: a farm loss below her salary asks nothing", () => {
    const facts = without(edarra, NOL_KEYS.waiveFarmingCarryback);
    const info = resolve172Info(inputsOf(edarra, facts));
    // The resolver does not file the form: its lines do (whoFilesByLines.ts).
    expect(info.mustFile?.["form-172"]?.value).toBe(false);
    expect(info.form172?.farmLoss).toBe(true);
    expect(info.form172?.nolRuledOut).toBe(true);
    expect(info.missingInputs?.["form-172"]).toEqual([]);
  });

  it("galina: a farm loss above her wages asks the waiver", () => {
    const info = resolve172Info(inputsOf(galina, without(galina, NOL_KEYS.waiveFarmingCarryback)));
    expect(info.form172?.nolRuledOut).toBe(false);
    expect(info.missingInputs?.["form-172"]).toEqual([NOL_KEYS.waiveFarmingCarryback]);
  });

  it("a casualty keeps the question open: it is a business deduction outside the bound", () => {
    const facts = [...without(edarra, NOL_KEYS.waiveFarmingCarryback), casualtyRow(edarra)];
    expect(nolRuledOut(inputsOf(edarra, facts))).toBe(false);
    expect(resolve172Info(inputsOf(edarra, facts)).missingInputs?.["form-172"]).toEqual([
      NOL_KEYS.waiveFarmingCarryback,
    ]);
  });
});

/*
 * A return the bound misses: $50,000 of wages, a $46,000 farm loss and $8,000
 * of business adjustments outside the bound (Schedule 1 line 14). AGI is
 * −$4,000; line 1 is −$19,750; line 9 adds back the $15,750 standard
 * deduction; line 24 is −$4,000, all of it farming loss.
 */
const MISSED: Record<string, unknown> = {
  "form-1040.line.11a": -4000,
  "form-1040.line.12e": 15750,
  "schedule-1.0.line.6": -46000,
  "schedule-1.1.line.14": 8000,
};

const figures = (changes: Partial<Form172Figures>): Form172Figures => ({
  farmLoss: true,
  farmKeys: [],
  nolRuledOut: false,
  passThroughOnReturn: false,
  businessCapitalNet: 0,
  ...changes,
});
const infoWith = (changes: Partial<Form172Figures>) =>
  ({ filingStatus: "single", form172: figures(changes) }) as Info;

describe("carrybackOf when the bound misses an NOL", () => {
  it("is the gap, not a wait with nothing asked", () => {
    const result = carrybackOf(MISSED, infoWith({ nolRuledOut: true }));
    expect(result).toMatchObject({ unsupported: true, reason: NOL_BOUND_GAP });
  });

  it("uses stated answers when they are there", () => {
    const stated = infoWith({
      nolRuledOut: true,
      waivesFarmingCarryback: false,
      carryback2023: return2023,
      carryback2024: return2024,
    });
    const result = carrybackOf(MISSED, stated);
    expect(result).toMatchObject({ secondPreceding: { line1: 4000 } });
  });

  it("waits for the waiver when the resolver asked it", () => {
    expect(carrybackOf(MISSED, infoWith({}))).toBeUndefined();
  });

  it("a waived carryback is none either way", () => {
    expect(carrybackOf(MISSED, infoWith({ nolRuledOut: true, waivesFarmingCarryback: true }))).toBe(
      "none",
    );
  });
});
