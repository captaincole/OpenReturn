# Form 8082 — open questions

Form 8082 computes no tax. Its one piece of arithmetic is column (e), column (d) less column (c). Sources: `irs-8082-inst-2025` (Rev. October 2025) and the form face `irs-8082-face-2025`. The engine fills the form as an individual's notice of inconsistent treatment. The administrative adjustment request (AAR) is a partnership's own filing, which the engine does not prepare.

## Two texts conflict

None. No two official texts point different ways on a line of this form, so there is no `DECISION` comment and no row in `docs/rule-decisions.md`. The two texts on the K-1 (below, "The return and the K-1") do not conflict: one says not to change the K-1 document, the other says the return uses the owner's amounts. No instruction here disagrees with the statute, so nothing goes to `docs/law-findings.md`.

## Should we do this now

Items 1 to 15 are own readings and defaults with no conflicting text. Each is done; none changes dollars. Items 16 to 18 came from the second pass (2026-11-28).

1. **The AAR lines are blank.** Box 1(b) and items A to E are for "the PR or DI requesting an administrative adjustment on behalf of the BBA partnership" (`who-must-file::b03`). An individual's notice checks box (a) and goes "to line 2" (`face-part-i::b01`). Done: those 11 boxes are blank, not gaps. No dollars.
2. **One notice for each entity, four items a copy.** "You must complete and file a separate form for each pass-through entity ... use additional Forms 8082 because Part II only provides four lines" (`how-many-forms-to-complete::b01`). Done: each fact is one entity; items 5 to 8 go on a second copy, at lines 8 to 11 again. Each copy repeats Part I. No dollars.
3. **Part III on each copy.** "Enter the Part II item number before each explanation" (`face-part-iii::b01`). The instructions do not say which copy holds which explanation. Done: each copy explains its own lines. The explanations of items that are not amounts print on the first copy only. No dollars.
4. **The fixed explanations.** The instructions give the text: "Partnership (S corporation, Estate, Trust, or REMIC) return not filed" and "Schedule K-1 (Schedule K-3, Schedule Q, and/or foreign trust statement) not received" (`part-iii-explanations::b01`). Done: the engine writes the one that fits ("Schedule K-1 not received.", "Schedule Q not received." for a REMIC, "Estate return not filed."), after the copy's line numbers ("Lines 8 through 11: "). The notice's `documentsNotReceived` names the schedules that did not arrive ("Foreign trust statement not received.", "Schedule K-1 and Schedule K-3 not received."; law audit 8082-F3, 2026-12-03); a trust notice with no K-1 named asks it, since the schedule may be a K-1 or a foreign trust statement. No dollars.
5. **Column (c) reads the K-1.** "Enter the amount as shown on the Schedule K-1 ... you received" (`lines-8-through-11-inconsistent-treatment::b03`). Done: an item that names a K-1 box (`k1Box`) reads that box of the K-1 fact, so the amount has one source. A box the K-1 prints twice, prints as a statement only, or does not print is a gap. An item that names no box states the amount. No dollars.
6. **Columns (d) and (e) for "Treatment of item" alone.** "If you check only 'Treatment of item,' you don't need to complete columns (d) and (e)" (`::b03`). "Don't need" allows either. Done: blank. No dollars.
7. **Negative amounts.** "Use parentheses around all amounts that are negative" (`::b05`). The sentence sits under column (e), and says "all amounts". Done: columns (c), (d) and (e) print a negative amount in parentheses. No dollars.
8. **Rounding.** The instructions say nothing about cents. Done: whole dollars by the Form 1040 rule, as every engine form; column (e) is the rounded (d) less the rounded (c). No dollars beyond cents.
9. **The identifying number.** The header asks "Identifying number"; the instructions say "Enter the legal name of the entity and identifying number on the appropriate lines" (`inconsistent-treatment::b01`), written for a filer that may be an entity. Done: the names on the return, and the SSN of the person the K-1 names (the spouse's on a joint return when the holding says the K-1 is the spouse's); the taxpayer's otherwise. No dollars.
10. **Line 5 with no schedule.** "Complete Parts I and II to the best of your knowledge" (`specific-instructions::b01`). Done: line 5 is needed only when the schedule arrived, and is blank for an entity that filed no return. Lines 4 and 6 are always needed. No dollars.
11. **Line 7.** Not explained ("Lines that aren't explained are self-explanatory", `specific-instructions::b01`). Done: 01/01/2025 to 12/31/2025; the engine prepares calendar-year returns only. No dollars.
12. **Line 2 from the K-1.** Done: an 1120-S K-1 checks (a), a 1065 K-1 checks (e) BBA partnership, a 1041 K-1 checks (b) or (c) from the fact's `isEstate`; a trust K-1 that does not say waits on the notice's `entityType`. A foreign trust statement is box (c). No dollars.
13. **Who may not file.** Done: each bar makes every content line a gap that says why (`whoMayNotFile.ts`): a partnership or a REMIC with an election out of BBA in effect (`who-may-not-file::b01`, `::b03`); a BBA partnership that received a notice of administrative proceeding (`::b02`), asked on a BBA partnership's notice; a REMIC with no more than one residual interest holder (`::b03`), asked on a REMIC's notice; an item that a Form 8986 from a BBA audit adjusts (`general-instructions::b01`), asked only when the return holds an audit Form 8986 of the same entity (EIN) and year (law audit 8082-F2, F4, F5, F6, 2026-12-03). The election out stays an answer that is not asked. Not done: an amount "limited by law" such as a passive loss (`::b01`). No dollars on Form 8082.
14. **The decision false with a notice recorded.** The return-side stop (below) reads the notice fact, not the must-file decision. With the decision false and a notice that reports a received K-1 differently, the K-1 still stops on the return. That is the safe side: the taxpayer said the K-1 is wrong. No dollars until the case is decided.
15. **Text that does not fit.** Column (a) holds three rows of 37 characters; the rest continues in Part III ("Line 8, column (a), continued: ..."). Part III holds 54 rows of 120 characters (the rules printed on page 2). More is a gap: the engine writes no continuation sheet. No dollars.
16. **The scenario's status.** `urien`'s S corporation extended its return, so it had filed no return by his due date. Done: its notice says "return_not_filed", so Part III reads "S corporation return not filed." (`part-iii-explanations::b01`) and line 5, "where pass-through entity filed its return", is blank. It was "not_received" with a service center before; column (b), (c), (d) and (e) do not change. No dollars.
17. **Part III prints over the rules.** Part III is one text box over 54 printed rules. The renderer writes its rows at about 9 points apart, and the rules are about 12.7 points apart, so later rows sit on a rule. It stays readable and nothing is cut off. Not now: the line spacing is the renderer's (`render/fillFromCatalog.ts`), shared by every form, and one widget cannot put text on each rule. No dollars.
18. **An estimated K-1 with a section 199A statement.** `urien`'s estimates hold no box 17 code V statement, so his return claims no QBI deduction; the engine reads QBI only from the statement ("The S corporation will provide the information you need to figure your deduction", `irs-1120sk1-inst-2025::sec::box-17-other-information::b11`). Not now: a Part II item for an estimated statement amount would name box 17 code V, which the K-1 prints as a statement only, so columns (c) and (d) are a gap (item 5). Reading a statement field is part of the K-1 override below. No dollars on Form 8082; the QBI deduction is the return's.

