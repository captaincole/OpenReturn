# Form 4797: doubts and defaults

Each item says where the form and its instructions do not settle a rule, the
default the engine applies, and whether the default can change a dollar amount.

1. **Section 1252 percentage: Pub. 225's example is one year off.**
   Source: "80% if the farmland was disposed of within the 6th year after it was
   acquired ... 20% if disposed of within the 9th year"
   (irs-4797-inst-2025::sec::line-27::b01). Pub. 225: land acquired January 19,
   2017, sold October 5, 2025, "40% because you sold the land within the eighth
   year" (irs-pub-225-2025::sec::other-gains::b02). By the 4797 count, that sale
   is in the 9th year (20%).
   Default: the 4797 instructions' count, from the day after acquisition
   (part-i::b01). The unit test checks the example's arithmetic one year earlier.
   Changes dollars: yes (20% or 40% of the expenses).

2. **Line 26c below zero.** Source: "Subtract line 26a from line 24. If ... line
   24 isn't more than line 26a, skip lines 26d and 26e" (the form, line 26c).
   Default: line 26c prints at least 0. Changes dollars: no (26d and 26e are skipped then).

3. **Line 26d and an after-1975 excess of straight line.** Source: "If straight
   line depreciation exceeds the actual depreciation for the period after 1975,
   reduce line 26d by the excess" (line-26d::b01).
   Default: the fact holds line 26d already reduced. Changes dollars: no.

4. **Part IV with more than one property in a column.** Source: "figure the
   recapture amounts separately for each property. Show these calculations on a
   separate statement" (part-iv::b01).
   Default: lines 33 and 34 print the column totals; line 35 adds each property's
   recapture, at least 0. Changes dollars: only when one property's line 34 is
   more than its line 33.

5. **Part IV line 35: where it goes.** Source: "enter the recapture amount as
   'other income' on the same form or schedule on which you took the deduction"
   (line-35::b01). Default: the engine carries it to Schedule C line 6 of the
   business the fact names. Any other schedule (E, F, Form 2106) makes that
   column's line 35 a gap. Changes dollars: no (a gap, not a guess).

6. **Lines 1b and 1c.** Source: line 1b is the gain "on lines 2, 10, and 24",
   line 1c the loss "on lines 2 and 10" (line-1b::b01, line-1c::b01).
   Default: 1b adds partial dispositions' gains from Part I, Part II and Part III
   line 24; 1c adds their losses from Parts I and II, as a positive amount.
   Changes dollars: no (information lines).

7. **Line 11 when line 7 is exactly 0.** Source: "If line 7 is zero or a loss,
   enter the amount from line 7 on line 11." Default: line 11 is blank at 0.
   Changes dollars: no.

