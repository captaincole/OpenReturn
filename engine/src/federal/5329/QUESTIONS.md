# Form 5329: open questions

Doubts with no conflicting text. Each says the source, the default the engine
applies, and whether it changes dollars. The rule decisions are in DECISIONS.md.

## Doubts

1. **Roth IRA contributions always file Part IV.** The Roth limit turns on the
   modified AGI (Pub. 590-A Worksheet 2-1, from Form 1040 line 11a), and no
   resolver sees AGI. So any stated Roth contribution files Form 5329, and
   Schedule 2, even when the tax is 0. Source: irs-5329-inst-2025::sec::line-19::b01.
   Default: over-file. No dollars change; an extra form with zeros files.
2. **The year-end Roth IRA value is asked whenever Part IV applies**, for the
   same reason: the resolver cannot tell whether line 24 is above 0. No dollars.
3. **A Coverdell ESA limit with no stated contributor maximum is $2,000.**
   Source: irs-5329-inst-2025::sec::line-27::b01 ("the smaller of $2,000 or the
   sum of the maximum amounts the contributor(s) ... are allowed"). Default: no
   contributor's modified AGI lowered it. Changes dollars only when one did.
   The rule that no one may contribute after the beneficiary turns 18 is not
   checked; the stated maximum carries it.
4. **Line 11 leaves out code 4 distributions.** Source: ::line-11::b01, "any
   withdrawals from your traditional IRAs". An IRA inherited from someone other
   than a spouse is not the person's own IRA, so it does not absorb the
   person's excess. Changes dollars when an inherited IRA pays out.
5. **Line 11 takes line 12 off the 1099-R amounts.** Source: ::line-11::b01,
   "Don't include any withdrawn contributions reported on line 12". The engine
   takes the returned excess to be inside a 1099-R amount that it counts in
   income (Form 1040 line 4b). If the 1099-R's box 2a already left it out, line
   11 is low by that amount, and so is the absorbed excess.
6. **Form 2210 line 2 subtracts the first form's excess taxes only.** Source:
   irs-2210-inst-2025::sec::line-2::b01, "Line 8 (additional tax on
   distributions only)". Form 2210 reads fields, and fields are the first Form
   5329's. On a joint return whose second form has an excess-contribution or
   accumulation tax, line 2 is high by that tax. Part IX counts as not "on
   distributions": its tax is on a distribution not taken.
7. **Schedule 1 line 20 and Form 8889 line 13 read the first Form 5329.** Both
   are the taxpayer's lines in the engine (line 20 is a gap on a joint return;
   Form 8889 is the taxpayer's), and the taxpayer's form comes first.
8. **Part VII repeats Form 8889's arithmetic** (healthAccounts.ts). A unit test
   compares it with the evaluated Form 8889 (evaluateParts.test.ts). Lines 7
   and 10 of Form 8889 are not figured there, so Part VII treats them as 0.
9. **Excess employer HSA or Archer MSA contributions are a gap.** Source:
   irs-8889-inst-2025::sec::excess-employer-contributions::b01: "If the excess
   was not included in income on Form W-2, you must report it as 'Other
   income'". The engine adds no such income, so line 39 or 47 stops.
10. **The waiver statement is asked for but not printed.** Source:
    ::lines-54a-and-54b::b02: "attach a statement of explanation" and enter
    "RC" and the amount on the dotted line. The catalog has no field for the
    dotted line, so the PDF shows only the reduced line 54a or 54b.
11. **The 50-or-older test counts a January 1, 1976 birthday as 50.** It uses
    the day-before-the-birthday rule (birthDate.ts). Schedule 1's IRA
    worksheet uses the birth year alone. One day of birthdays differs.
12. **Part VI with two Archer MSA holders is a gap.** The engine figures one
    Form 8853, so the part cannot tell whose contributions are whose. The test
    counts Medicare Advantage MSA holders too.

## Proposals for a discussion

1. **Read Form 1099-Q and Form 1099-QA** (a new family of input documents).
   Part II needs the taxable earnings of a Coverdell ESA, QTP or ABLE
   distribution (Pub. 970's worksheet), and Schedule 1 lines 8z and 8q need
   them too. Until then a stated taxable distribution makes Part II a gap.
2. **AGI for the resolvers.** Part IV's must-file and its year-end value
   question would be exact with a floor on the modified AGI before the lines
   settle, or with a way for a copied form to leave the return after them
   (filesOnlyWithAmountOn reads only the first copy).
3. **Form 8853 line 5 takes an absorbed prior excess** (::line-35::b01). The
   engine's Form 8853 figures its lines in its resolver, so Part VI is a gap
   when this year's room absorbs part of last year's excess. The change is
   one input to Form 8853's Section A.
4. **Form 8889 as pure functions.** Part VII repeats lines 2–16; a shared
   module in the 8889 folder would remove the copy.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Header name, SSN, amended box | stated rule |
| Header address, preparer block | stated rule (filed alone only) |
| Part I, lines 1–4 | published example with numbers (unchanged) |
| Part II, lines 5–8 | stated rule (blank); a stated taxable distribution is a gap |
| Part III, lines 9–17 | published example with numbers (Pub. 590-A, Paul Jones; Worksheet 1-5) |
| Part IV, lines 18–25 | published example with numbers (Worksheet 2-2; the line 20 example) |
| Part V, lines 26–33 | published example with numbers (Pub. 970) |
| Part VI, lines 34–41 | stated rule; own reading for line 39 (5329-2) |
| Part VII, lines 42–49 | stated rule |
| Part VIII, lines 50–51 | stated rule |
| Part IX, lines 52a–55 | stated rule; own reading for the waiver (5329-3) |
