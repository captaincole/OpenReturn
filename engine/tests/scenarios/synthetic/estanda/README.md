# estanda — only the spouse contributes to an IRA (synthetic)

A made-up couple. Every name and amount is invented. Synthetic and
**unverified**: no answer key stands behind the expected values. They were
worked by hand from the 2025 instructions before the engine ran (below).

## Who

Estanda and Corvane Marrowby file a joint return. They live in Carson City,
Nevada (no state return). Estanda, born 1981, is a civil engineer with a
salary of $109,000 and no retirement plan at work. Corvane, born 1972, is a
part-time archivist with $24,000 of wages and a 401(k) plan at work. Corvane
puts $8,000 in a traditional IRA for 2025. Estanda puts nothing in an IRA.

## What it covers

- Schedule 1 line 20 on a joint return, from the spouse's column of the IRA
  Deduction Worksheet. Before this scenario the line was blank for such a
  couple, with no gap and no question.
- The phase-out for a covered spouse on a joint return ($126,000 to $146,000),
  the limit at 50 or older, and the rounding up to $10.
- A Form 8606 for the spouse alone: line 1 takes what the worksheet leaves.

The other cases (both contribute, a spouse who is not covered, no pay, the
gaps) are in `tests/unit/federal/schedule-1/jointIraColumns.test.ts` and
`jointIraReturn.test.ts`.

Forms that file: Form 1040, Schedule 1, Form 8606.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Silver Basin Engineering (Estanda) | box 1 $109,000, box 2 $9,800; box 13 not checked |
| W-2, Eagle Valley Library Foundation (Corvane) | box 1 $24,000, box 2 $2,300; box 12 code D $1,000; box 13 retirement plan |
| 1099-INT, Washoe Credit Union | box 1 $615 |
| Corvane's answer | $8,000 to a traditional IRA for 2025 |

## Documents

None made. The W-2s and the 1099-INT are facts as the documents would print
them.

## Hand check

The IRA Deduction Worksheet, column b (Corvane):

| Line | Value | How |
| --- | --- | --- |
| 1a / 1b | No / Yes | W-2 box 13 |
| 2b | 146,000 | married filing jointly, covered by a plan |
| 3 | 133,615 | Form 1040 line 9 |
| 4 | 0 | no other adjustment |
| 5b | 133,615 | 133,615 − 0 |
| 6b | 12,385 | 146,000 − 133,615; under 20,000, so line 7 applies |
| 7b | 4,960 | 12,385 × 40% (50 or older) = 4,954, up to the next $10 |
| 8 / 10 | 133,000 | 109,000 + 24,000 |
| 11b | 8,000 | Corvane's contribution |
| 12b | 4,960 | the smallest of 4,960, the compensation and 8,000 |

Corvane has less pay than Estanda, so Corvane's compensation limit is both
spouses' pay: $24,000 and all of Estanda's $109,000.

The forms:

| Line | Value | How |
| --- | --- | --- |
| 1040 1a / 1z | 133,000 | 109,000 + 24,000 |
| 1040 2b | 615 | 1099-INT box 1 |
| 1040 9 | 133,615 | 133,000 + 615 |
| Sch 1 20 / 26, 1040 10 | 4,960 | worksheet line 12b; line 12a is 0 |
| 1040 11a / 11b | 128,655 | 133,615 − 4,960 |
| 1040 12e / 14 | 31,500 | 2025 standard deduction, married filing jointly |
| 1040 15 | 97,155 | 128,655 − 31,500 |
| 1040 16 / 24 | 11,207 | tax table, $97,150–$97,200, joint |
| 1040 25a / 33 | 12,100 | 9,800 + 2,300 |
| 1040 34 / 35a | 893 | 12,100 − 11,207 |
| 8606 1 / 3 / 14 | 3,040 | 8,000 − 4,960; no earlier basis, no distribution |
