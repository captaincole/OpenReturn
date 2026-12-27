import { confirmPriorYearCarryforward, getPriorYearSummary } from "../tools/ingest/priorYearTools";
import { topicSkill } from "./topicSkill";

export const priorYearReturnSkill = topicSkill({
  name: "prior-year-return",
  description:
    "Last year's tax return (2024 Form 1040 or California Form 540): when `hasPriorYearReturn` is true in `get-case-state`, when the user uploads or mentions last year's return, or when reviewing prior-year carryovers, AGI, or unchanged personal details.",
  tools: { getPriorYearSummary, confirmPriorYearCarryforward },
  instructions: `- **Adding a prior-year return** → In the app, add your own filed PDF in **Documents** and use the reading in the following year's return. Keep a return you read for someone else separate. If "Read documents on this computer" is on, the app cannot read a filed return. Ask for the relevant figures by hand instead. Never ask the person to paste a whole return into chat.
- **Reviewing an ingested return** → call \`get-prior-year-summary\` to read the consolidated Prior-Year Workpaper. Never re-ask for numbers already in \`derivedFacts\` — they automatically feed the 2025 form engine (2024 AGI, Form 2210 / FTB 5805 prior-year tax, overpayment applied to 2025, capital loss / AMT / NOL / charitable carryovers, SALT refund recovery inputs).
- **Changed vs. unchanged facts across years** → check \`carryforwardCandidates\` and \`dependentsFromPriorYear\`:
  - \`changed_in_current\`: a 2025 document or answer already gave a different value (for example, the user moved). Note the difference briefly and keep the 2025 value — never overwrite a 2025 fact unless the user explicitly asks you to.
  - \`unconfirmed\`: ask concisely whether those details stayed the same for 2025 (filing status, home address, occupation, dependents). Once the user confirms which items are unchanged, call \`confirm-prior-year-carryforward\` with only the confirmed fields.
- **2024 income profile, forms filed, & recurring sources** → check \`incomeBreakdown\`, \`activitySignals\` (\`digitalAssets\`, \`foreignAccounts\`, \`householdEmployee\`, \`formsPresent\`, \`suggestedTopics\`), \`recurringSources\`, and \`entityCarryovers\`. Use them as a tailored 2025 intake checklist: ask which 2024 income types and activities still apply in 2025 (for example stock sales / Form 8949, interest/dividends, rentals, Schedule C, K-1s), flag any out-of-MVP-scope signals such as \`digitalAssets: true\` (crypto) or \`foreignAccounts: true\` if they also happened in 2025, and drop upload cards (\`request-document-upload\`) for the 2025 documents they expect.
- **A 2024 Form 8915-F** (a disaster withdrawal from a retirement plan) in \`formsPresent\` → part of it may still be income in 2025, or be repaid: load the \`form-1099-r\` skill and follow its disaster withdrawal rules.
- **Warnings** → surface any item in \`workpaper.warnings\` plainly (for example a mismatch against a printed preparer carryover worksheet) so the user or CPA can verify it.`,
});
