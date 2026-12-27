import { topicSkill } from "./topicSkill";

export const netOperatingLossSkill = topicSkill({
  name: "net-operating-loss",
  description:
    "A net operating loss (NOL) carried from an earlier year, Form 172, or a question about nol.carryovers, Schedule 1 line 8a, or amt.atnol_carryover on Form 6251.",
  tools: {},
  instructions: `- Check the prior-year return and existing answers first. For each unused federal net operating loss ask which year it arose and how much was left to bring into 2025. A total alone needs that breakdown. Keep an open question until the amounts and years are known.
- Use \`record-tax-facts\`, category \`other\`, key \`nol.carryovers\`. Cite the source. Record the whole list, one row per year, for example [{"yearOfLoss":2022,"carryoverTo2025":20000}]. Use positive amounts. Keep the other years when correcting a row. Use [] only for a confirmed absence of carryovers.
- When asked for \`excessBusinessLossQbi\`, add the qualified business income part of each applicable excess business loss from the loss tracking worksheet to that row. Enter 0 only if confirmed. For \`nol.spouses_married_all_years\`, ask whether the spouses were married to each other in every year involved and record true or false.
- When \`amt.atnol_carryover\` is pending, ask for the alternative minimum tax (AMT) loss carried into 2025 from last year's Form 6251 worksheets and carryover records, before the 90% limit. It often matches the regular loss but can differ. Never copy the regular loss or last year's deduction. Record the confirmed amount as a positive number or 0 for none with \`record-tax-facts\`, category \`other\`, citing the source. Until answered, explain that the tax is provisional and may include excess AMT.
- Read the deduction from Schedule 1 line 8a. Ask for each pending Form 172 and the statement showing the 80% limit and what carries to 2026. The amount carried forward can require further adjustments. Use each attachment key from \`get-case-state\` as the documentType for \`request-document-upload\`, then as the attachmentKey for \`attach-document\` after upload.`,
});
