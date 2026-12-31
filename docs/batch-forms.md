# Writing Forms in Batches

Notes and workflow rules from the push to cover every form on the IRS and FTB individual lists (195 federal, 62 California, 28,412 fields). The batch orchestrator lives at `.agents/workflows/solve-forms-batch.js`.

## The pipeline for each form

1. **Catalog and register** the form (using the `catalog-form-fields` and `register-form` skills). It now has typed fields and empty bindings.
2. **Rules + made-up taxpayer.** One agent writes every field's rule from the corpus instructions, adds a scenario locking expected values, and adds unit tests for branches one return cannot cover.
3. **Blind fill.** A second agent on a smaller model fills the blank form by hand for ~14 cases using only the blank form and instructions — never reading the code.
4. **Reconcile.** Every dollar difference between the hand fill and the engine is settled against the official text.
5. **Tax review & fixes.** A reviewer checks rules against the official text; a final agent accepts or refutes each finding and fixes confirmed bugs.

Forms with ≤ 8 fields skip steps 3 and 4 (`small: true`). Use one worktree and one pull request per form; the lead merges.

## What each check catches

- **Blind fill:** arithmetic/rounding mismatches and discrepancies between form face and instructions (most diffs are blank-vs-0 and change no dollars).
- **Tax review:** rules that follow one passage while missing another (who must file, limits, where totals carry).
- **Full required-inputs check on GitHub (`npm run test:inputs`):** the worst bugs — answers a form reads without listing in `missingInputs`, silently changing tax. Never silence this with `optionalInputs` when a missing answer changes a dollar amount.
- **Golden PDFs (`npm run test:pdf`):** values printed in the wrong box, or boxes newly printed by a sibling form.

## Local vs. GitHub test runs during heavy batches

With many forms running concurrently in worktrees, running full test suites locally saturates CPU and slows every worker.
- Per-form agents run only: typecheck, scenario values (`npm test`), and the form's own unit test files (committing with `--no-verify`).
- The lead's pre-push step formats and lints only the branch's changed files.
- GitHub's `all gates` check runs PDF fill, full unit tests, integration tests, and full required-inputs checks. Any red PR gets a focused fix pass.
- Any ship script must wait until GitHub registers checks for the new head commit, then wait until none are pending, and merge only when `all gates` passes on that exact head.

## Merging concurrent forms & form families

- **Shared hotspots:** `engine/src/facts/index.ts` (union merge driver; run Prettier after merging `main`), central forms (`1040`, `540`, `Schedule D`, `Schedule 1`), and shared files near the 400-line lint cap (split files instead of disabling the rule).
- **Merge order:** Decide before starting — merge source forms before central forms that aggregate them, and resident forms before nonresident forms that reuse their rules.
- **Duplicate rules across branches:** Always enforce one source per amount and one fact per answer; the owning form keeps the rule.
- **Multi-schedule families (5471, 8865, 1118, 5713):** The parent defines one entity fact and each schedule attaches its part. Cross-schedule lines start as stated answers listed under "Links to join" in `QUESTIONS.md`, then get wired to their source in a single join pass after the family merges (where instructions say amounts match).

## Keeping scenarios & coverage honest

- Merging a sibling form can cause older scenarios in that family to file the new form with missing answers or newly printed PDF boxes:
  - Newly printed box: re-render only that PDF and verify no other field changed.
  - New open question: supply the smallest consistent answer, or document in the scenario README that it intentionally waits.
  - Audit all scenarios after a batch for pending inputs and newly filed untested forms.
- Coverage counts rules present, not reachability — audit separately for rules that return a gap on every scenario and rules never reached by any scenario. Never leave a blank line where a number belongs; use `unsupported(reason)` for unhandled cases.

## Operational rules for multi-agent batches

- Run at most **8 forms per batch** (one heavy-stage batch at a time).
- Stop finished agents promptly; never trust an agent's self-reported git status — inspect `git status` and `HEAD` in each worktree before shipping.
- If a usage limit interrupts a batch mid-stage, inspect each worktree with `git status` and run a targeted finishing agent rather than restarting completed stages.
- Keep `DECISIONS.md` markdown tables compact (`| # |` header) — never run Prettier on `.md` files.

## Post-batch deliverables

1. **Per-form PR** (≤ 250 words) with PDF links for review.
2. **Learning discussion** for any change reaching Form 1040, Form 540, or Form 540NR (title starts with `Learning:`, includes line, dollar example, and any changed existing-scenario values; only the owner closes it).
3. **One summary issue** listing the batch's `DECISIONS.md` conflicts (both texts, choice, dollars) and proposals.
4. **Reports PR** (`npm run coverage`, `npm run form-graph`, `npm run decisions`) whose `all gates` check validates the combined batch on `main`.

### Opening a GitHub Learning discussion

```bash
gh api graphql -f query='{repository(owner:"captaincole",name:"OpenReturn"){id discussionCategory(slug:"learning"){id}}}'
gh api graphql -f repo=<repository id> -f cat=<category id> -f title="Learning: …" -F body=@body.md \
  -f query='mutation($repo:ID!,$cat:ID!,$title:String!,$body:String!){createDiscussion(input:{repositoryId:$repo,categoryId:$cat,title:$title,body:$body}){discussion{url}}}'
```
