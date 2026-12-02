# Form 5329: open questions

Each item is under one of three headings. Where two official texts conflict,
the rule is decided and logged in DECISIONS.md. A doubt with no conflicting
text says the source, the default the engine applies, and whether it changes
dollars. A larger change is a proposal for a discussion.

## Two texts conflict

Each is decided by the author, with a DECISION comment above the code and a
row in DECISIONS.md.

1. **5329-1: the Roth IRA limit in Pub. 590-A's example** (iraLimits.ts). The
   Worksheet 2-2 example prints $6,540; the text above it says $6,530. The
   engine follows the worksheet's arithmetic.
2. **5329-2: line 39 with an employer Archer MSA contribution** (accounts.ts).
   Form 5329 says line 2 over the limit; Form 8853 says line 2 less line 5.
   The engine follows Form 8853.
3. **5329-3: where the waiver comes off in Part IX** (partIX.ts). The form
   multiplies the shortfall by 25%; the waiver text puts the reduced result
   on the line. The engine takes the waived amount off the shortfall, then
   applies the rate.
4. **5329-4: self-employment compensation for the IRA limit**
   (iraCompensation.ts). The Form 1040 IRA Deduction Worksheet says "net
   earnings from self-employment", Schedule SE's term for 92.35% of the
   profit; Pub. 590-A and Pub. 560 say the profit itself. The engine follows
   Pub. 590-A: the profit less Schedule 1 lines 15 and 16. The engine's
   Schedule 1 line 20 (schedule-1/answerBindings.ts) reads Schedule SE line 6
   for the same worksheet line, so it finds less compensation than Form 5329
   does: $5,117 against $5,576 on a $6,000 profit. That is Schedule 1's rule;
   a follow-up there would bring the two together.

## Should we do this now

1. **Roth IRA contributions always file Part IV.** The Roth limit turns on the
   modified AGI (Pub. 590-A Worksheet 2-1, from Form 1040 line 11a), and no
   resolver sees AGI. So any stated Roth contribution files Form 5329, and
   Schedule 2, even when the tax is 0. Source: irs-5329-inst-2025::sec::line-19::b01;
   who files: ::who-must-file::b02 ("contributions ... exceed your maximum
   contribution limit"). Default: over-file. No dollars change; an extra form
   with zeros files. Not now: the fix is a pattern change (Pattern change 2).
   The tax review of 2026-12-01 found it again (a $6,000 Roth contribution
   on $79,000 of wages files a form of zeros and waits for the year-end value).
2. **The year-end Roth IRA value is asked whenever Part IV applies**, for the
   same reason: the resolver cannot tell whether line 24 is above 0. No
   dollars. Not now: the same pattern change.
3. **A Coverdell ESA limit with no stated contributor maximum is $2,000.**
   Source: irs-5329-inst-2025::sec::line-27::b01 ("the smaller of $2,000 or the
   sum of the maximum amounts the contributor(s) ... are allowed"). Default: no
   contributor's modified AGI lowered it. Changes dollars only when one did.
   The rule that no one may contribute after the beneficiary turns 18 is not
   checked; the stated maximum carries it. Done: the stated maximum is the
   answer for both cases.
4. **Line 11 leaves out code 4 distributions.** Source: ::line-11::b01, "any
   withdrawals from your traditional IRAs". An IRA inherited from someone other
   than a spouse is not the person's own IRA, so it does not absorb the
   person's excess. Changes dollars when an inherited IRA pays out. Done (the
   rule as read); a spouse who treats an inherited IRA as their own would need
   a stated answer, which no scenario has.
5. **Line 11 takes line 12 off the 1099-R amounts.** Source: ::line-11::b01,
   "Don't include any withdrawn contributions reported on line 12". The engine
   takes the returned excess to be inside a 1099-R amount that it counts in
   income (Form 1040 line 4b). If the 1099-R's box 2a already left it out, line
   11 is low by that amount, and so is the absorbed excess. Done (the rule as
   read); a 1099-R that leaves it out is rare.
6. **Form 2210 line 2 subtracts the first form's excess taxes only.** Source:
   irs-2210-inst-2025::sec::line-2::b01, "Line 8 (additional tax on
   distributions only)". Form 2210 reads fields, and fields are the first Form
   5329's. On a joint return whose second form has an excess-contribution or
   accumulation tax, line 2 is high by that tax. Part IX counts as not "on
   distributions": its tax is on a distribution not taken. Not now: a second
   copy's fields are not readable by another form (Pattern change 5).
7. **Schedule 1 line 20 and Form 8889 line 13 read the first Form 5329.** Both
   are the taxpayer's lines in the engine (line 20 is a gap on a joint return;
   Form 8889 is the taxpayer's), and the taxpayer's form comes first. Done: no
   case reads the second form while those lines are the taxpayer's.
