# Questions: Schedule H (Form 8865)

Schedule H (Rev. November 2018) reports the events of the year for property under the gain deferral method of section 721(c). It is an information schedule: no amount on it reaches another form.

## What the engine reads

- `foreign_partnership.<slug>.schedule_h`: the events (`facts/kinds/foreignPartnershipGainDeferralEvents.ts`). One fact per partnership; one copy per fact that states an event.
- `foreign_partnership.<slug>`: the partnership's own fact (`facts/kinds/foreignPartnership.ts`), for the name, EIN, reference ID, the owner of the interest and the filing-year answers. A copy whose partnership fact is missing, or has no `gainDeferral`, waits on that key.
- `foreign_partnership.<slug>.schedule_g`: the same partnership's Schedule G fact (`facts/kinds/foreignPartnershipScheduleG.ts`), for column (a). Each event names its property by the property's `id` there; the engine prints the line Schedule G's own order gives it (`lineOfProperty` in `federal/8865-schedule-g/lines.ts`). A copy whose Schedule G fact is missing or lacks an answer waits on that key: column (a) and the Part VI entries that name a line stay blank.

## Links to other forms

- **Form 8865** (`federal/8865`): Schedule H attaches to it. Its Category 1 includes "a U.S. transferor who must report certain information for a section 721(c) partnership ... by filing Schedule G and, in certain circumstances, Schedule H" (`irs-8865-inst-2025::sec::who-must-file::b03`). Schedule H does not check that Form 8865 files.
- **Schedule G (Form 8865)** (`federal/8865-schedule-g`): joined for column (a). "For Parts I–III and V, enter in column (a) the line number for the section 721(c) property from Schedule G, Part I. If the impacted section 721(c) property is listed on an attached statement to Schedule G, Part I, enter the line number from the attached statement" (`schedule-h-form-8865-acceleration::b01`). The event names the property's id on the Schedule G fact, and the line comes from Schedule G's order (descending value at contribution, `general-instructions-2::b01`); lines 5 and later are the attached statement's lines in the same order. Part IV's supporting schedule names its properties the same way. An id that no Schedule G property has, or that two share, makes that row a gap in every column, with the reason; a row past the third makes its Part VI entry the gap. There is no fallback to a stated line: Schedule H has no column (a) without Schedule G, which the same U.S. transferor files for every year the method applies (`schedule-g-form-8865-statement::b01`). Not joined yet: nothing checks that the column 7 boxes, the Part II gains (columns (d), (e)) and `interestDisposedPercent` of Schedule G agree with these events; the scenarios bruan and jheran state both consistently.
- **Schedule G Part V lines 6a and 6b without an event.** The face says "If 'Yes' to any question 1 through 6b below, complete Schedule H" (`irs-8865-schg-face-2025::sec::face-part-v::b01`), but Schedule H has no part for an additional contribution, and the engine files Schedule H only for a fact with an event. Bryne answers 6a "Yes" with no event, so he files no Schedule H. A doubt with no dollars, for a person.
- **Form 8838-P** (`federal/8838-p`): it extends the time to assess tax for the same contributions. It reads its own fact (`section721cContribution.ts`); Schedule H reads none of it.
- **The gain.** The gain an acceleration event (Part I column (d)) or a section 367 transfer (Part V column (d)) makes the filer recognize is the filer's income. It is reported where a sale of that property is reported (Form 4797, Form 8949), from that sale's own facts. Schedule H only reports it and adds no second source. A gain with no such sale makes Form 1040 line 9 a gap (8865-schedule-h-F1). The bruan scenario states a Form 4797 sale for each Part I and Part V gain, so his Form 1040 carries them. The jheran scenario states none on purpose: his partnership is nonpassive, and Form 8960 line 5b cannot take a sale of a K-1 business's property out of net investment income.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in `DECISIONS.md`.

