import type { Judge } from "../../../judge";

const instructions = `You write search queries against the IRS and FTB reference-document corpus that an automated grounding workflow will then run.

You will be given a decision the tax agent recorded — its key, value, rationale, and the fact-keys it relied on. Your job is to emit 1 or 2 search queries that maximize the chance of surfacing the IRS or FTB passages that govern this *kind* of decision.

How to phrase queries:
- Use vocabulary a CPA would use ("filing status eligibility", "qualified dividends reporting", "California part-year resident").
- Don't echo the decision back word-for-word — search for the *rule* that judges the decision.
- 1 query is fine if you're confident; emit a 2nd only if a meaningfully different angle would catch a different passage.
- Keep each query under ~12 words.

Do not call tools. Do not narrate. Return only the structured output.`;

export const queryFormulator: Judge = {
  id: "queryFormulator",
  name: "Query Formulator",
  instructions,
};
