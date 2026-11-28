# Form 8867 — doubts and defaults

Form 8867 is the paid preparer's due diligence checklist for the EIC, the CTC/ACTC/ODC, the AOTC and head of household filing status. It holds no amounts, so no doubt here changes a dollar amount on the return. There is no answer key. The instructions have two examples, and neither has numbers: the inquiries of lines 3 and 4 (a lawn care business), and two preparers who each complete a Form 8867 for one return.

## Two texts conflict

- Line 8's N/A. The face asks "If the taxpayer is reporting self-employment income, did you ask questions to prepare a complete and correct Schedule C (Form 1040)?" (irs-8867-face-2025::sec::face-part-i::b04). The instructions say "If a taxpayer is not reporting self-employment income on Schedule C, check 'N/A.'" (irs-8867-inst-2025::sec::line-8::b01). Decided: the instructions. N/A unless a Schedule C is on the return, so a farmer or a partner with no Schedule C checks N/A (a `DECISION` comment in `lines.ts`, row A166 of `docs/rule-decisions.md`). Changes dollars: no.

## Should we do this now

Each item is a default or an own reading with no conflicting text. Each is done, unless it says why not.

- Who files. Source: "Only paid tax return preparers should complete this form. If you were paid to prepare a return for any taxpayer claiming the EIC, the CTC/ACTC/ODC, the AOTC, and/or HOH filing status, you must complete Form 8867" (irs-8867-inst-2025::sec::general-instructions::b01). Done: the form files when a Form 8867 statement is stated (`form_8867.preparer` or `form_8867.answers`) and the return may claim one of the four benefits. It leaves the return when no Part I box ends up checked. A return with neither fact is self-prepared, and the engine never asks whether a paid preparer prepared it. Changes dollars: no.
- FTB 3596's statements alone do not file Form 8867. They describe the California EITC, and a preparer can be paid for the state return only. So the faolain scenario (a federal EIC, FTB 3596 stated) still files no Form 8867. Done. Changes dollars: no.
- The header's preparer. Source: "the paid tax return preparer who determined the taxpayer's eligibility ... even if the preparer is not the tax return preparer signing the tax return" (irs-8867-inst-2025::sec::specific-instructions::b01). Done: Form 8867's own fact; when it is not stated, the name and PTIN of FTB 3596's preparer (`ca_eitc_due_diligence.preparer`), so a preparer of both returns is stated once. Changes dollars: no.
- One preparer for every benefit. Source: "there may be multiple Forms 8867 for one return" (general-instructions::b03), with the example of two coworkers. Done: one Form 8867, whose stated preparer determined every benefit the return claims. Not now: a second preparer's form, because it changes how a form repeats (see Pattern change). Changes dollars: no.
- Part I's boxes. The face: "check the appropriate box for the credit(s) and/or HOH filing status claimed on the return"; the instructions: "check the boxes corresponding to all benefits for which you determined the taxpayer is eligible" (general-instructions::b01). With one preparer the two agree. Done: a box is checked when the return claims the benefit with an amount: Form 1040 line 27a above 0 (EIC), Schedule 8812 line 14 or 27 above 0 (CTC/ACTC/ODC, the same test as Form 8862 line 2), Form 8863 line 7 above 0 (AOTC), and the head of household filing status. A credit for other dependents limited to 0 by the tax leaves its box unchecked. Changes dollars: no.
- A box that the engine cannot figure. A self-employed filer's ACTC waits on Schedule 8812 line 18a, which the engine does not compute; the CTC/ACTC/ODC box then carries that gap, and so do lines 2, 7, 7a and Part III. The same holds for the EIC's gaps. Done (the gap is shown, never a guess). Changes dollars: no.
- Lines 2 and 7. Source: "If the taxpayer claimed HOH filing status and did not claim any of the credits, check the 'N/A' box" (line-2::b01, line-7::b01). Done: the return settles N/A; otherwise the preparer's answer. Changes dollars: no.
- Line 7a. Source: "(If credits were disallowed or reduced, go to question 7a; if not, go to question 8.)" (irs-8867-face-2025::sec::face-part-i::b03). The instructions say nothing about its N/A box. Own reading, done: the return settles it. A stated earlier denial of the EIC, the CTC or the AOTC asks it. Yes prints when Form 8862 is attached (a line 2 box checked). N/A prints when a denial is stated and no Form 8862 is needed (the denied credit is not claimed again, or a ban stops it, or the return claims head of household alone). With no denial, 7a is blank on every return, also when line 7 is N/A: line 7's N/A rule ("If the taxpayer claimed HOH filing status and did not claim any of the credits, check the 'N/A' box", irs-8867-inst-2025::sec::line-7::b01) names line 7's box, and the face's arrow still sends the return to question 8. The blind fill found this (it first printed N/A with no denial; fixed 2026-11-28). The engine never prints No, because it never leaves out a Form 8862 that the return needs. Changes dollars: no.
- Line 5's list. Source: "List the documents provided by the taxpayer in the space provided" (line-5::b01). The PDF has one multi-line widget of five printed lines at 8 points. Done: the documents in the stated order, separated by "; "; blank with none. A list longer than 440 characters is unsupported with a reason: the PDF wraps the text and cuts off what falls below the fifth line (checked 2026-11-28: of 18 entries in 655 characters, the box showed 15; 12 entries in 433 characters fit in four lines). Not now: a continuation statement, because the instructions name only "the space provided" and the engine has no attached-statement mechanism for a form. Changes dollars: no.
- Lines 9b and 9c. Source: "If the taxpayer is claiming the EIC and does not have a qualifying child, skip questions 9b and 9c" (line-9a::b01). Done: the count of EIC qualifying children (Schedule EIC's tests, with or without an SSN, as What's New says: what-s-new::b01). While a child's test waits on an answer, the two lines wait too. Changes dollars: no.
- Line 9c's N/A ("If the taxpayer is not claiming the EIC for a child that is the qualifying child of more than one person", line-9c-tiebreaker-rules-these-rules-determine-if-a::b01). Done: the preparer's answer, as FTB 3596 line 9c does. Not now: the engine's own check, because no fact records whether a child is another person's qualifying child. Changes dollars: no.
- Line 11's N/A. The instructions have no N/A rule for line 11. Own reading, done: line 11 asks about the CTC/ACTC only, so N/A when no dependent is claimed for the child tax credit (Schedule 8812 line 4 is 0, only the credit for other dependents). Otherwise the preparer's answer. The blind fill checked the preparer's Yes on such a return (the credit for other dependents for a parent) and called N/A "a fair reading": the Part III text (irs-8867-inst-2025::sec::part-iii-due-diligence-questions-for::b01) covers lines 10 to 12 together and names no N/A case for line 11. The engine keeps N/A, because the face's question names only "the CTC/ACTC" and "the child" (irs-8867-face-2025::sec::face-part-iii::b01), and the engine does not ask the preparer this answer on such a return. Changes dollars: no.
- Line 12's N/A. Source: "If the taxpayer is not claiming the credit(s) for a child of divorced or separated parents (or parents who live apart), check 'N/A'" (line-12::b01). Done: the preparer's answer. Not now: the engine's own check, because a dependent with a Form 8332 release shows parents who live apart, but no fact shows the opposite for a custodial parent. Changes dollars: no.
- What is asked. Resolvers cannot read lines, so the resolver asks the questions of each benefit the return may claim (the EIC's possibility test, Schedule 8812 filing, Form 8863 with an AOTC student, the filing status). A credit that ends at 0 can leave an asked answer unprinted. Done. Changes dollars: no.
- The TIN. Source: "the taxpayer identification number (TIN) for the taxpayer (primary TIN, if filing a joint return)" (specific-instructions::b01). Done: the taxpayer's SSN, printed with dashes in the 11-character box. Changes dollars: no.
- Form 1040's paid preparer block. A return with a Form 8867 has a paid preparer, but Form 1040's "Paid Preparer Use Only" fields stay unsupported. Not now: the preparer who signs can differ from the one who determined eligibility (specific-instructions::b01), so Form 8867's fact cannot fill the signing block; it needs the one preparer fact under Pattern change. Changes dollars: no.

## Pattern change

### Proposals for a discussion

- One fact for a paid preparer. Before: FTB 3596 and Form 8867 each have a preparer fact, Form 8867 reads FTB 3596's when its own is missing, and the paid preparer block of Form 1040 and Form 540 is unsupported. After: one stated fact for each paid preparer (name, PTIN, firm, license), which the signing blocks and both checklists read; each checklist names the preparer who determined its credits.
- Several Forms 8867 for one return. Before: one Form 8867 for every benefit, whose stated preparer determined them all. After: one Form 8867 for each preparer who determined a benefit, each with its own boxes and answers (up to four for an e-filed return, general-instructions::b03), through the copies mechanism.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75, 2026-11-28): no variable or parameter for Form 8867, paid preparer due diligence or Form 8862 recertification (searched `variables/gov/irs` and `parameters/gov/irs` for "8867", "due diligence", "preparer", "8862", "recertif"). It computes the credits, not the preparer's checklist, so nothing to compare.
- IRS Direct File: not compared. It prepares self-prepared returns only, so it never fills Form 8867 ("Only paid tax return preparers should complete this form", irs-8867-inst-2025::sec::general-instructions::b01).

