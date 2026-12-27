# Where the federal return depends on a state

[2025 engine at `4563002f228c6dc98ae135cc335c93be9d71eac2`](https://github.com/captaincole/OpenReturn/tree/4563002f228c6dc98ae135cc335c93be9d71eac2) · Issue 1227 · 27 December 2026

## Decision requested

Approve an import test and a separate PR registering forms by state. Preserve all forms, amounts and questions for existing answers before moving any rule.

### What matters

- **Imports.** The 22 matches for `state/ca` are 14 notes and eight files with comments. Federal code has **zero direct imports**. The sole indirect link is type-only. **222 federal files** import types from the shared filing module. `engine/src/filingInfo.ts:16` imports `CA_SPECS` from `engine/src/state/ca/index.ts`.
- **Schedule C.** On `liah`, removing either the FTB 3820 credit or its FTB 4197 activity cuts line 31 profit by **$662,622**, from **$1,020,000 to $357,378**. The engine asks nothing if the credit or both records are missing. If only the activity is missing, California asks one question.
- **Schedule A.** On `karldin`, line 5a counts $10,000 **once** through `state_local_tax.estimated_payments`. It never reads `ca_payments.estimated_tax`. Adding that second answer during the move would count the payment twice.
- **Three readers** use California keys through shared facts. Form 8889 asks who can be claimed as a dependent, Form 8958 can infer a registered domestic partnership and Schedule A adds a prior overpayment.

### Order

1. Extend `engine/tests/unit/boundary.test.ts`. Reject new imports of a state's implementation by federal code or another state. This test passes today and leaves all returns unchanged. Add the test for state names later.
2. Have `engine/src/state/index.ts` read only form registrations from profiles in `engine/src/state/ca/` and `engine/src/state/tx/`. Use combined specifications in `engine/src/filingInfo.ts` and combined lists in `engine/src/registry.ts`. Keep federal first, 62 California forms in order and zero Texas forms.
3. Move one reader at a time. Preserve saved keys and both examples.
4. Add community property settings when Form 8958 first reads them.
5. Add income tax status when Cade uses it. Select skills by confirmed residency.
6. Show filed forms on return screens and available sources in the library.

### Two choices for the maintainer

1. **Where should state skills go after the `cade/src/mastra/` rename?** Confirm placement before creating folders.
2. **May Form 8958 be the one exception to the ban on federal code naming states?** It needs nine community property states. Only two profiles are planned. I recommend a complete, sourced federal table with tests. The alternative is a small profile for each of the nine.

## Evidence

### What goes in a profile and when

**Read.** The Texas column cites [`docs/texas.md` at `03405fc19`](https://github.com/jackcbogle29-sudo/OpenReturn/blob/03405fc192eaf32fa1eac98d440bde0cfe191d2a/docs/texas.md). Each row names the proposed first reader.

| First reader | California | Texas |
| --- | --- | --- |
| Step 2 · `engine/src/state/index.ts:9–13` | `engine/src/state/ca/index.ts:134,200,265` supplies catalogs, form specifications and 62 forms. | Empty lists. Lines 25–29 cite Article VIII §24-a, “may not impose a tax on the net incomes of individuals”. |
| Step 4 · Form 8958 allocation | Community property for spouses. Ordinary income from separate property generally stays with the owner. See `engine/src/federal/8958/lines.ts:73–107,260–270`. | Community property for spouses. That income is generally shared. Lines 35–55 and 156–160 cite Family Code §§3.001–3.002, 3.102 and Publication 555. Gains, agreements and production royalties need separate treatment. |
| Step 5 · Cade's state questions | Personal income tax. See the 540 family in `engine/src/state/ca/index.ts:200–264`. | No Texas individual income tax, Texas income tax withholding or Texas estimated payments (lines 25–29). |

**Inferred.** Let the registry supply policy data without loading form implementations into federal rules. Keep payments, elections and residence answers with the return. A California nonresident answer alone cannot identify a Texan.

### Order and overlap

**Inferred.** Make each move separately. The overlap column lists matching files from a review of 27 open PRs on 27 December 2026. A dash means none.

| Step | Change and result to preserve | Overlap |
| --- | --- | --- |
| 1. Imports | Extend `engine/tests/unit/boundary.test.ts:42–59` to resolve types, re-exports and dynamic imports too. Allow states to read federal results. No production edits. | — |
| 2. Forms | Build the lists in `engine/src/state/index.ts:9–13` from the two profiles. Keep the order in `engine/src/registry.ts:9–15,45`. Derive the type in `engine/src/filingInfo.ts:16–29` from all state specifications. No policy fields yet. | — |
| 3. Saved answers | One PR per reader below. Keep both spouses' questions, payment sources, `engine/src/facts/index.ts` exports and the Schedule C business match. | 1200 on facts and the prior-year writer, 1219 on the 8958 resolver, 1204 on Schedule C bindings. |
| 4. Rules | Add the separate-property income default with its first use. Keep all nine states and the separate partner list. Move the home-sale warning, rental calculation and state header separately. Keep the Form 8829 stop. | 1219 on the 8958 resolver, 1200 on `engine/src/baseFilingInfo.ts`, 1185, 1200 and 1207 on `engine/src/resolverInputs.ts`. |
| 5. Skills | Separate state questions from general intake. Keep California's questions and the federal blindness question. | 1185, 1203, 1204, 1207, 1219 and 1225 on Cade's main instructions. |
| 6. Screens | Start with balances, then deductions, then Ask and Library. Distinguish no return, an unknown amount and zero. | 1204 on the worker and balances, 1201 on deductions, 1231 on CommandPalette and library search. |

**Read.** Issue 1227 pairs the `careane` change with the production royalty rule (`engine/tests/scenarios/synthetic/careane/facts.ts:143–148,304–310`). Issue 1235 covers two-state questions. PR 1221 touches `engine/src/state/ca/540nr/mustFile.ts`. Those changes stay separate.

### Two federal amounts to protect

**Run.** Each row starts from a fresh synthetic return. The engine returned these amounts and pending inputs through `engine/src/index.ts:121` and `engine/src/pendingInputs.ts:11–25`.

| Return and line | Change to one copy | Dollars | Pending input |
| --- | --- | ---: | --- |
| `liah` · Schedule C line 31 | None | 1,020,000 | None |
| | Remove FTB 3820 business | 357,378 | None |
| | Remove FTB 4197 activity | 357,378 | California Form 3820 asks for its business record |
| | Remove both | 357,378 | None |
| `karldin` · Schedule A line 5a | None | 146,320 | None |
| | Remove California estimate total | 146,320 | California Form 5805 asks for dated payments |
| | Remove general estimate total | 136,320 | Schedule A asks for that total |
| | Remove prior credit applied | 144,820 | None |

**Read.** In `engine/tests/scenarios/synthetic/liah/facts.ts:76–111,241–246` the expenses total $662,622.25. The credit names the activity, which names the store. That link triggers the federal expense restriction under IRC §280E. Without it, the engine deducts the expenses. The $662,622 difference is in profit before tax. California checks the activity separately in `engine/src/state/ca/3820/resolveInfo.ts:99–108,139–153,243–252`.

**Read.** In `engine/tests/scenarios/synthetic/karldin/facts.ts:68–71,132–136,196–206`, $113,820 withheld + $21,000 disability insurance + $10,000 estimated tax + $1,500 applied = $146,320. The same estimate has two keys. Only the general key in `engine/src/facts/kinds/stateIncomeTaxPaid.ts:17` enters line 5a. The prior credit is separate (`engine/src/facts/kinds/caPayments.ts:12–14`). The dated payment question comes from `engine/src/state/ca/5805/resolveInfo.ts:141,186`.

### How the answers reach federal forms

**Read.** The first three readers use California keys exported by `engine/src/facts/index.ts:39,75,84`. The fourth receives an answer inferred in shared code. The last column names checks to keep with each move.

| Reader | What would break | Sample or test |
| --- | --- | --- |
| `engine/src/federal/8889/resolveInfo.ts:3,82–84,107,116–118` | The taxpayer and spouse need separate dependency questions. Losing one can settle a health savings account limit early. See `engine/src/federal/8889/eligibility.ts:41–43` and `engine/src/federal/8889/missing.ts:43`. | `engine/tests/unit/claimable/claimableAsDependent.test.ts:216–227` checks the wait. `engine/tests/unit/federal/8889/lawAuditLimits.test.ts:104–121` checks a dependent's zero limit. |
| `engine/src/federal/8958/resolveInfo.ts:2,56–82,134–167` | `filing_status.california` can identify a registered domestic partner on a single or head-of-household return. Preserve explicit answers first. | `engine/tests/unit/federal/8958/form.test.ts:178,198–213` checks the fallback. |
| `engine/src/federal/schedule-a/stateIncomeTax.ts:17,31,113–148` | Preserve the prior credit from Form 540 line 98 in `engine/src/worksheets/priorYear/resolveCalifornia.ts:40–41`. Keep mandatory box 14 amounts and exclude voluntary plans. | `karldin`, `zerah` and `engine/tests/unit/federal/schedule-a/stateIncomeTax.test.ts:61–69,105–114`. |
| `engine/src/facts/kinds/section280E.ts:36–59` → `engine/src/federal/schedule-c/resolveInfo.ts:56` | Keep the restriction on the matching business alone. See `engine/src/federal/schedule-c/subjectTo280E.ts:24–26` and `engine/src/federal/schedule-c/bindings.ts:86–95,394–395`. | `liah` relies on the link. `nalesean` states the restriction. `engine/tests/unit/federal/schedule-c/section280E.test.ts:143–165` checks matching and unrelated businesses. |

**Read.** The business passes through `engine/src/facts/kinds/business.ts:430–444`, `engine/src/facts/kinds/activitiesOnReturn.ts:543–544` and `engine/src/facts/kinds/interestLimitOnReturn.ts:68–70`. California restores expenses separately in `engine/src/state/ca/schedule-ca/section280E.ts:58–102`. See `engine/tests/unit/state/ca/schedule-ca/section280E.test.ts:50–69`.

**Read.** Two California sources contribute to the shared dependency answer. `engine/src/facts/kinds/caDependentOfAnother.ts:12–14` and `engine/src/facts/kinds/caHealthCoverage.ts:127–135` reach `engine/src/claimable/claimableAsDependent.ts:58–77,129–145`, then `engine/src/federal/1040/answers.ts:149–157,166`.

| Other reader | Result to preserve | Check |
| --- | --- | --- |
| `engine/src/federal/1040/resolveInfo.ts:210`, `engine/src/federal/1040/adjustmentsAndDeductions.ts:57–60`, `engine/src/federal/1040/deductions.ts:106,151` | Both checkboxes and the wait on line 12e | `chesmal`, `engine/tests/unit/federal/1040/answers.test.ts:246–259,290–300` |
| `engine/src/federal/2120/resolveInfo.ts:54–60` | A filer who can be claimed fails the dependency test | `haman` covers the form. `engine/tests/unit/federal/2120/relativeTests.test.ts:161–163,179` checks the condition. |
| `engine/src/federal/8962/resolveInfo.ts:208–213,296–299`, `engine/src/federal/8962/bindings.ts:87–89`, `engine/src/federal/8962/lines.ts:39–40` | Family size and credit eligibility are separate | `engine/tests/unit/federal/8962/lawAudit.test.ts:443–482`. No synthetic sample files 8962. |

**Run.** Omitting the dependency answers changed four of the eight synthetic returns that supplied them. Only `chesmal` changed federal fields (1040 and Schedule 8812). No Form 8889 sample supplies these keys. Removing state filing status from `annoura` or `reanne` changed only state forms. Neither files 8958.

### Other state behavior inside federal forms

**Read.** These rules, warnings and labels use state information without importing a state implementation.

| Where | What to preserve | Sample or test |
| --- | --- | --- |
| `engine/src/federal/8958/lines.ts:19–118,125–126,220–225,260–270`, `engine/src/federal/8958/resolveInfo.ts:89–104` | All nine states for spouses, three for registered partners and four where income from separate property is generally shared. A gain stays distinct. See `engine/src/federal/1040/communityProperty.ts:2–24`. | `careane` and `engine/tests/unit/federal/8958/lines.test.ts:337–352`. On $600 interest the nonowner gets $300 in Texas and $0 in California. |
| `engine/src/federal/schedule-d/homeExclusion.ts:119–133`, `engine/src/federal/schedule-d/realEstateSales.ts:30,49,163–169,203`, `engine/src/federal/schedule-d/saleDocuments.ts:34,81` | Peace Corps service may change the exclusion. Preserve the stop at `engine/src/state/ca/schedule-ca/capitalGain.ts:27–36` without changing federal gain. | No synthetic service case. `engine/tests/unit/federal/schedule-d/homeSaleGaps.test.ts:81–103` checks both outcomes. |
| `engine/src/federal/rentals/dwellingUse.ts:87–102`, `engine/src/state/ca/3885a/lines.ts:169` | Keep the rental share of state prior depreciation. Losing it can remove Form 3885A. | `noal` and `olver` have zero personal days. `engine/tests/unit/state/ca/3885a/lines.test.ts:37,51` and `engine/tests/unit/federal/schedule-e/personalUse.test.ts:114–129` cover the pieces. A combined mixed-use check is missing. |
| `engine/src/federal/returnNames.ts:18–23`, `engine/src/baseFilingInfo.ts:37,82`, `engine/src/resolverInputs.ts:245–246` | Keep both names on a joint state return even when the federal header has one. | `annoura`, `reanne`, `engine/tests/unit/state/ca/3540/lawAudit.test.ts:178–179` |
| `engine/src/federal/8829/deductionChoice.ts:27–39,51–57` | Remove California from the warning. Keep the stop for duplicate home expenses. | `berisha`, `engine/tests/unit/federal/8829/form.test.ts:79` |

**Run.** The original comparison omitted one fact or decision key at a time across 333 synthetic cases, matching whole segments `ca`, `california`, `ftb`, `540` and `540nr`. Seven of 1,286 omissions changed filed federal results. Four involved `chesmal`, `karldin` and the two links on `liah`. Three removed ordinary records with a state in the ID (`annoura`, `jisao`, `geofram`). A separate check removed the nested depreciation value on `noal` and `olver`. Both lost Form 3885A.

### What the searches find

**Run.** TypeScript resolved 10,064 references in 2,087 federal files. None went directly into `engine/src/state/`. All 222 imports of the shared filing module were type-only, including `engine/src/federal/1040/filingInfo.ts:8`. Excluding `engine/src/filingInfo.ts` removed every path from federal code to a state, even through types. The runtime graph has no such path.

**Read.** `engine/src/filingInfo.ts:16–29` needs the California specifications to assemble a type. The separate runtime registry at `engine/src/registry.ts:9–15,45` combines federal forms and catalogs with those from `engine/src/state/index.ts:9–13`. States use federal results such as adjusted gross income (`engine/src/state/ca/540/taxableIncome.ts:43–51`) and withholding (`engine/src/state/ca/540/withholding.ts:7–26`).

**Run.** In that reverse direction, 203 California files make 383 references to 164 federal files. The original check of 19,187 imported or re-exported names found no hidden state import through an alias, and no literal federal lookup matched a California form ID or filing decision. Computed keys need separate checks.

- `git grep -n state/ca -- engine/src/federal` finds 14 `QUESTIONS.md` files and eight TypeScript files with the path in comments only.
- `rg -il -g '*.ts' 'California|\bCA\b|must_file_ca' engine/src/federal` finds 42 files. Removing comments with TypeScript's printer leaves 14, so 28 match in comments alone.
- `git grep -n -e 'Form 540' -e 'FTB' -- 'engine/src/federal/*.ts'` finds 48 lines, all comments.

**Read.** Nine of the 14 executable matches appear above. The other five concern federal geography, zones and unemployment. The wider search also needs identifiers like `CA_DEPENDENT_OF_ANOTHER_KEYS`, which the word boundary misses.

| Federal use | Locations |
| --- | --- |
| Foreign tax home, community property names, empowerment zones and eligible homes | `engine/src/federal/2555/dates.ts:38–40,79–127,159–166` (bare Georgia excluded), `engine/src/federal/8379/lines.ts:14–27` (line 5), `engine/src/federal/8844/zones.ts:13–58,75–77`, `engine/src/federal/8908/lines.ts:140–144` |
| Federal unemployment credit reductions and compulsory payroll funds | `engine/src/federal/schedule-h/partII.ts:29–42` (2025 rates 1.2% CA and 4.5% VI), `engine/src/federal/schedule-a/stateIncomeTax.ts:107–130` (CA, NJ, NY, RI) |
| Alaska dividend on Schedule 1 | `engine/src/federal/schedule-1/bindings.ts:94–95`, `engine/src/federal/schedule-1/filingInfo.ts:68–69`, `engine/src/federal/schedule-1/resolveInfo.ts:101,145,152,225`, `engine/src/federal/schedule-1/types.ts:54` |
| Child's Alaska dividend | `engine/src/federal/8814/bindings.ts:78`, `engine/src/federal/8814/children.ts:145`, `engine/src/federal/8814/filingInfo.ts:18–19,39–40`, `engine/src/federal/8814/lines.ts:121–149`, `engine/src/federal/8814/totals.ts:12,33–40`, `engine/src/federal/8814/types.ts:26` |
| Other calculations using that dividend | `engine/src/federal/4952/bindings.ts:39`, `engine/src/federal/4952/incomeLines.ts:39–50,68`, `engine/src/federal/8960/modifications.ts:90,102`, `engine/src/federal/8960/otherIncome.ts:133`, `engine/src/federal/172/reads.ts:57`, `engine/src/federal/schedule-eic/worksheet1.ts:213` |
| Trans-Alaska pipeline credit | `engine/src/federal/3800/rows.ts:112`, `engine/src/federal/3800/types.ts:1608–1625` |
| Alaska and Hawaii poverty tables | `engine/src/federal/8962/bindings.ts:33–34,54–55,126–136`, `engine/src/federal/8962/resolveInfo.ts:86–87`, `engine/src/federal/8962/filingInfo.ts:30`, `engine/src/federal/8962/types.ts:26–30`, `engine/src/federal/8962/core.ts:3,16,41` |
| D.C. residence and first-time homebuyer credit | `engine/src/federal/1040/header.ts:26,38`, `engine/src/federal/8859/resolveInfo.ts:1,6,15–31`, `engine/src/federal/8859/types.ts:4`, `engine/src/federal/schedule-3/types.ts:42` |
| Citations and address examples | `engine/src/federal/8915-f/designations.ts:33,87`, `engine/src/federal/8915-f/lines.ts:12,106`, `engine/src/federal/8915-f/periods.ts:16`, `engine/src/federal/8936-schedule-a/bindings.ts:205`, `engine/src/federal/8828/lines.ts:173`, `engine/src/federal/5471-schedule-o/people.ts:18` |

### What users see

**Read.** These instructions and screens name a state today. The right column lists what supplies the answer or label.

| Surface | Files and lines |
| --- | --- |
| Cade's scope, benefit and tax examples, address, residence, payments, county, use tax, refund and summary | `cade/src/mastra/agents/cade.instructions.ts:8,19–23,53–56,62,75,85–87,94,101,133–134,195–200,226–231,252–282,288,295,300,308,313,350`. Vehicle registration also appears in `cade/src/mastra/deductions/lifeQuestions.ts:21,55–56`. |
| Fixed filing and balance labels, Form 540 amounts and chat example | `desktop/src/engine/engine.worker.ts:30,68–72,191,202,211–215,240`, `desktop/src/ui/HomeView.tsx:47,55,73`, `desktop/src/ui/overview/MoneyStrip.tsx:21–24,57–66`, `desktop/src/ui/inspector/ReturnInspector.tsx:46–54`, `desktop/src/ui/chat/ConversationStart.tsx:9` |
| Deductions, current return and last year's return | `desktop/src/ui/DeductionsStrip.tsx:54`, `desktop/src/ui/overview/DeductionsComparison.tsx:11,29`, `desktop/src/ui/overview/LastYearReturn.tsx:114`, `desktop/src/ui/TaxPictureView.tsx:307`, `engine/src/deductions/evaluate.ts:95,172,198–207,279–286`, `desktop/src/core/taxPicture.ts:245–246,261,293,352–355`, `desktop/src/core/lastYearPicture.ts:20` |
| Ask examples, jurisdiction switches and search | `desktop/src/ui/ask/AskStart.tsx:5–7,18`, `desktop/src/ui/ask/QuestionForm.tsx:5–9,34,41,54,72`, `desktop/src/ui/CommandPalette.tsx:100,178`, `desktop/src/ui/HomeView.tsx:289` |
| Library publishers, conformance notice, section prefixes and filters | `desktop/src/ui/LibraryView.tsx:22`, `desktop/src/ui/LawReader.tsx:19–23,71,147`, `desktop/src/ui/library/LibraryTabs.tsx:12–14`, `desktop/src/ui/library/SearchForm.tsx:7,30–32`, `desktop/src/ui/library/useLibrarySearch.ts:8–12`, `desktop/src/ui/libraryInfo.ts:7–12,22–24,49,59`, `desktop/src/ui/useCanon.ts:29–31`, `desktop/src/kernel/types.ts:43–44`, `desktop/src/canonHost/lawReader.ts:38`. `desktop/src/ui/AskAnswer.tsx:16` is a comment. |

**Inferred.** Phase in the state-name test as rules, instructions and screens move. Reject new state keys and fixed names in federal logic, Cade's main prompt and rendered text, including templates and JSX props. Track existing exceptions by symbol and reason. Move federal geography, rates and published labels into shared data. If approved, allow only the sourced 8958 table in federal code. Ignore comments, user data and unrelated codes like `CT-2`. Test a forbidden label and an allowed row.

**Run.** `git ls-files 'engine/tests/scenarios/synthetic/*/index.ts' | wc -l` counts 333 fixtures. Passed 35/35 selected returns, 345/345 unit checks and 8/8 amount and question cases.
