# darlin — a ranch loss that the wages cover (synthetic)

A made-up couple. Every name and amount is invented. Synthetic and
**unverified**: no answer key stands behind the expected values. They are the
engine's output, checked by hand line by line (below), then locked.

## Who

Darlin and Merise Quellbrook file a joint return. They live in Sheridan,
Wyoming (no state return). Darlin runs a cow-calf ranch on the cash method.
Low calf prices and a dry year gave the ranch a $45,000 loss. Merise is a
county surveyor with a salary of $86,000. They have $400 of credit union
interest and take the standard deduction.

## What it covers

- Form 172 files: the return has a business loss
  (`irs-172-inst-2025::sec::general-instructions::b01`). Line 1 is $9,900,
  so there is no NOL, and only line 1 prints.
- No Part II answer is asked. The wages ($86,000) are at least the ranch loss
  and $3,000, so the engine asks neither the waiver of the farming loss
  carryback nor the 2023 and 2024 returns. Nothing is pending.
- The header: both names and both SSNs on a joint return. The fiscal-year and
  foreign-address spaces are blank by rule (calendar year, U.S. address).
- Form 8995 carries the ranch's $45,000 qualified business loss forward.

The other branch (wages below the losses, so the waiver is asked) is galina's
return and the unit tests in `tests/unit/federal/172/askPartII.test.ts`.

Forms that file: Form 1040, Schedule 1, Schedule F, Form 8995, Form 172.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Sheridan County Public Works (Merise) | box 1 $86,000, box 2 $6,200 |
| Ranch (Schedule F, Darlin) | livestock sales $52,000; feed $48,000, veterinary $8,500, fuel $6,000, repairs $7,500, insurance $4,000, taxes $3,000, pasture lease $20,000 |
| 1099-INT, Bighorn Valley Credit Union | box 1 $400 |

## Documents

None made. The ranch amounts are Darlin's books; the W-2 and 1099-INT are
facts as the documents would print them.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| F 2 / 9 | 52,000 | livestock sales |
| F 33 | 97,000 | 48,000 + 8,500 + 6,000 + 7,500 + 4,000 + 3,000 + 20,000 |
| F 34 | −45,000 | 52,000 − 97,000 |
| Sch 1 6 / 10 | −45,000 | Schedule F line 34 |
| 1040 1a / 1z | 86,000 | W-2 box 1 |
| 1040 2b | 400 | 1099-INT box 1 |
| 1040 9 / 11a | 41,400 | 86,000 + 400 − 45,000 |
| 1040 12e / 14 | 31,500 | 2025 standard deduction, married filing jointly |
| 1040 15 | 9,900 | 41,400 − 31,500 |
| 1040 16 | 993 | tax table, $9,900–$9,950, joint |
| 1040 25a / 33 | 6,200 | W-2 box 2 |
| 1040 34 / 35a | 5,207 | 6,200 − 993 |
| 8995 1i(c) / 2 | −45,000 | the ranch's loss; no SE tax on a loss |
| 8995 11 / 13 / 14 | 9,900 / 9,900 / 1,980 | 1040 line 15; × 20% |
| 8995 16 | 45,000 | the loss carried forward |
| 172 1 | 9,900 | 1040 line 11a − line 12e: 41,400 − 31,500 |
| 172 24 | blank | line 1 is 0 or more: no NOL (`nol-steps::b01`, Step 2) |
| 172 Part II | blank | no NOL, so no farming loss to carry back |
| 172 header | Darlin Quellbrook & Merise Quellbrook, both SSNs, 2025 | fiscal-year and foreign-address spaces blank |