8. **Part VII repeats Form 8889's arithmetic** (healthAccounts.ts). A unit test
   compares it with the evaluated Form 8889 (evaluateParts.test.ts). Lines 7
   and 10 of Form 8889 are not figured there, so Part VII treats them as 0.
   Not now: a shared module is Pattern change 4.
9. **Excess employer HSA or Archer MSA contributions are a gap.** Source:
   irs-8889-inst-2025::sec::excess-employer-contributions::b01: "If the excess
   was not included in income on Form W-2, you must report it as 'Other
   income'". The engine adds no such income, so line 39 or 47 stops. Not now:
   the income line belongs to Schedule 1 and Form 8889, other forms' rules.
10. **The waiver statement is asked for but not printed.** Source:
    ::lines-54a-and-54b::b02: "attach a statement of explanation" and enter
    "RC" and the amount on the dotted line. The catalog has no field for the
    dotted line, so the PDF shows only the reduced line 54a or 54b. Not now:
    the blank PDF has no widget there, and the engine prints no attachments.
11. **The 50-or-older test counts a January 1, 1976 birthday as 50.** It uses
    the day-before-the-birthday rule (birthDate.ts). Schedule 1's IRA
    worksheet uses the birth year alone. One day of birthdays differs. Not
    now: changing Schedule 1's rule is another form's change.
12. **Part VI with two Archer MSA holders is a gap.** The engine figures one
    Form 8853, so the part cannot tell whose contributions are whose. The test
    counts Medicare Advantage MSA holders too. Not now: Form 8853 is one form
    in the engine.
13. **Self-employment compensation for the IRA limit** (iraCompensation.ts).
    Done 2026-12-01, after the tax review: a Schedule C or F filer's
    compensation is the profit (Schedule SE line 3) less Schedule 1 lines 15
    and 16, as Pub. 590-A reads the IRA Deduction Worksheet's line 9 (decision
    5329-4). A profit under Schedule SE's $400 counts too. Schedule SE line 13
    is taken at its most (no wages under the wage base), so the compensation
    is never more than the true one; the two differ only when the compensation
    is far over $8,000. Before, any self-employment fact made the limit a gap. Still a
    gap when the known compensation is under the limit and the return has
    partnership self-employment earnings (K-1 box 14 code A, which the engine's
    Schedule SE does not take), alimony received, or an open Schedule SE (a
    spouse's business on a joint return).

## Pattern change

Each is a proposal for a discussion: the change is larger than this form.

### Proposals for a discussion

1. **Read Form 1099-Q and Form 1099-QA** (a new family of input documents).
   Before: a stated taxable Coverdell ESA, QTP or ABLE distribution makes Part
   II a gap, and Schedule 1 lines 8z and 8q have no rule for it. After: the
   engine reads the forms and figures the taxable earnings with Pub. 970's
   worksheet, for Part II and Schedule 1 both.
2. **AGI for the resolvers, or a copied form that can leave the return.**
   Before: Part IV files with any Roth contribution and asks for the year-end
   value, because the modified AGI is known only after the lines settle, and
   `filesOnlyWithAmountOn` reads only the first copy. After: a floor on the
   modified AGI before the lines settle, or a copy that leaves the return when
   its named lines hold no amount, files Part IV only with an excess.
3. **Form 8853 line 5 takes an absorbed prior excess** (::line-35::b01).
   Before: the engine's Form 8853 figures its lines in its resolver, so Part VI
   is a gap when this year's room absorbs part of last year's excess. After:
   one input to Form 8853's Section A takes the absorbed amount.
4. **Form 8889 as pure functions.** Before: Part VII repeats Form 8889 lines
   2–16, and a test keeps the two equal. After: a shared module in the 8889
   folder that both forms call.
5. **Another form reads every copy of Form 5329.** Before: Form 2210 line 2
   reads the first copy's fields only. After: a reader for the sum of a field
   over every copy, so a spouse's excess taxes leave Form 2210 line 2 too.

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

## Second opinions

- **Blind fill (2026-11-29).** A preparer filled 14 cases of Parts III–IX by
  hand from the form and its instructions. No line differs in dollars. Case
  13 (a 25% plan only) differs in blank against 0: the engine prints 0 on
  lines 52a, 53a and 54a, the preparer left them blank. No tax changes.
- **PolicyEngine-US 2.155.7 (commit edf32cac4b).** It models no Form 5329
  tax: no excess-contribution tax (section 4973), no excess-accumulation tax
  (section 4974) and no Roth IRA limit reduction. Its constants agree with the
  engine's: the 2025 IRA limit $7,000 with a $1,000 catch-up at age 50
  (`gross_income/retirement_contributions`), and the 2025 HSA limits $4,300
  self-only and $8,550 family (`gross_income/health_savings_account_contributions`).
  It has no ABLE or Coverdell ESA limit to compare.
- **IRS Direct File.** The repository names no checkout of its tax logic, so
  it was not compared.
