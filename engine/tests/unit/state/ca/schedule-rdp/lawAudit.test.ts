/*
 * The law audit findings of Schedule RDP (docs/law-audit/fixes/schedule-rdp.md),
 * each on a whole return built from the synthetic annoura scenario.
 */

import { describe, expect, it } from "vitest";
import {
  CA_FILING_STATUS_KEY,
  COMMUNITY_PROPERTY_KEYS,
  FEDERAL_RETURN_KEYS,
  makeCommunityPropertyItemFactKey,
  isDividendFactKey,
  makeLiquidationDistributionFactKey,
  makeSocialSecurityFactKey,
  RDP_COMMUNITY_INCOME_SPLIT_KEY,
  RDP_PARTNER_RETURN_KEY,
  rdpAdjustmentKey,
  type RdpPartnerReturnValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { annouraScenario as base } from "../../../../scenarios/synthetic/annoura/index.js";

const LINE_27_D = "1.part1_section_c.27_federal_agi_col_d";

const fact = (key: string, value: unknown, category = "other"): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

const replaced = (facts: TaxFactRow[], ...changes: TaxFactRow[]) =>
  facts.filter((each) => !changes.some((change) => change.key === each.key)).concat(changes);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-rdp-law-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const gap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok && "unsupported" in found ? found.reason : undefined;
  };
  const behindGap = (formId: string, id: string) => {
    const found = field(formId, id);
    return found && !found.ok && found.behindGap ? found.behindGap.fieldId : undefined;
  };
  return { value, gap, behindGap, pending: pendingInputs(result).pendingFacts };
}

const dividendKey = (facts: TaxFactRow[]) => facts.find((each) => isDividendFactKey(each.key))!.key;

/* Annoura's return filed as married/RDP filing separately for California (no rental: line 5 is 0). */
const separate = replaced(
  base.facts,
  fact(CA_FILING_STATUS_KEY, "married_filing_separately", "filing_status"),
  fact(rdpAdjustmentKey("c21"), -1253),
  fact(rdpAdjustmentKey("b5"), 0),
);

describe("schedule-rdp-F2: a separate return reports half of the community income", () => {
  it("asks whether the federal return already splits it, and column D waits", () => {
    const run = evaluate(separate);
    expect(run.pending).toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    expect(run.value("form-540", "line.13_federal_agi")).toBeUndefined();
  });
  it("a federal return that reports its own earnings in full is a named gap", () => {
    const run = evaluate([...separate, fact(RDP_COMMUNITY_INCOME_SPLIT_KEY, false)]);
    expect(run.gap("schedule-rdp", LINE_27_D)).toContain("community property item");
  });
  it("a federal return that already splits it stands", () => {
    const run = evaluate([...separate, fact(RDP_COMMUNITY_INCOME_SPLIT_KEY, true)]);
    expect(run.pending).not.toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBe(89347 - 4800 + 1500 + 1253);
  });
  // $95,000 of Annoura's community wages and $38,000 of Alliandre's: each reports $66,500.
  it("with Form 8958's items, column A holds half of both partners' wages", () => {
    const wages = (owner: "taxpayer" | "spouse", amount: number, slug: string) =>
      fact(makeCommunityPropertyItemFactKey(slug), {
        line: "wages",
        description: `${slug} wages`,
        amount,
        basis: "community",
        owner,
      });
    const run = evaluate([
      ...separate,
      fact(COMMUNITY_PROPERTY_KEYS.domicileState, "CA"),
      wages("taxpayer", 95000, "annoura"),
      wages("spouse", 38000, "alliandre"),
    ]);
    expect(run.pending).not.toContain(RDP_COMMUNITY_INCOME_SPLIT_KEY);
    expect(run.value("schedule-rdp", "0.part1_section_a.1a_w2_box_1_wages_col_a")).toBe(66500);
    expect(run.value("schedule-rdp", "0.part1_section_a.1a_w2_box_1_wages_col_d")).toBe(66500);
  });
});

describe("schedule-rdp-F3: a gap or a wait upstream of column A", () => {
  // Form 1040 line 6b is a gap with the lump-sum election (incomeAnswers.ts).
  it("a gap on this filing's Form 1040 leaves column D and Form 540 line 13 blank behind it", () => {
    const run = evaluate([
      ...base.facts,
      fact(makeSocialSecurityFactKey("ssa"), { payerName: "SSA", box5: 10000 }, "retirement"),
      fact(FEDERAL_RETURN_KEYS.lumpSumElection, true),
    ]);
    expect(run.gap("form-1040", "line.6b")).toBeDefined();
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
    expect(run.behindGap("schedule-rdp", LINE_27_D)).toBe("form-1040.line.6b");
    expect(run.behindGap("form-540", "line.13_federal_agi")).toBe("form-1040.line.6b");
  });
  // A Form 1099-DIV liquidating distribution waits for its answer (schedule-d/saleDocuments.ts).
  it("while Schedule D line 16 waits, line 7a and column D wait", () => {
    const facts = base.facts.map((each) =>
      isDividendFactKey(each.key)
        ? { ...each, value: { ...(each.value as object), box9: 1000 } }
        : each,
    );
    const run = evaluate(facts);
    expect(run.pending).toContain(makeLiquidationDistributionFactKey(dividendKey(facts)));
    expect(run.value("schedule-d", "1.line.16_combined_gain_loss")).toBeUndefined();
    expect(
      run.value("schedule-rdp", "0.part1_section_a.7a_capital_gain_or_loss_col_d"),
    ).toBeUndefined();
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});

describe("schedule-rdp-F7: the partner's exclusions for the couple's line 6b", () => {
  it("asks for them again when the partner has social security benefits", () => {
    const partner = base.facts.find((each) => each.key === RDP_PARTNER_RETURN_KEY)!;
    const { exclusions: _dropped, ...rest } = partner.value as RdpPartnerReturnValue;
    const run = evaluate(replaced(base.facts, { ...partner, value: rest }));
    expect(run.pending).toContain(RDP_PARTNER_RETURN_KEY);
    expect(run.value("schedule-rdp", LINE_27_D)).toBeUndefined();
  });
});
