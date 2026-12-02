# Schedule 8812: open doubts

Each doubt below has no conflicting text. None changes a dollar amount in a case the engine models, unless it says so.

## 1. One fact for the return, not one per spouse

- Text: line 2a, "Enter income from Puerto Rico that you excluded" (`irs-1040s8-face-2025::sec::face-part-i::b01`); line 21, "If married filing jointly, include your spouse's amounts with yours".
- Default: one `puerto_rico.residence` fact holds the totals of both spouses. Its presence means someone on the return was a bona fide resident of Puerto Rico in 2025.
- Dollars: no. A joint return where only one spouse is a resident takes the same Part II-B route; the face names no spouse.

## 2. Line 20 Next and Worksheet B line 6 say the resident route two ways

- Face: "No. If you are a bona fide resident of Puerto Rico, go to line 21" (`face-part-i::b03`).
- Worksheet B line 6: "No. If you are a bona fide resident of Puerto Rico and line 5 above is less than line 1 above, go to line 7" (`credit-limit-worksheet-b-keep-for-your-records::b02`).
- Default: each follows its own text. The schedule fills Part II-B for every resident; the worksheet skips lines 7 to 10 when line 5 is at least line 1.
- Dollars: no. When line 20 is at least line 17, line 26 is at least line 17, so line 27 is line 17 either way.

## 3. A stated 0 prints on line 2a

- Default: a resident with no Puerto Rico income to exclude prints 0 on lines 2a and 2d. Without residence both are blank.
- Dollars: no.

## 4. An amount missing inside the fact

- Default: Schedule 8812 lists the fact again. Lines 3, 21 and 23 wait. Form 1040 line 12e is unsupported while the excluded gross income is missing: the 1040 cannot list a fact that Schedule 8812's resolver reads (the resolvers' missing inputs merge by form).
- Dollars: no.

## Confidence

| Field group | Confidence |
| --- | --- |
| Line 2a, 2d, 3 | stated rule |
| Line 10 rounding | published example with numbers |
| Line 20 Next, Part II-B route for a resident | stated rule |
| Line 21 with Forms 499R-2/W-2PR | stated rule |
| Worksheet B lines 6 and 7 | stated rule |
| Form 1040 line 12e share | stated rule (Pub. 501), fraction from Pub. 570 as Form 4563 uses it |

## Proposals for a discussion

### Puerto Rico residence on the rest of the return

The `puerto_rico.residence` fact now exists, and Schedule 8812 and Form 1040 lines 12e and the main-home box read it. Other forms still say that no fact holds a Puerto Rico exclusion, and add nothing for it to their modified AGI:

- Schedule 1-A line 2a (it is in that form's `unsupported` list).
- Form 8863 lines 3 and 14, Form 8880 line 8, Form 8815 line 9, Form 8839 lines 7 and 25, Form 8936 (which has its own `clean_vehicle_credit.puerto_rico_excluded_income` answer).
- The Pub. 970 student loan interest worksheet and the Pub. 915 social security worksheet.

Proposal: each of those forms reads `puertoRicoExcludedIncome` from `schedule-8812/puertoRico.ts` (or the fact moves to a shared layer), as each reads Form 4563 line 15 today. Form 8936 then drops its own answer. Itemized deductions and the increased standard deduction of a resident are gaps on Form 1040 line 12e; sharing them needs the same work Form 4563 has not done either. A Puerto Rico employer's Medicare wages on Form 8959 are not added, as with Form W-2AS.