1. **8865-schedule-h-1, Part I column (e) for a section 734 distribution.** The section 734 increase, not 0 (`lines.ts`). The blind fill entered a third reading, the gain recognized (adjustment $60,000 less section 731(a) gain $15,000: $45,000), and the engine enters $60,000. The regulation rules the blind reading out: "the partnership will not increase its basis under § 1.721(c)-4(c)(2) by the amount of gain recognized by the U.S. transferor" (`cfr-26-2025::sec::s1.721(c)-5::d-3`). The open choice stays the decision's: the section 734 increase, or 0.
2. **8865-schedule-h-2, "separately in Part IV".** Successor events stay in Part III and section 367 transfers in Part V (`copy.ts`).
3. **8865-schedule-h-3, the base of Part IV's percentages.** Both are shares of the partnership (`lines.ts`).

The statute leaves all three to regulations (`usc-26-2025::sec::s721::c`). No statute text disagrees with the instructions; nothing for `docs/law-findings.md`.

## Should we do this now

No text conflicts in these. "Done" means the engine applies the default.

1. **Filing-year boxes.** Done: "Tax year of gain deferral contribution" is the partnership fact's `gainDeferral.contributionThisYear`; "Annual reporting" is `gainDeferral.methodAppliedThisYear`, which the Schedule A-2 rule defines as a prior-year contribution whose property the method still covers (`schedule-a-2-foreign-partners-of::b01`). The rule is Schedule G's (`filing-year::b01`), the same box on the same header. No dollars.
2. **Name of U.S. transferor.** Done: the filer, or the partnership the filer reports for as the U.S. transferor under Regulations section 1.721(c)-6(c)(2) (`treatedAsTransferor`; `who-must-file::b02`). The instructions give no rule for the box. No dollars.
3. **Successor U.S. transferor box.** Done: blank. A successor U.S. transferor is a domestic corporation (`part-iii-2::b02`; `cfr-26-2025::sec::s1.721(c)-5::c-2`, `::c-3`), so an individual filer never is one.
4. **Successor partnership box.** Done: a stated answer (`successorPartnership`).
5. **Amounts in dollars.** Done: "All amounts must be stated in U.S. dollars" (`specific-instructions::b01`). The remaining built-in gain is stated in dollars as a tax amount of the transferor; nothing is translated.
6. **The remaining built-in gain is stated.** Done: the engine does not compute the remedial allocations that reduce it (Schedule G Part II). Each event states the gain "that would have been allocated to the U.S. transferor" on a sale right before the event (`cfr-26-2025::sec::s1.721(c)-4::c-1`).
7. **Row order.** Done: Parts III, IV and V are in date order, as the instructions say; Parts I and II are in date order too, so one rule holds for every part. Events of one day keep the order recorded. No dollars.
8. **Citations in column (b).** Done: the engine adds "(Regs. sec. 1.721(c)-5(b)(6))" and the like from the stated paragraph, and "direct" or "indirect" for Parts IV and V, as the instructions ask (`part-i-3::b02`, `part-ii-2::b01`, `part-iii-2::b02`, `part-iv-2::b02`, `part-v-2::b03`). No dollars.
9. **Rows past the third.** Done: "If additional lines are needed ... attach a statement in the same format ... in Part VI" (`schedule-h-form-8865-acceleration::b01`). Each extra row is a Part VI entry that names its part, row and columns (`part-vi-2::b01`).
10. **Part IV's supporting schedule.** Done: "Attach a detailed supporting schedule to Schedule H that separately states each remaining section 721(c) property and its respective remaining built-in gain" (`part-iv-2::b02`). The engine writes it as one Part VI entry per Part IV row; each property prints rounded, and column (e) rounds the total once, so the printed parts can differ from the total by $1.
11. **Part VI past three rows.** Done as a named gap: the third row is unsupported and says how many entries there are. The engine writes no attached statement for any form.
12. **Long text.** Not now: a description wider than its box prints in a smaller font; the engine does not move it to Part VI ("Use Part VI if additional space is needed", `part-i-3::b02`). No dollars.
13. **Event dates.** Not now: a date outside the partnership's year is not checked; the taxpayer states the events of the year.
14. **The partial regulatory allocation.** Done: the gain is the allocation, up to the remaining built-in gain (`cfr-26-2025::sec::s1.721(c)-5::d-2`), and the basis rises by the gain (`::d-1`).
15. **The SSN prints without dashes.** Not now: the renderer prints digits only in every federal box typed `ssn`, as on Form 8838-P.
16. **Part I column (f) with no gain.** Done (found by the blind fill): the box is checked only for a partial event with a gain above 0. "Check the box if there is a partial acceleration event and the U.S. transferor recognizes a partial gain" (`part-i-3::b03`). A section 734 distribution whose section 731(a) gain covers the adjustment is a partial event (`cfr-26-2025::sec::s1.721(c)-5::d-3`) with no gain, so its row prints with the box empty. No dollars.
17. **Part V column (d), the share outside section 367.** Done (the blind fill agrees): the remaining built-in gain times the part of the property that no U.S. person is treated as transferring under section 367 ($800,000 × 25% = $200,000). The blind preparer named the whole $800,000 as another reading, but the instructions exclude "any gain or income recognized by the U.S. transferor pursuant to section 367 that is reported elsewhere on the return" (`irs-8865-inst-2025::sec::part-v-2::b03`), so no text supports it.
18. **Bruan's other forms.** Done for Schedule G: his Schedule G fact lists the sixteen properties his events name, so Schedule G files with him. Not now: a filer in his place would also file Form 8838-P and a Schedule K-1 (Form 8865); the scenario states no Form 8838-P contribution and no K-1 (`tests/scenarios/synthetic/bruan/README.md`).

