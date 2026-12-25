import {
  COMMUNITY_PROPERTY_KEYS,
  COMMUNITY_PROPERTY_PAY_KEYS,
  type CommunityPropertyBasis,
  type CommunityPropertyLine,
  type DisasterRetirementFactValue,
  type EarlierForm8915F,
  EIC_KEYS,
  FORM_8862_KEYS,
  type HomePurchaseDistribution,
  isDisasterRetirementFactKey,
  makeDisasterRetirementFactKey,
  type PlanAndIraAmounts,
  type QualifiedDisaster,
} from "@openreturn/engine/facts";
import { describe, expect, it } from "vitest";
import { topicSkills } from "../../../../src/mastra/skills";
import { communityPropertySkill } from "../../../../src/mastra/skills/communityProperty";
import { creditQuestionsSkill } from "../../../../src/mastra/skills/creditQuestions";
import { form1099RSkill } from "../../../../src/mastra/skills/form1099R";
import { ingestTools, ingestToolSet } from "../../../../src/mastra/tools/ingest/ingestTools";

const toolIdsOf = (tools: Record<string, { id: string }>) =>
  Object.values(tools).map((tool) => tool.id);

/*
 * The ingest tools are not in Cade's prompt: he loads one by the id its
 * skill names. A tool that no skill names can never be called.
 */
describe("topic skills", () => {
  it("names every ingest tool in a skill", () => {
    const named = new Set(topicSkills.flatMap((topic) => toolIdsOf(topic.tools)));
    const missing = toolIdsOf(ingestTools).filter((id) => !named.has(id));
    expect(missing).toEqual([]);
  });

  it("uses only tools Cade can load", () => {
    const loadable = new Set(toolIdsOf(ingestTools));
    const unknown = topicSkills
      .flatMap((topic) => toolIdsOf(topic.tools))
      .filter((id) => !loadable.has(id));
    expect(unknown).toEqual([]);
  });

  it("tells Cade to load each of a skill's tools", () => {
    for (const topic of topicSkills) {
      for (const id of toolIdsOf(topic.tools)) {
        expect(topic.skill.instructions, topic.skill.name).toContain(`"${id}"`);
      }
    }
  });

  /*
   * The engine waits for each EIC and Form 8862 answer; a key the skill does
   * not name is a question Cade cannot ask. The denial question names Form
   * 8862's exception (a credit since allowed again on a Form 8862).
   */
  it("names every EIC and Form 8862 answer in the credit questions", () => {
    const eicKeys = [
      ...Object.values(EIC_KEYS),
      ...Object.values(FORM_8862_KEYS).filter((key) => key.startsWith("eic.")),
    ];
    const missing = eicKeys.filter((key) => !creditQuestionsSkill.skill.instructions.includes(key));
    expect(missing).toEqual([]);
    expect(creditQuestionsSkill.skill.instructions).toContain("not allowed again since");
  });

  /*
   * No 1099-R prints a qualified disaster distribution, so the engine reads
   * Form 8915-F from one fact that Cade records (#1121). The records below
   * make the type check fail when the fact gains or renames a field, and the
   * test fails when the skill does not name it.
   */
  it("names every field of the Form 8915-F fact in the 1099-R skill", () => {
    const form: Record<keyof DisasterRetirementFactValue, true> = {
      owner: true,
      disasterYear: true,
      disasters: true,
      qualifiedDisasterDistributions: true,
      homePurchaseDistributions: true,
      electNotToSpread: true,
      lastYearForm: true,
      formTwoYearsAgo: true,
      excessRepaymentCarriedBack: true,
      repaymentsThisYear: true,
    };
    const disaster: Record<keyof QualifiedDisaster, true> = {
      femaNumber: true,
      declarationDate: true,
      beginningDate: true,
      endingDate: true,
      mainHomeInAreaWithLoss: true,
      onEarlierForm8915F: true,
      earlierQualifiedDisasterDistributions: true,
    };
    const homePurchase: Record<keyof HomePurchaseDistribution, true> = {
      distributionKey: true,
      amount: true,
      date: true,
      repaid: true,
      repaymentDate: true,
    };
    const earlierForm: Record<keyof EarlierForm8915F, true> = {
      line11: true,
      line11Checked: true,
      line13: true,
      line14: true,
      line22: true,
      line22Checked: true,
      line24: true,
      line25: true,
    };
    const amounts: Record<keyof PlanAndIraAmounts, true> = { plan: true, ira: true };
    const instructions = form1099RSkill.skill.instructions;
    const fields = [form, disaster, homePurchase, earlierForm, amounts].flatMap(Object.keys);
    expect(fields.filter((field) => !instructions.includes(field))).toEqual([]);
    expect(instructions).toContain(makeDisasterRetirementFactKey(""));
    expect(isDisasterRetirementFactKey(makeDisasterRetirementFactKey("taxpayer-2025"))).toBe(true);
    expect(instructions).toContain(makeDisasterRetirementFactKey("taxpayer-2025"));
  });

  /*
   * A return waits for the community income question and, after a yes, for the
   * state, the marriage and the pay of each person. Cade records an item as one
   * object, so the skill names each line and basis the engine reads. A business,
   * the only source of the self-employment tax line, goes to a CPA.
   */
  it("names every community property answer, line and basis in its skill", () => {
    const lines: Record<Exclude<CommunityPropertyLine, "self_employment_tax">, true> = {
      wages: true,
      interest: true,
      dividends: true,
      state_income_tax_refund: true,
      self_employment_income: true,
      capital_gain_or_loss: true,
      pension: true,
      rents_royalties_partnerships_estates_trusts: true,
      other: true,
    };
    const bases: Record<CommunityPropertyBasis, true> = {
      community: true,
      separate: true,
      separate_property: true,
      part_community: true,
    };
    const names = [
      ...Object.values(COMMUNITY_PROPERTY_KEYS),
      ...Object.values(COMMUNITY_PROPERTY_PAY_KEYS),
      ...Object.keys(lines),
      ...Object.keys(bases),
    ];
    const { instructions } = communityPropertySkill.skill;
    expect(instructions).toContain("one item per period");
    expect(names.filter((name) => !instructions.includes(`\`${name}\``))).toEqual([]);
  });

  it("gives each skill its own name", () => {
    const names = topicSkills.map((topic) => topic.skill.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("gives each loadable tool its own id", () => {
    const ids = [...ingestToolSet].map((tool) => tool.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
