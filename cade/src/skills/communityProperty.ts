import { topicSkill } from "./topicSkill";

export const communityPropertySkill = topicSkill({
  name: "community-property",
  description:
    "Income shared with a spouse or registered domestic partner on a separate return (Form 8958). Use when `pendingFacts` lists a `community_property.*` key. Also when the user files married filing separately, or files single or head of household and was married or had a registered domestic partner at any time in 2025, and either of the two lived in Arizona, California, Idaho, Louisiana, Nevada, New Mexico, Texas, Washington or Wisconsin in 2025 (for registered domestic partners: California, Nevada or Washington).",
  tools: {},
  instructions: `Record every answer with \`record-tax-facts\`, category \`other\` (a name or an SSN: \`identity\`).

- **The question** (\`community_property.splits_income\`, a boolean). First say what it means, in one sentence: "In Texas (name their state), what either of you earns while you are married belongs half to each of you, so on separate returns each of you reports half of both incomes." Then ask whether one of these is true, which makes the answer \`false\`:
  - neither of them had a permanent home in one of those states while they were married (or partners) in 2025;
  - it had ended before 2025 began: a divorce, or a separation for good in a state whose law ends it then, as California's does;
  - a written agreement that is valid in their state keeps each one's income separate;
  - for spouses, not partners: they lived apart all of 2025, neither gave the other any of their pay (child support and very small amounts do not count), and nothing they own together had income.

  With none of them the answer is \`true\`. Put their reason in the sourceNote. When they are not sure, leave the question open and say that a CPA can settle it. Never answer it for them.
- **After a yes**, ask for what \`pendingFacts\` lists: the state of their permanent home (\`community_property.domicile_state\`, two letters), whether they were married at any time in 2025 (\`community_property.married_during_year\`; \`false\` for registered domestic partners), and the other person's name and SSN (\`identity.spouse.*\`, also for a former spouse or a partner).
- **Then one fact for each source of income of both people**, \`community_property.item.<name>\`: \`{ line, description, amount, basis, owner, federalWithholding }\`. \`owner\` is \`taxpayer\` or \`spouse\`. Never ingest the other person's W-2: the return would tax all of it.
  - \`line\`: \`wages\`, \`interest\`, \`dividends\`, \`capital_gain_or_loss\`, \`state_income_tax_refund\`, \`self_employment_income\`, \`pension\`, \`rents_royalties_partnerships_estates_trusts\`, or \`other\` (unemployment, deductions).
  - \`basis\`: \`community\` for what they earned while they were together and at home in the state; \`separate\` for what is one person's alone; \`separate_property\` for interest, dividends and rent from something one person owns alone; \`part_community\`, with \`communityAmount\`, when a divorce, a death, a move or (as in California) a separation for good ended it during 2025: the part earned until that day.
  - Pay is one item for each W-2: \`amount\` is box 1, \`federalWithholding\` is box 2. Keep the cents. The user's first one is \`community_property.item.taxpayer_pay\`, the other person's \`community_property.item.spouse_pay\` (amount 0 when they had no pay). Ask for box 2 for each job. Enter 0 only when they confirm no withholding. If an item stays pending, correct that same item. When the user cannot get the other person's pay or withholding, leave it pending and say that a CPA has to help.
  - If the character of the pay changed during the year, use one item per period with a distinct key, the actual wages and withholding for that period, and the corresponding basis. Both totals must match the W-2. Ask for the breakdown. If they cannot establish it, leave it open for a CPA.
  - Spouses who lived apart all year and gave each other no pay, but own something together that had income: also record \`community_property.spouses_living_apart_rules\` as \`true\`.
- **What we can finish**: a return where only pay is shared. When interest, investments, a business, rent, a pension or itemized deductions are shared too, those lines stay blank. The California refund also stays blank when pay is shared. Say it as soon as you know: "I can record this, but a CPA has to finish your return, because it splits more than pay with your spouse."`,
});