### The return and the K-1 (done now: a named gap; the override is a pattern change)

The engine holds a K-1 as printed (`facts/kinds/scheduleK1.ts`), and the K-1 instructions say the same: "Don't change any items on your copy of Schedule K-1" (`irs-1120sk1-inst-2025::sec::general-instructions::b03`). A notice of inconsistent treatment means the return uses the owner's amounts instead: "prepare your return using the treatment or amounts you determine are correct" (`irs-8082-inst-2025::sec::part-ii-inconsistent-or-administrative::b01`). The engine has no override of a K-1 item. So:

- **No schedule arrived (`k1Status` "not_received" or "return_not_filed").** The K-1 fact holds the owner's estimates, the return reports them, and column (d) reads the same boxes. The return and the form agree (scenario `urien`).
- **The schedule arrived, and the notice changes a box's amount.** Done (law audit 8082-F1, 2026-12-03): an item that names a K-1 box, checks "Amount of item" and not "Treatment of item", and states column (d) gives the return that box at column (d) (`passThrough/items.ts`, `k1AsReported`). Every item, loss limit, route and credit read before the limits (Form 3800 and the credit forms) takes the owner's amount; an item the schedule left out adds its box. The K-1 fact stays as printed, so column (c) still reads it.
- **The schedule arrived, and the notice changes a treatment, or an item names no single K-1 box.** The engine cannot apply it. Done: the K-1 stops in the pass-through layer (`passThrough/routing.ts`, `reportedDifferentlyReason`). Every line it would reach is a gap that names Form 8082, and AGI holds no amount. Not covered: a credit item whose treatment changes, read before the loss limits by a credit form, still takes its amount (the amount is not in dispute); and Form 8911 reads K-1 box code AO by box, not through the items, so it takes the printed amount.
- **No K-1 fact at all (a REMIC's Schedule Q).** The return holds nothing for the entity. Done: columns (d) and (e) are gaps.

## Pattern change

### Proposals for a discussion

- **An override of a K-1 treatment.** The amount override is done (above). A change of treatment (a capital loss reported as ordinary) still stops the K-1: it would need a notice item to name the item type it becomes. This changes how K-1 facts are evaluated, so it waits for a person.
- **The K-1 fact as estimates.** With no K-1 by the due date, the engine stores the owner's estimates in the K-1 fact, and the notice's `k1Status` says so. The K-1 fact's own comment says "the boxes as printed". A flag on the K-1 fact (`estimated: true`) would say it there, for every reader. It changes a fact kind other forms read, so it waits for a person.

## Second opinions

- **Published examples.** None with numbers for a notice of inconsistent treatment: the instructions' worked figures are the AAR's imputed underpayment. A web search for a filled-in form found only the blank forms of earlier years. Not compared.
- **PolicyEngine-US.** It fills no forms and models no Form 8082. A code search of the repository (main at `8769cc75bc`, 2026-11-28) for "8082" and "inconsistent treatment" found no variable or parameter for the form. Not compared.
- **IRS Direct File.** No checkout in this worktree. Not compared.
- **Blind fill (2026-11-28).** A preparer filled 14 cases from the blank form and the instructions only: amounts, the treatment-only items, an omitted item, no K-1, five items on two copies, a loss changed to income, and cents. Every cell matched the engine, so no line changed. The preparer's doubts are items 6 (treatment only: (c) filled, (d) and (e) blank) and 8 (cents) above; the others change no dollars.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header: name, identifying number | stated rule; the spouse's number is own reading (item 9) |
| Line 1(a) | stated rule |
| Line 1(b), items A to E | stated rule: blank for an individual (item 1) |
| Line 2 | stated rule, from the K-1's form (item 12) |
| Lines 3 to 6 | stated rule (`lines-2-through-6::b01`); line 5 own reading (item 10) |
| Line 7 | own reading (item 11) |
| Part II column (a) | stated rule; widths own reading (item 15) |
| Part II column (b) | stated rule (`::b02`) |
| Part II columns (c), (d), (e) | stated rule; reading the K-1 box is own reading (item 5); (d) is a gap with no K-1 fact |
| Part III | stated rule; order and copy own reading (items 3, 4) |

No published example with numbers exists for this form.
