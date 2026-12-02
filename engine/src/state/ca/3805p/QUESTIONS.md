# FTB 3805P: open questions

Every field now has a rule; the form's `unsupported` list is empty. No two
official texts conflict in the fields finished here, so DECISIONS.md has no
row. Each doubt below says the source, the default and whether it changes
dollars.

## Doubts

1. **Part II asks one yes/no for each person.** Source:
   ca-3805p-face-2025::sec::face-part-ii::b01, "Complete this part if you
   included an amount in income on Schedule CA (540 or 540NR) from a Coverdell
   education savings account (ESA), a qualified tuition program (QTP), or an
   ABLE account." The answer is `ca_return.education_able_distribution_in_income`
   (and `ca_return.spouse_…`). Default: absent means no, and Part II is blank.
   A yes files the form and makes lines 5 to 8 a gap. No dollars change for a
   return with no such amount.
2. **The question is California's own, not the federal one.** Source:
   ca-3805p-inst-2025::sec::what-s-new::b01: California does not conform to
   the 2025 federal rules for K-12 and credential expenses, so "the earnings
   portion of a non-qualified distribution from an IRC Section 529 account is
   includable in California taxable income and subject to an additional tax
   of 2½%". A QTP payout for K-12 tuition can be in California income and not
   in federal income. The federal Form 5329 branch asks its own yes/no
   (`retirement.tax_favored_accounts.<owner>`, `taxableEducationOrAbleDistribution`),
   which a K-12 payout answers no. Default: two questions. When both are
   merged, Cade may ask them together. No dollars.
3. **A Part II gap does not hold Form 540 line 64.** Form 540 line 63 adds
   FTB 3805P lines 4, 8, 10b and 11 with `sumOrBlank`, which skips a gap. With
   a Part II gap and a Part I amount, line 63 shows Part I alone and line 64
   is figured; the gap shows on FTB 3805P line 8. With a Part II gap alone,
   line 63 is blank and line 64 waits (its existing rule for a filing FTB
   3805P with no amount). The same is true today of a Part I line 2 gap. Not
   changed: it is Form 540's rule, and the gap is reported on the form. Changes
   dollars only on a return with a gap, which is not ready to file.
4. **The signature date is blank also when the form is filed by itself.**
   Source: ca-3805p-face-2025::sec::face-part-iii::b01, "Signature. Complete
   only if you are filing this form by itself and not with your tax return";
   ca-3805p-inst-2025::sec::c-when-and-where-to-file::b01. The engine files the
   form with Form 540 (each fallback needs it), so the area is blank. A
   must-file decision with no California return would file it alone; then the
   date is written by hand with the signature. FTB 3840 and FTB 3872 make that
   date a gap instead. No dollars.
5. **The paid preparer's PTIN, firm and FEIN are blank.** The engine prepares
   the person's own form, as federal Forms 8697, 8866 and 5329 do; no fact
   holds a preparer's firm, address or FEIN. No dollars.
6. **The header names the Part II person** when no early distribution and no
   MSA name another. With two people (Part I for one, Part II for the other),
   the header follows Part I and Part II is a gap anyway. No dollars.

## Proposals for a discussion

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
2. **A shared paid-preparer fact.** Before: each form leaves the preparer
   block blank or a gap. After: one fact with the preparer's name, PTIN, firm,
   address and FEIN, read by every form that prints the block.

## Confidence by field group

| Fields | Confidence |
| --- | --- |
| Header | stated rule (unchanged) |
| Part I, lines 1–4 | stated rule; examples in tests/unit/state/ca/3805p/evaluate.test.ts (unchanged) |
| Part II, lines 5–6 | stated rule: blank with no amount; a stated amount is a gap (proposal 1) |
| Part II, lines 7–8 | published example with numbers (Pub. 970, the $25 and $75 Coverdell examples, for the amounts that reach line 5) |
| Part III, lines 9–11 | stated rule (unchanged) |
| Signature area | stated rule (blank when attached); own reading when filed alone (doubts 4, 5) |
