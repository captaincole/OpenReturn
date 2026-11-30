# Form 6781: open questions

Doubts with no conflicting text. Decisions with two texts are in `DECISIONS.md`.

1. **Box D, the limits the engine does not check.** The net section 1256 contracts loss is the smaller of the losses over the gains plus $3,000 ($1,500 married filing separately), or "The total you would figure as your short-term and long-term capital loss carryovers to 2026 if line 6 of Form 6781 were zero" (`irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02`). The carryback is also limited by each carryback year's Schedule D line 16 and must not make a net operating loss (b02, b03). The engine checks the first limit only. The filer states the amount (`capital_gains.form_6781_loss_carryback`); an amount above the first limit is a gap on lines 6 to 9. Changes dollars: yes, when a stated amount breaks a limit the engine does not check.
2. **Box D, when Cade asks.** The answer is a missing input only when the engine figures a net section 1256 contracts loss above 0 (line 5 is a loss of more than $3,000, or $1,500). With a smaller loss, line 6 is -0- and box D stays unchecked: there is nothing to elect. Changes dollars: no.
3. **Box D with a 60/40 Part II loss.** A non-section 1256 loss that enters Part I through line 4 (DECISIONS.md, 6781-2) counts in line 5, and so in the net section 1256 contracts loss. The box D text speaks of "losses from section 1256 contracts". Default: line 5 decides. Changes dollars: only for a carryback with such a loss.
4. **Boxes A, B and C together.** The form says "Check all applicable boxes" (`face-header::b01`); Publication 550 says "You can choose only one of the three elections" (`irs-pub-550-2025::sec::mixed-straddle-elections::b02`), which reads as one election for each straddle. The engine checks each box as stated. Any checked box makes a Part II row that takes the general rule (`section_1256` or `sixty_forty`) a gap on line 4, because the general rule applies only "If you don't make any of the elections described in box A, B, or C" (`general-rule-for-straddles::b01`) and the engine cannot tell which straddle an election covers. Changes dollars: no (a gap, not a value).
5. **Box A.** With box A the section 1256 part of a mixed straddle is reported in Part II "instead of in Part I" (`box-a-mixed-straddle-election::b01`). Its row states its own character (short or long term), and the 1099-B box 11 amount it removes from Part I is a stated line 4 item (`capital_gains.form_6781_adjustment.<slug>`). Box B: the net gain or loss goes in Part I as a contract fact, or on Form 8949 (`box-b-straddle-by-straddle::b02`). Box C: the annual account net gain or loss goes in Part II as rows of their own character; the 50% and 40% limits (`irs-pub-550-2025::sec::mixed-straddle-elections::b08`) are the filer's figuring. Changes dollars: no; the filer states the amounts.
6. **A box C election alone files the form.** "To make this election, check box C and attach to your return ... the statement required" (`box-c-mixed-straddle-account::b01`). A stated box C election with no amount files Form 6781 with only box C checked. Changes dollars: no.
7. **Column (f) and a loss carried from 2024.** "Include in this column any loss not allowed in the prior year to the extent of the unrecognized gain" (`line-10-column-a::b01`). Read as: the carried loss is added to column (f); column (g) then limits it again. A carried loss with no price or basis is a row of its own, with columns (d) and (e) blank. Changes dollars: no.
8. **A gain row of a section 1256 part.** Publication 550: enter "your gain (line 12, column (f)) in Part I ... Do not include it on line 11 or 13" (`mixed-straddle-elections::b01`). The row prints on line 12 and stays off lines 13a and 13b; its gain is already on line 1. Changes dollars: no.
9. **Part III, who completes it.** "Don't complete Part III if you don't have a recognized loss on any position (including section 1256 contracts)" (`part-iii::b01`). The engine sees a loss only on Form 6781: a line 1 row with a loss, or a line 10 row with column (h) above 0. A loss on Form 8949 alone leaves Part III blank. Part III lists only positions whose value is more than their basis, so column (e) is never -0-. Changes dollars: no (a memo entry).
10. **Collectibles.** A long-term collectibles gain or loss from Part II goes on line 3 of the 28% Rate Gain Worksheet (`line-13b::b01, b02`). The engine does not figure that worksheet, so such a row makes line 11b or 13b a gap. Changes dollars: no (a gap).
11. **Rows the form has no room for.** Line 1 prints 3 rows, lines 10 and 12 two each, line 14 three. Part II says "Attach a separate statement listing each straddle and its components" (`face-part-ii::b01`), but no instruction says what the printed rows show when there are more. Each row of a full table is a gap; the totals count every row. Changes dollars: no.
12. **Dates.** Columns (b) and (c) print the date as stated (MM/DD/YYYY). The boxes are narrow.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 1, lines 2–3, 5, 7–9 | published example with numbers |
| Line 4 | stated rule (DECISIONS.md, 6781-1, 6781-2) |
| Line 6, box D | stated rule; limits in question 1 |
| Boxes A–C | stated answer |
| Line 10 columns (f)–(h) | published example with numbers (Pub. 550 loss deferral) |
| Line 10–12 other columns | stated answer |
| Lines 11a–13b | stated rule (lines-11-and-13::b01) |
| Part III | stated rule; own reading in question 9 |
| Rows past the printed ones | unsupported (question 11) |