8. **Lines 3, 14 and 18a (Form 4684); lines 4, 5, 10, 15 and 16 (Forms 6252
   and 8824).** Form 4684 Section B is not modeled. Default: lines 3, 14 and
   18a are unsupported. Changes dollars: no (a gap). Lines 4, 10 ("From Form
   6252") and 15 take Form 6252 (6252/totals.ts); a Form 6252 gap makes its
   line and lines 7–18b a gap, and a Form 6252 that waits leaves lines 4,
   7–12, 15, 17 and 18b blank. An installment sale's property is not placed in
   Part III in its year of sale (6252/QUESTIONS.md, Proposals). Lines 5 and 16
   take Form 8824's amounts (`federal/8824/QUESTIONS.md`); an exchange amount
   the engine cannot carry makes lines 5, 16 and 7–18b a gap.

9. **A K-1 section 1231 item** (1065 box 10, 1120-S box 9; line-7::b01). The
   pass-through layers have no route for it. Default: lines 7–18b and Schedule D
   line 11 and Schedule 1 line 4 are a gap. Changes dollars: no (a gap).

10. **QBI: the split of line 11 or 12 among activities.** "Ordinary business
    income or loss is generally included in QBI ... a section 1231 gain or loss
    is only includible in QBI if it isn't capital gain or loss"
    (irs-8995-inst-2025::sec::determining-your-qualified-business::b06). Each
    sale fact names its activity: a Schedule C business (`businessId`), a rental
    (`rentalId`), or none (`businessId: "none"`). A Schedule C business, or a
    QBI rental, takes the ordinary part of its sales: its Part II rows, its Part
    III recapture (line 13), and line 11 or line 12 when its properties alone
    have section 1231 amounts. A section 1231 gain that ends as capital gain
    (line 9, or line 7 with no line 8) stays out. A sale with no answer, or one
    that names an activity not on the return, is asked again while the return
    has a business or a rental; the QBI waits. Open: when line 11 or 12 holds
    an amount and the section 1231 amounts come from two or more activities, the
    text does not say how the ordinary part splits. Default: that activity's QBI
    is a gap (`activities.ts` SHARE_GAP). Changes dollars: no (a gap). Berelain:
    every sale is the shop's, so line 12's 15,000 is the shop's QBI, and Form
    8995 line 15 is 17,746 (the line 14 limit; line 10 is 18,416).

11. **Net investment income: Form 8960 line 5b.** Line 5a takes Form 1040 line
    7a and Schedule 1 line 4. Line 5b takes out "Gain or loss from the sale of
    property held in a non-section 1411 trade or business"
    (irs-8960-inst-2025::sec::line-5b-net-gain-or-loss-from-disposition-of::b01),
    one net amount per business on the Lines 5a–5d Worksheet, lines 2(a) and
    2(b) (::b05). A business's net amount is the total of its properties on
    lines 2, 10 and 24, whatever line 8 makes ordinary: lines 7 to 18b keep the
    sum. Default: a Schedule C business with line G "Yes" is such a business
    (as on line 4b); its sales come out (`8960/line5b.ts`). A passive business's,
    a rental's and a sale of no business stay in NII. Gaps: a rental that line
    4b takes out as a nonpassive trade or business (its sale is not modeled),
    and a capital loss carried in from 2024 (worksheet line 2(h) is last year's
    line 2(i), which no fact gives). Not modeled, no fact: formerly passive
    losses (2(c)), installment payments (2(d)), NUA (2(e)), and substantially
    appreciated property recharacterized as portfolio income (::b01, item 2).
    Who Must File now counts the Form 4797 net gain in the MAGI bound, and a
    sale that no business with line G "Yes" made as investment income. Changes
    dollars: no for the figured cases.

12. **The Unrecaptured Section 1250 Gain Worksheet.** Lines 4 and 12 take Form
    6252's section 1250 property (6252/lines.ts); line 10 and the rest of line
    12 have no fact (a partnership interest, other section 1250 property not in
    Part I): 0. Line 5 or 11 from a K-1, or line 14 (a 28% rate gain: a K-1 or
    Form 1099-DIV box 2d), makes Schedule D line 19 a gap. Line 11 takes Form
    1099-DIV box 2b. Without Form 4797 the worksheet is not figured (as before).
    Changes dollars: no for the figured cases.

13. **The Schedule D Tax Worksheet** replaces the QDCG worksheet on Form 1040
    line 16 only when Schedule D line 19 has an amount. Schedule D line 18 is
    unsupported, so it counts as 0 there. Form 6251 Part III (lines 13, 15, 20,
    27) is a gap then: its AMT worksheets need the AMT basis (line 2k). Changes
    dollars: no for the figured cases.

14. **The EIC.** A Form 4797 filer uses Pub. 596 Worksheet 1, whose Form 4797
    lines are not modeled: the EIC is a gap. Changes dollars: no (a gap).

15. **Facts stated, not checked.** The split of a price between land and
    building (by fair market value, depreciable-property-and-other-property::b01),
    the depreciation "allowed or allowable", and the additional depreciation are
    the taxpayer's statements. Changes dollars: yes, if a statement is wrong.

16. **Owner on a joint or separate return.** A sale fact names no owner; every
    sale is the return's. Changes dollars: on a separate return with a spouse's sale.

17. **More than four rows in a part.** The paper has four rows on line 2, four
    on line 10 and four Part III columns. "If you have more than four
    properties to report, use additional forms"
    (irs-4797-inst-2025::sec::part-iii::b01). Default: the form repeats
    (`copies.ts`); each part counts on its own, and copy n holds rows 4n to
    4n + 3. The instructions give no rule for the totals on an additional
    form, and none for the rows of lines 2 and 10 (the Part III sentence is
    the only one). Default: lines 1a–1c, 6–18b and 30–35 print on the first
    copy only and add every property; line 30's own label is "Total gains for
    all properties". The synthetic alanna scenario has five Part III
    properties. Changes dollars: no.

18. **Not modeled (no fact):** a section 121 exclusion on a home used for
    business, a QOF deferral, a mark-to-market trader's line 10 and 1099-B
    proceeds on line 1a, section 1244 stock, depreciable property held for
    investment (Form 8949), a casualty or theft portion of line 32 (Form 4684
    line 33), an installment sale's Part III.

19. **An abandoned or retired portion of a MACRS asset (an old roof).** The
    chart puts depreciable real property "Sold or exchanged at a loss" in Part I
    (where-to-make-first-entry-for-certain-items::b01). A retirement with no
    proceeds is not a sale or exchange: "Deduct the loss from a qualifying
    abandonment of business or investment property on line 10" (line-10::b01),
    and "A loss from an abandonment of business or investment property that is
    not treated as a sale or exchange is generally an ordinary loss"
    (irs-pub-544-2025::sec::partial-dispositions-of-macrs::b02). Default: the
    sale fact's `abandoned` puts the property on line 10; a gain on an
    abandonment is a gap. Without the answer, a $0 sale at a loss stays in
    Part I. Changes dollars: yes, in later years (a Part I loss is a
    nonrecaptured section 1231 loss on a later line 8), and this year when
    Part I also has a gain.

20. **Low-income housing: when the month count starts.** Pub. 544 counts "each
    full month the property was held over 100 full months"
    (irs-pub-544-2025::sec::applicable-percentage::b02). Default: the holding
    period starts the day after acquisition (part-i::b01). Changes dollars:
    1% of line 26b's base when a sale falls on a month boundary.

21. **One Form 1099-S for several sales.** The amount realized is split
    between the properties by fair market value
    (irs-4797-inst-2025::sec::depreciable-property-and-other-property::b01).
    Default: a sale takes box 2 as its price only when it alone names the form;
    when two or more sales name it, each states its own price, or the form is a
    gap. Changes dollars: no (a gap, not a guess).

22. **A loss on an asset of a passive activity (done 2026-12-02, 8582
    Proposal A).** "If you have an overall loss from passive activities and you
    report a loss on an asset used in a passive activity, use Form 8582 ...
    before entering it on Form 4797"
    (irs-4797-inst-2025::sec::passive-loss-limitations::b01); "Enter any allowed
    losses for Form 4797 ... on the appropriate line. ... On Form 4797, enter
    'PAL' to the left of the entry space (for example, line 2 or line 10)"
    (irs-8582-inst-2025::sec::how-to-report-allowed-losses::b05). Rule now: a
    passive rental's loss on line 2 or 10 is entered as Form 8582 allows it,
    Part VIII column (c) or Part IX column (e), with "PAL" before column (a)
    (`passiveLimit.ts`). The form reads Form 8582's own allocation at
    evaluation; its resolver keeps every loss in full, which Form 8582 Parts IV
    and V read. Choices and gaps:
    - Several loss rows of one activity on one line share the unallowed loss
      by the size of each loss, the last row the remainder, as Parts VII and IX
      share. Changes dollars: no (the line's total is the same).
    - Columns (b) to (f) still print the sale, so column (g) differs from (d) +
      (e) − (f) on a PAL row. "FPA" before a passive activity's gain
      (how-to-report-allowed-losses::b05) is not printed. Changes dollars: no.
    - Gap: the allowed loss could turn line 7 into a gain (another Part I gain
      on the return). Schedule D line 11, the line 8 answer and the section
      1250 worksheet read the resolver's lines, so lines 7–18b are a gap then.
    - Gap: Form 8582 line 6 with a passive rental's Form 4797 amount
      (`8582/magiGap.ts`) reaches lines 7–18b through Form 8582 line 9.
    - Gap: a Schedule C business the owner did not materially participate in,
      with a loss, while Form 8582 files: the engine does not put it on Form
      8582 (8582 Proposal C).
    - A passive rental's Form 4797 loss files Form 8582 by itself (4797-F3,
      2026-12-11), so a rental with no Schedule E expenses is limited too.
    - A business with some investment not at risk: Form 6198 line 2b takes
      the business's sales, and its disallowed part comes off the loss rows
      before the passive limit (`atRiskLimit.ts`, 4797-F2, 2026-12-11).
    - A loss of a nonpassive business, or of no activity, stays in full. QBI
      (`qbi/form4797.ts`) is a gap for the sales while a loss is limited.
    Changes dollars: yes (the allowed loss instead of a gap).

23. **California Schedule D (540) with a Form 4797 gain.** Line 10 (federal
    1040 line 7a) holds the section 1231 gain that goes to federal Schedule D
    line 11; line 11 holds only the capital asset sales. A gain that is the same
    on both returns needs no adjustment (ca-540-sched-d1-inst-2025::sec::a-purpose::b01),
    but the instructions name no Schedule D (540) line for California's section
    1231 gain, and the engine has no Schedule D-1. Default: when Schedule D (540)
    files and Form 4797 sends an amount, or a gap, to federal Schedule D line
    11, lines 12a and 12b are a gap. Changes dollars: no (a gap).

24. **"Partial Disposition Election" does not fit column (a).** "Elective
    partial dispositions ... include the words 'Partial Disposition Election'
    in the description" (partial-dispositions-of-macrs-property::b02). The
    blank PDF's line 2 and line 10 column (a) is 122 pt wide with a fixed 8 pt
    font, about 30 characters; the words alone are 28. The value holds the
    words, but the printed PDF clips them (berelain's HVAC row). Not fixed: the
    renderer prints every text field at the PDF's own font size, and a smaller
    font for long text is a change to every form. Changes dollars: no.

25. **Schedule C line 30, Simplified Method Worksheet line 1 (done
    2026-12-11, schedule-c-F19).** The limit reads each sale's gain or loss
    from the sale facts (`saleAmount.ts`, `schedule-c/homeOfficeSales.ts`): a
    real property sale states `partOfHome`; its gain is line B, every other
    sale's loss is line D. Form 8829 line 8 the same. Changes dollars: yes, for
    a home office whose line 30 is limited.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header | stated rule |
| Lines 1a–1c | stated rule |
| Line 2 and line 10 rows | stated rule |
| Lines 3, 14, 18a | unsupported (Form 4684 Section B) |
| Lines 4, 15, line 10 "From Form 6252" | stated rule (Form 6252 line-26::b01, line-25::b01) |
| Lines 5, 16 | stated rule (Form 8824 lines 21 and 22) |
| Lines 6–9, 11–12 | published example with numbers (4797 line 8, Pub. 544) |
| Lines 13, 17, 18b | stated rule |
| Lines 2 and 10 (a), (g) with a passive loss | stated rule (8582 how-to-report-allowed-losses::b05); several rows of one activity own reading (item 22) |
| Lines 19–24 | published example with numbers (Pub. 544 truck) |
| Line 25 (section 1245) | published example with numbers (Pub. 544 truck) |
| Line 26 (section 1250) | stated rule; 26b low-income percentage from Pub. 544's examples with numbers; 26c floor own reading |
| Line 26f | stated rule (corporations only: blank) |
| Line 27 (section 1252) | published example with numbers (Pub. 225), year count own reading (item 1) |
| Line 28 (section 1254) | stated rule |
| Line 29 (section 1255) | stated rule |
| Lines 30–32 | stated rule |
| Lines 33–35 | published examples with numbers (Pub. 946); several properties own reading (item 4) |

## Second opinions

- **Blind fill** (15 cases from the blank form and instructions only): every
  line matched but one. The retired roof (case 14) went to line 10; the engine
  put it in Part I. The text sides with line 10 (item 19), and the engine now
  takes the `abandoned` answer.
- **PolicyEngine-US 2.153.8** (commit b3edc0446b): it does not model Form 4797.
  Its Form 4797 gain (`other_net_gain`) and the unrecaptured section 1250 gain
  before losses are inputs, so Parts I to IV have nothing to compare. Its
  Unrecaptured Section 1250 Gain Worksheet lines 13–18 (the losses of lines
  14–16 netted, line 18 at least 0) match `worksheets/unrecapturedSection1250.ts`.
  Its Schedule D Tax Worksheet line 19 amounts (the top of the 24% bracket,
  2025: 197,300; 394,600 joint and surviving spouse) and the 25% rate on
  unrecaptured section 1250 gain match `worksheets/scheduleDTax.ts`. No
  disagreement.
- **IRS Direct File:** the repo names no checkout, and Direct File does not
  support Form 4797. Not compared.
