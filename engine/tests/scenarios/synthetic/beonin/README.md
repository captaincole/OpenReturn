# beonin (synthetic, unverified)

Beonin Talvaren is a made-up taxpayer. Every name, number and amount is
invented. No filed return, benchmark case or IRS test package stands behind
her values. A person checked each line below by hand against the form and
its instructions, then locked the engine's output.

## Who she is

- Single, full-year resident of Austin, Texas (no state return).
- One W-2: $186,000 of wages, $31,500 withheld.
- She itemizes: $9,200 of property tax, $2,500 of cash gifts, and seven
  noncash gifts worth $48,600 after the reductions.

## Documents

- `docs/01-1098-c-hill-country-wheels.pdf`: the car's Form 1098-C, made by
  the committed generator (`tests/scenarios/documents/form1098C.ts`,
  `generate-docs.ts` here). The charity sold the car for $3,100 and checked
  box 4a. The generator was compared with the official form when it was made
  (`documents/samples/form1098CSample.ts`); this is its first scenario.
- The W-2, the appraisal, the receipts and the museum's signed Part V have no
  PDF: their entries are her answers.
- The paintings are art deducted at $20,000 or more, so the return must
  include a copy of the signed appraisal. The fact
  `attachment.form-8283.qualified-appraisal.harbor-at-dusk` names the stored
  document by a made-up id; the scenario has no file for it.

## What it covers

Form 8283, the first form (the golden checks copy 0):

- Section A, four rows: the car with Form 1098-C (column (b) checked, no
  VIN, column (h) the gross proceeds), clothing in good used condition
  ("Various"), listed stock held since 2019 (column (g) blank, over
  $5,000 and still Section A), and equipment worth less than it cost.
- Section B, three paintings to one museum, a group of similar items:
  line 2a (art of $20,000 or more), line 3 rows A to C with the condition,
  a bargain sale in column (g), Part II for the fractional interest with a
  restriction (4a, 4b(1), 4b(2), 4d, 4e and 5a to 5c), Part III (the
  lithograph at $400), Part IV (the appraiser) and Part V (the museum).
- Blank by rule: the entity lines and box (her own gifts), columns (h) and
  (i) of line 3 (not a pass-through member), line 4c (the earlier 25% went
  to the same museum).

The unit tests (`tests/unit/federal/8283/`) cover the other branches: more
forms, a pass-through entity, a certified historic structure, digital assets,
the other line 2 boxes and the two gaps.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 8283 A (h) | 3,100 | the smaller of the $4,800 FMV and the $3,100 gross proceeds (qualified-vehicle-donations::b03) |
| 8283 B (h) | 900 | the FMV; good used condition |
| 8283 C (h), (g) | 12,400, blank | the FMV; listed stock held over 12 months prints no basis (line-1::b04) |
| 8283 D (h) | 1,800 | the FMV, below its $3,500 basis |
| 8283 line 2a | checked | 22,000 + 8,000 + 400 = 30,400, $20,000 or more |
| 8283 line 3 A (c), (f) | 22,000, 36,000 | the 25% interest; the whole painting's basis (line-3::b02) |
| 8283 line 3 B (c), (f), (g) | 9,500, 11,000, 1,500 | the bargain sale: 9,500 − 1,500 = 8,000 given (Pub. 526 bargain-sales::b01) |
| 8283 line 3 C (c) | 400 | the appraisal |
| 8283 line 4a, 4b(1), 4b(2) | A, 22,000, 22,000 | row A; this year, the smaller of the value at the 2023 gift and now, both 22,000 (Pub. 526 fractional-interest-in-tangible-personal::b01); the 2023 gift of the first 25% |
| 8283 line 5a, 5b, 5c | Yes, No, No | the museum may not sell it for 10 years |
| 8283 Part III | Property C | row C is $500 or less |
| Schedule A line 12 | 48,600 | 3,100 + 900 + 12,400 + 1,800 + 22,000 + 8,000 + 400 |
| Schedule A line 14 | 51,100 | 2,500 + 48,600 |
| Schedule A line 17, 1040 line 12e | 60,300 | 9,200 + 51,100 |
| 1040 line 15 | 125,700 | 186,000 − 60,300 |
| 1040 line 16 | 23,015 | 2025 single rates: 1,192.50 + 4,386 + 12,072.50 + 24% × 22,350 |
| 1040 line 34 | 8,485 | 31,500 − 23,015 |

The watercolor's sale part has no gain: its share of the basis is
11,000 × 1,500 ÷ 9,500 = 1,737, more than the $1,500 she received, and a
loss on property for personal use is not deductible. So no Form 8949.