## Pattern change: proposals for a discussion

- **Attached statements.** Before: Part VI past three rows is a named gap, because the engine writes no attached statement for any form. After: a statement page prints the rest, a mechanism every form could use (the same proposal as Form 8865 and Form 8838-P).
- **The gain on the filer's return.** Before: the gain of Part I and Part V reaches Form 1040 only through a separately stated sale, and nothing asks for that sale. After: Schedule H lists its gains as a pending check against the sale facts, a new link between facts that a person decides.

## Second opinions

- **PolicyEngine-US.** Not compared: it does not model section 721(c) or Form 8865. Checked 2026-11-29 on version 2.155.1 (commit c44636b2b7): no variable or parameter under `gov/irs` names section 721(c), the gain deferral method or Form 8865.
- **IRS Direct File.** Not compared: it supports no foreign partnership.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header: filer, partnership name, EIN, reference ID | Stated rule (the partnership's fact) |
| Header: filing-year boxes | Stated rule (`filing-year::b01`), own reading of the partnership fact (item 1) |
| Header: name of U.S. transferor, successor boxes | Own reading (items 2 to 4) |
| Part I (d), full and deemed | Stated rule (1.721(c)-4(c)(1), 4(b)(4)) |
| Part I (d), partial | Stated rule (1.721(c)-5(d)(2), (d)(3)) |
| Part I (e) | Stated rule; decision 8865-schedule-h-1 for a section 734 distribution |
| Part I (f) | Stated rule (`part-i-3::b03`): a partial event with a gain above 0 (item 16) |
| Column (a) of Parts I to III and V | Stated rule (`schedule-h-form-8865-acceleration::b01`): the line Schedule G gives the named property |
| Parts II and III | Stated answers with the stated citation rule |
| Part IV (c), (d) | Stated answers |
| Part IV (e) | Own reading (decision 8865-schedule-h-3) of 1.704-3(a)(7) |
| Part V (d) | Stated rule (1.721(c)-5(e)); the shape of 1.721(c)-7(b)(5), Example 5, which gives no dollar result |
| Part V (e) | Stated answer |
| Part VI | Stated rule for the entries; unsupported past three rows |

No published example with numbers exists for Schedule H, in its instructions, the regulations' examples or on irs.gov.