## Confidence

| Field group                             | Confidence                                                        |
| --------------------------------------- | ----------------------------------------------------------------- |
| Who files                               | stated rule                                                       |
| Header (tax year, name, TIN)            | stated rule (the return's own identity)                           |
| Header (preparer name, PTIN)            | stated rule; the FTB 3596 fallback: own reading                   |
| Part I boxes                            | stated rule; "claimed" as an amount above 0: own reading          |
| Lines 1, 3, 4, 5, 6, 9a, 10, 13, 14, 15 | stated rule (the preparer's answer)                               |
| Lines 2 and 7                           | stated rule (N/A for HOH alone)                                   |
| Lines 4a, 4b                            | stated rule (skip when line 4 is No)                              |
| Line 5's list                           | stated rule; the separator and the 440-character limit: own reading |
| Line 7a                                 | own reading (from Form 8862 on the return)                        |
| Line 8                                  | conflict decided (A166)                                           |
| Lines 9b, 9c                            | stated rule (skip with no child); 9c's N/A: the preparer's answer |
| Line 11                                 | stated rule; its N/A: own reading                                 |
| Line 12                                 | stated rule (the preparer's answer, with N/A)                     |

No field is unsupported, except line 5's list when it is longer than its box. A field shows a gap otherwise only when the credit line it reads is a gap.
