import { confirmPriorYearCarryforward, getPriorYearSummary } from "../tools/ingest/priorYearTools";
import { topicSkill } from "./topicSkill";

export const priorYearReturnSkill = topicSkill({
  name: "prior-year-return",
  description:
    "Last year's tax return (2024 Form 1040 or California Form 540): when `hasPriorYearReturn` is true in `get-case-state`, when the user uploads or mentions last year's return, or when reviewing prior-year carryovers, AGI, or unchanged personal details.",
  tools: { getPriorYearSummary, confirmPriorYearCarryforward },
  instructions: `- **Uploading a prior-year return** → full prior-year returns (often 30–100+ pages) are read in the background, never pasted into chat. If the user wants to share last year's return and it has not been ingested yet, point them to the **Last year's return** card on the right panel to upload the PDF.
- **Reviewing an ingested return** → call \`get-prior-year-summary\` to read the consolidated Prior-Year Workpaper. Never re-ask for numbers already in \`derivedFacts\` — they automatically feed the 2025 form engine (2024 AGI, Form 2210 / FTB 5805 prior-year tax, overpayment applied to 2025, capital loss / AMT / NOL / charitable carryovers, SALT refund recovery inputs).
- **Changed vs. unchanged facts across years** → check \`carryforwardCandidates\` and \`dependentsFromPriorYear\`:
  - \`changed_in_current\`: a 2025 document or answer already gave a different value (for example, the user moved). Note the difference briefly and keep the 2025 value — never overwrite a 2025 fact unless the user explicitly asks you to.
  - \`unconfirmed\`: ask concisely whether those details stayed the same for 2025 (filing status, home address, occupation, dependents). Once the user confirms which items are unchanged, call \`confirm-prior-year-carryforward\` with only the confirmed fields.
- **2024 income profile, forms filed, & recurring sources** → check \`incomeBreakdown\`, \`activitySignals\` (\`digitalAssets\`, \`foreignAccounts\`, \`householdEmployee\`, \`formsPresent\`, \`suggestedTopics\`), \`recurringSources\`, and \`entityCarryovers\`. Use them as a tailored 2025 intake checklist: ask which 2024 income types and activities still apply in 2025 (for example stock sales / Form 8949, interest/dividends, rentals, Schedule C, K-1s), flag any out-of-MVP-scope signals such as \`digitalAssets: true\` (crypto) or \`foreignAccounts: true\` if they also happened in 2025, and drop upload cards (\`request-document-upload\`) for the 2025 documents they expect.
- **Joint last year, not joint this year** → last year's carryovers and payments belong to one spouse or are divided, so each waits in \`pendingFacts\` for this taxpayer's part. Ask for it, and record each part under its own key, a 0 included.
- **Married since last year** (or joint with another spouse) and \`prior_year.federal_tax\` and \`prior_year.federal_agi\` are in \`pendingFacts\` → Form 2210 needs both spouses' 2024 returns, and the one on file is not both. Ask for the other spouse's 2024 tax and adjusted gross income (their 2024 return or IRS transcript shows them; 0 when they owed no tax), and record each as the two spouses' amounts added. Never record the amount of the one return on file alone.
- **A 2024 Form 8915-F** (a disaster withdrawal from a retirement plan) in \`formsPresent\` → part of it may still be income in 2025, or be repaid: load the \`form-1099-r\` skill and follow its disaster withdrawal rules.
- **Warnings** → surface any item in \`workpaper.warnings\` plainly (for example a mismatch against a printed preparer carryover worksheet) so the user or CPA can verify it.`,
});
