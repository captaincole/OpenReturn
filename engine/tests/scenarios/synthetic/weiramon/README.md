# weiramon (synthetic, unverified)

Weiramon Taborwin is a made-up taxpayer. No filed return, benchmark case or
IRS test package stands behind the values. A person checked each line below
by hand against the form and its instructions, then locked the engine's
output (`verification: "unverified"`).

## Who he is

- Single, a full-year California resident in Sacramento.
- A W-2 from a state agency: $64,000 wages.
- Taborwin Analytical Lab, a sole proprietorship that tests cannabis under a
  CA MAUCRSA testing license. It sells no goods. Receipts $186,000, expenses
  $78,000. No California credits.
- A limited partner who works more than 500 hours in each of two partnerships
  that run testing laboratories: Delta Assay Partners (box 1 $14,000) and
  Foothill Compliance Labs LP (box 1 $9,000). Each attaches a schedule to the
  Schedule K-1 (565) with his share of the deductions: $41,000 and $23,500.
  No credits, no suspended loss.
- Four amounts not in income: a Woolsey Fire settlement from Southern
  California Edison ($12,000), an emergency financial aid grant from his
  college ($1,500), a discharged student loan ($18,400, no Form 1099-C) and a
  Zogg Fire settlement ($6,000). None was in federal income, so Schedule CA has
  no adjustment.

The laboratories test cannabis and do not sell it. The engine applies no IRC
280E disallowance (`state/ca/4197/QUESTIONS.md`, item 8), so the scenario keeps
to a business that it does not reach.

## Documents

None. The W-2 and the K-1s are facts with the boxes as they would print. The
entities' FTB 4197 schedules and the settlement and discharge letters are
records with no official form: their amounts are stated answers.

## What it covers

- FTB 4197 Part I: the CBIS row (column (b) from Schedule C line 28 plus line
  30, columns (c) and (d) at 0) and four exclusion rows in the chart's order.
- FTB 4197 Part II: two CBIS rows, column (c) equal to column (b).
- The form changes no tax: Form 1040 and Form 540 are the same without it
  (`tests/unit/state/ca/4197/form.test.ts`).
- Not covered: a farm, a home office, a credit, a passive loss and a sixth
  item. The unit tests cover them.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| Schedule C line 28 | 78,000 | 4,800 + 3,500 + 30,000 + 24,500 + 9,000 + 6,200 |
| Schedule C line 31 | 108,000 | 186,000 − 78,000 |
| Schedule SE line 12 | 15,260 | 108,000 × 92.35% = 99,738; × 12.4% = 12,368; × 2.9% = 2,892 |
| 1040 line 11a (AGI) | 187,370 | 64,000 + 108,000 + 23,000 − 7,630 |
| 8995 line 15 | 24,674 | (100,370 + 14,000 + 9,000) × 20%; below 171,620 × 20% |
| 1040 line 16 | 28,114 | 146,946 taxable, single rate schedule |
| 540 line 17, 19 | 187,370; 181,664 | no Schedule CA adjustment; standard deduction 5,706 |
| 4197 Part I line 1 | CBIS; 78,000; 0; 0 | Schedule C line 28 + line 30 (0); no credits |
| 4197 Part I lines 2–5 | TWWE 12,000; EFAG 1,500; ARPSLF 18,400; ZWE 6,000 | column (e), chart order |
| 4197 Part II line 1 | CBIS; 41,000; 41,000; 0; 0 | the entity's schedule; no suspended loss |
| 4197 Part II line 2 | CBIS; 23,500; 23,500; 0; 0 | the same |
| 4197 header | Weiramon Taborwin; SSN or ITIN; 400-00-4197 | SOS number blank |
