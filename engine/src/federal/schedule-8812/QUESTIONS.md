# Schedule 8812: open doubts

Each item is sorted under one of three headings. None changes a dollar amount in a case the engine models, unless it says so.

## Two texts conflict

### Line 20 Next and Worksheet B line 6 say the resident route two ways

- Face: "No. If you are a bona fide resident of Puerto Rico, go to line 21" (`irs-1040s8-face-2025::sec::face-part-i::b03`).
- Worksheet B line 6: "No. If you are a bona fide resident of Puerto Rico and line 5 above is less than line 1 above, go to line 7" (`credit-limit-worksheet-b-keep-for-your-records::b02`).
- Decided: `schedule-8812-1` (DECISIONS.md). Each follows its own text. The schedule fills Part II-B for every resident; the worksheet skips lines 7 to 10 when line 5 is at least line 1.
- Dollars: none. When line 20 is at least line 17, line 26 is at least line 17, so line 27 is line 17 either way.

## Should we do this now

### One fact for the return, not one per spouse

- Text: line 2a, "Enter income from Puerto Rico that you excluded" (`irs-1040s8-face-2025::sec::face-part-i::b01`); line 21, "If married filing jointly, include your spouse's amounts with yours".
- Done: one `puerto_rico.residence` fact holds the totals of both spouses. Its presence means someone on the return was a bona fide resident of Puerto Rico in 2025.
- Not split now: a joint return where only one spouse is a resident takes the same Part II-B route, and the face names no spouse.

### A stated 0 prints on line 2a

- Done: a resident with no Puerto Rico income to exclude prints 0 on lines 2a and 2d. Without residence both are blank.

### An amount missing inside the fact

- Done: Schedule 8812 lists the fact again. Lines 3, 21 and 23 wait. Form 1040 line 12e is unsupported while the excluded gross income is missing: the 1040 cannot list a fact that Schedule 8812's resolver reads (the resolvers' missing inputs merge by form).

### Line 2b without Form 2555

- Done: line 2b is blank when Form 2555 does not file, as line 2a is without residence. It was a gap ("no fact kind") on every return without Form 2555, though Form 2555 now has its facts.
- Not now: Schedule 1-A lines 2b and 2c keep the same old gap without Form 2555. They are in Schedule 1-A's folder.

### Confidence

| Field group | Confidence |
| --- | --- |
| Line 2a, 2d, 3 | stated rule |
| Line 2b blank without Form 2555 | stated rule |
| Line 10 rounding | published example with numbers |
| Line 20 Next, Part II-B route for a resident | stated rule |
| Line 21 with Forms 499R-2/W-2PR | stated rule |
| Worksheet B lines 6 and 7 | stated rule |
| Form 1040 line 12e share | stated rule (Pub. 501), fraction from Pub. 570 as Form 4563 uses it |

## Pattern change

### Puerto Rico residence on the rest of the return

Before: Schedule 8812 and Form 1040 (line 12e and the main-home box) read the `puerto_rico.residence` fact, while Schedule 1-A line 2a, Form 8863 lines 3 and 14, Form 8880 line 8, Form 8815 line 9, Form 8839 lines 7 and 25, Form 8936 (its own `clean_vehicle_credit.puerto_rico_excluded_income` answer) and the Pub. 970 and Pub. 915 worksheets add nothing for it to their modified AGI. After: each of those reads `puertoRicoExcludedIncome` from `schedule-8812/puertoRico.ts` (or the fact moves to a shared layer), as each reads Form 4563 line 15 today, and Form 8936 drops its own answer.

### Shared deductions of a resident

Before: a resident's itemized deductions and increased standard deduction are gaps on Form 1040 line 12e, as they are with Form 4563, and a Puerto Rico employer's Medicare wages are not added on Form 8959, as with Form W-2AS. After: one shared layer splits deductions by gross income for both territories, and Form 8959 reads excluded Medicare wages from both.

## Proposals for a discussion

The two items under "Pattern change" are the proposals.
