# FTB 3805P: open questions

Every field now has a rule; the form's `unsupported` list is empty. Each item
below says the source, the default and whether it changes dollars.

## Two texts conflict

None. No two official texts conflict in the fields finished here, so
DECISIONS.md has no row.

## Should we do this now

1. **Part II asks one yes/no for each person.** Source:
   ca-3805p-face-2025::sec::face-part-ii::b01, "Complete this part if you
   included an amount in income on Schedule CA (540 or 540NR) from a Coverdell
   education savings account (ESA), a qualified tuition program (QTP), or an
   ABLE account." The answer is `ca_return.education_able_distribution_in_income`
   (and `ca_return.spouse_…`). Default: absent means no, and Part II is blank.
   A yes files the form and makes lines 5 to 8 a gap. Done; no dollars change
   for a return with no such amount.
2. **The question is California's own, not the federal one.** Source:
   ca-3805p-inst-2025::sec::what-s-new::b01: California does not conform to
   the 2025 federal rules for K-12 and credential expenses, so "the earnings
   portion of a non-qualified distribution from an IRC Section 529 account is
   includable in California taxable income and subject to an additional tax
   of 2½%". A QTP payout for K-12 tuition can be in California income and not
   in federal income. The federal Form 5329 branch asks its own yes/no
   (`retirement.tax_favored_accounts.<owner>`, `taxableEducationOrAbleDistribution`),
   which a K-12 payout answers no. Default: two questions. Not now: one
   question would lose the K-12 case; when both are merged, Cade may ask them
   together. No dollars.
3. **A Part II gap is a gap on Form 540 line 63.** Source:
   ca-3805p-face-2025::sec::face-part-ii::b01, line 8: "include this amount in
   the total on Form 540, line 63". Done (review finding): Form 540 line 63
   returns FTB 3805P's Part II gap (`partIIGap`, partII.ts) before it adds,
   and line 64 then waits (its rule for a filing FTB 3805P with a blank line
   63). Example: Part I line 4 $200 and a stated Part II yes; before, line 63
   printed $200 and line 64 a total without the Part II tax; now line 63 names
   the Part II reason and line 64 is blank. With no stated yes the values do
   not change (file: `engine/src/state/ca/540/otherTaxes.ts`). Since the law
   audit (3805p-F9), line 63 asks FTB 3805P for the tax of every part
   (`taxTotal.ts`): a Part I or Part III gap is a gap on line 63 too, and a
   part that waits makes it wait.
4. **The signature date is blank also when the form is filed by itself.**
   Source: ca-3805p-face-2025::sec::face-part-iii::b01, "Signature. Complete
   only if you are filing this form by itself and not with your tax return";
   ca-3805p-inst-2025::sec::c-when-and-where-to-file::b01. The engine files the
   form with Form 540 (each fallback needs it), so the area is blank. A
   must-file decision with no California return would file it alone; then the
   date is written by hand with the signature. FTB 3840 and FTB 3872 make that
   date a gap instead. Not now: no scenario files the form alone. No dollars.
5. **The paid preparer's PTIN, firm and FEIN.** With Form 540 or Form 540NR
   they are blank with the rest of the signature area. Filed by itself, they
   come from the stated paid preparer, `return_preparer.paid_preparer`, the
   fact Form 540 reads (`facts/kinds/returnPreparer.ts`); the firm's name is
   the preparer's own when no firm is stated, as on Form 540. Blank on a
   self-prepared form. Done. No dollars.
6. **The header names the Part II person** when no early distribution and no
   MSA name another. With two people (Part I for one, Part II for the other),
   the header follows Part I and Part II is a gap anyway. Done. No dollars.

## Pattern change (Proposals for a discussion)

1. **Read Form 1099-Q and Form 1099-QA** (a new family of input documents).
   Before: a stated yes makes Part II a gap; no Coverdell ESA, QTP or ABLE
   amount reaches federal Schedule 1 line 8z or 8q, or Schedule CA (540) line
   8z or 8q. After: the engine reads the forms, figures the taxable earnings
   with Pub. 970's four steps (irs-pub-970-2025::sec::figuring-the-taxable-portion-of-a::b01),
   puts the federal amount on Schedule 1 and the California difference (K-12
   and credential expenses) in Schedule CA column C, and FTB 3805P line 5
   reads Schedule CA as its instruction says. Line 6 would take the amount the
   person states under the four exceptions of ::part-ii-…::b02. Lines 7 and 8
   already have rules (lines.ts) and need no change.
2. **A receiving line sees another form's gap.** Before: a binding's accessor
   reads another form's unsupported line as blank, so a collector line with
   `sumOrBlank` adds the other parts and prints a total (Form 540 line 63 now
   asks FTB 3805P's Part II rule by hand). After: the accessor, or a second
   accessor for collectors, gives the gap. Form 540 line 63 no longer needs
   it for FTB 3805P (`taxTotal.ts`); the credit recapture forms still read as
   blank there.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Header | stated rule (unchanged) |
| Part I, lines 1–4 | stated rule; examples in tests/unit/state/ca/3805p/evaluate.test.ts and lawAudit.test.ts |
| Part II, lines 5–6 | stated rule: blank with no amount; a stated amount is a gap (pattern change 1) |
| Part II, lines 7–8 | published example with numbers (Pub. 970, the $25 and $75 Coverdell examples, for the amounts that reach line 5) |
| Part III, lines 9–11 | stated rule; an Archer MSA rollover (Form 8853 line 6b) is a stated part of line 6b (`hsa.archer_msa.ca_rollover_part`, msaRollover.ts); a holder who turns 65 in 2025 is a gap on line 10b |
| Signature area | stated rule (blank when attached); own reading when filed alone (items 4, 5) |
