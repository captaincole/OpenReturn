# Schedule B — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-b-F1 | fixed | Line 4 is unsupported with line 2's or line 3's gap (`interestLines.ts`), and Form 1040 line 2b carries Schedule B line 4's gap, or waits with it, instead of falling back to the 1099-INT total. | tests/unit/federal/schedule-b/interest.test.ts; tests/unit/federal/8815/form.test.ts |
| schedule-b-F2 | fixed | Form 1099-INT box 10 adds to the payer's line 1 row, the $1,500 test, lines 2 and 4, and Form 1040 line 2b without Schedule B (`investmentSlots.ts`). | tests/unit/federal/schedule-b/interest.test.ts |
| schedule-b-F3 | fixed | Boxes 11 and 12 make an "ABP Adjustment" below a "Subtotal" row on line 1 when the taxpayer amortizes bond premium (new answer `interest.amortize_bond_premium`, asked when either box has an amount); Schedule B files for it; premium above a payer's interest is a gap (Schedule A line 16 needs earlier accrual periods). | tests/unit/federal/schedule-b/interest.test.ts |
| schedule-b-F1 (waiting) | fixed | When Form 8815 files and its line 14 waits (not a stop at line 4 or at line 9's Note), line 4 and Form 1040 line 2b wait with it instead of reading line 3 as 0 (`savingsBondExclusionWaits`); the waiting Form 8815 line lists its own answer. | tests/unit/federal/schedule-b/interest.test.ts |
