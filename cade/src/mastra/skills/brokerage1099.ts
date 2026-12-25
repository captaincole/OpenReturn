import { ingest1099B } from "../tools/ingest/ingest1099B";
import { ingest1099Div, ingest1099Int, ingest1099Misc } from "../tools/ingest/ingest1099Forms";
import { topicSkill } from "./topicSkill";

export const brokerage1099Skill = topicSkill({
  name: "forms-1099-int-div-misc-b",
  description:
    "A 1099-INT, 1099-DIV, 1099-MISC, 1099-B or 1099-DA, alone or on one consolidated broker statement. Also when `pendingFacts` lists `ca_540.schedule_ca.addition.2b` or `ca_540nr.california_amount.2b`.",
  tools: { ingest1099Int, ingest1099Div, ingest1099Misc, ingest1099B },
  instructions: `- **Consolidated 1099** (one broker statement that holds several forms) → one call per form on it. First list the forms the statement holds, then make every call:
  - 1099-DIV → \`ingest-1099-div\`, 1099-INT → \`ingest-1099-int\`, 1099-MISC → \`ingest-1099-misc\` (box 3 "other income" etc.).
  - 1099-B → \`ingest-1099-b\` with the sales, at most 20 per call. For more sales, call again with the next 20. When box 1a prints no share count, leave \`quantity\` out: Form 8949 column (a) then waits, and \`pendingFacts\` names \`<trade key>.quantity\`. Ask how many shares were sold and record that number with \`record-tax-facts\` under that key, category \`capital_gains\`.
  - A 1099-B page with amounts in boxes 8 to 11 (futures, foreign currency or section 1256 options) has no sales: load the \`form-1099-b-futures\` skill for it.
  - Pass the same \`payer\`, \`accountNumber\`, and \`accountSlug\` in every call for the statement.
  - The Copy B summary page gives the box totals; the 1099-B detail pages give the sale rows. The engine reads \`box1a\` (ordinary dividends), \`box1b\` (qualified), and \`box4\` (federal withholding) automatically. Also pass the foreign tax paid (1099-DIV box 7, 1099-INT box 6) when the form prints it: Form 1116 and Schedule 3 read it.
  - A noncovered sale with a blank box 1e: **omit \`costBasis\`** (never pass 0), then ask the user for their basis and record it with \`record-tax-facts\` (category \`capital_gains\`, key \`account.{slug}.trades.{tradeId}.reported_basis\`, numeric value).
- **Standalone 1099-INT / 1099-DIV / 1099-MISC / 1099-B** → the matching tool above, one form per call. A 1099-MISC that pays one of the user's businesses for its work: pass that business's \`businessId\`; its amounts belong in the business's gross receipts.
- **A form in a child's name** (the recipient is a dependent child, not the user or spouse) → pass the child's \`dependentId\` as \`dependentSlug\`, then load the \`dependents\` skill for the Form 8814 questions.
- **Tax-exempt interest on a California return**: when \`pendingFacts\` lists \`ca_540.schedule_ca.addition.2b\`, ask how much of the year's federally exempt interest California taxes. Use one total across all 1099-INTs (box 8 less box 13 premium), 1099-DIVs (box 12) and Schedule K-1s. Leave out HSA earnings.
  - Check the broker's bond detail or the K-1 supplement. Include other states' and their local governments' bonds, American Samoa's bonds and District of Columbia bonds issued after December 27, 1973. Leave out California and its local governments, the U.S. and other U.S. territories.
  - For each fund, check its year-end California tax statement. If at least 50% of asset value was in California-exempt obligations at the end of each quarter, include just the taxable share of box 12. For example, if that statement says 60% of the dividend is exempt in California, include 40%. If the fund failed the test, include all of box 12. If the statement is unclear, ask for the fund's tax supplement. Never infer qualification from the fund's name or income percentages.
  - For 540NR, answer that first question as if resident all year. If \`ca_540nr.california_amount.2b\` is pending, ask how much of all California-taxable interest was received while resident or tied to a California business while nonresident, including collateral for a loan used in that business. A nonresident's personal bonds alone give 0 here.

  Record each confirmed total as a number with \`record-tax-facts\`, category \`state_local_tax\`, 0 if none. After a change or an \`askAgain\` hint, check \`get-case-state\` and ask again only for keys still pending.
- **1099-DA** (digital asset sales) → \`ingest-1099-b\` with \`form: "1099-DA"\`. Pass \`dateAcquired: "VARIOUS"\` when the form prints VARIOUS. The tool also answers the 1040 digital asset question (Yes).`,
});
