# anaiya — a made-up taxpayer with every section of Form 4684 (synthetic)

Anaiya Thornbury is single and lives in Tampa, Florida. Every name, number and address here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against the form and its instructions, then locked (`verification: "unverified"`). The return is federal only: Florida has no income tax.

She is a veterinarian with one W-2. She itemizes. In 2025 she had:

- a burglary at home: a designer handbag and an e-bike, insured for more than their basis (Section A gains; the handbag is not a collectible, so its gain is not a 28% rate gain);
- a hurricane, a federally declared disaster, that damaged her boat (Section A loss);
- a January 2026 tornado that damaged her pergola, which she elects to deduct on this 2025 return (Section A loss and Section D);
- a fire at the warehouse of an equipment business she has wound down: a forklift, rare coins and gold held for investment, and a van (Section B);
- a theft loss in a Ponzi-type scheme, which she figures with the Rev. Proc. 2009-20 safe harbor (Section C);
- the sale of the business's parking lot at a loss (Form 4797 Part I).

Forms that file: Form 1040, Schedule 1, Schedule A, Schedule D, Form 4684, Form 4797. Form 172 does not file: its line 1 is 0 or more, so there is no NOL (it files only when its lines show one, `federal/172/whoFilesByLines.ts`). Form 4684 prints three copies: copy 0 has the burglary, Section C's Part I, Part II, Section C and Section D; copy 1 the hurricane and the fire's Part I; copy 2 the tornado. The values test checks copy 0; the unit tests (`tests/unit/federal/4684/form.test.ts`) check copies 1 and 2.

The branch where Form 4797 does not file (Schedule 1 line 4 with the "4684" box) cannot show in the same return: a line 39 gain requires Form 4797. The unit test covers it.

## Inputs

| Input | Amounts |
| --- | --- |
| W-2, Bayshore Animal Hospital | box 1 $185,000, box 2 $31,000 |
| Form 1098 | interest $14,200, principal $380,000 |
| Itemized answers | real estate tax $5,600, cash gifts $2,500 |
| Burglary | handbag basis $4,000, paid $9,000 (long-term, not a collectible); e-bike basis $2,500, paid $3,100 (short-term) |
| Hurricane, DR-9921 | boat basis $18,000, insurance $9,000, value $16,000 before, $4,000 after |
| Tornado, DR-9940, 01/24/2026, elected | pergola basis $3,000, no insurance, value $2,800 before, $1,000 after |
| Warehouse fire | forklift (business, short) basis $22,000, insurance $15,000, value $24,000 → $3,000; coins (investment, short, destroyed) basis $7,500, insurance $1,000, value $8,000; gold (investment, long, no recapture) basis $12,000, paid $84,000; van (business, long) basis $9,000, insurance $2,000, value $14,000 → $6,000 |
| Ponzi-type scheme | invested $50,000 + $20,000, prior income $8,000, withdrawn $13,000, no third-party recovery pursued, recovered $5,000, held more than 1 year |
| Parking lot sale | sold for $40,000, basis $60,000, held since 2015 |

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 4684 copy 0 lines 2–4 | burglary: basis, reimbursement, line 3 − line 2 | 4,000 / 2,500; 9,000 / 3,100; 5,000 / 600 |
| 4684 copy 1 lines 2–12 | boat: 16,000 − 4,000 = 12,000; smaller of 18,000 and 12,000; − 9,000; − $100 | 12,000; 12,000; 3,000; 100; 2,900 |
| 4684 copy 2 lines 2–12 | pergola: 2,800 − 1,000 = 1,800; − $100 | 1,800; 1,800; 1,800; 100; 1,700 |
| 4684 line 13, 14, 15 | 5,000 + 600; 2,900 + 1,700 (both declared); 5,600 − 4,600 | 5,600; 4,600; 1,000 |
| Schedule D line 4 | short-term net: the e-bike's gain | 600 |
| Schedule D line 11 | long-term net: 5,000 − 2,900 − 1,700 | 400 |
| 4684 Section C lines 40–51 | 50,000 + 20,000 + 8,000 = 78,000; − 13,000 = 65,000; × 0.95 = 61,750; − 5,000 | 56,750 |
| 4684 copy 0 line 28 | Section C line 51 | 56,750 |
| 4684 copy 1 lines 20–27 | forklift 22,000 / 15,000 / 24,000 / 3,000 / 21,000 / 21,000 / 6,000; coins 7,500 / 1,000 / 8,000 / 0 / 8,000 / 7,500 (destroyed) / 6,500; gold 12,000 / 84,000, line 22 72,000; van 9,000 / 2,000 / 14,000 / 6,000 / 8,000 / 8,000 / 6,000 | as listed |
| 4684 copy 1 line 28 | 6,000 + 6,500 + 6,000 | 18,500 |
| 4684 line 29, 30 | fire, short-term: (b)(i) forklift, (b)(ii) coins | 6,000; 6,500 |
| 4684 line 31, 32 | 0 − 6,000; line 30 (b)(ii) | −6,000; 6,500 |
| 4684 line 34 | Meridian (b)(ii) 56,750; fire (b)(i) van 6,000, (c) gold 72,000 | as listed |
| 4684 line 35, 36, 37 | 6,000 and 56,750; 72,000; 62,750 | as listed |
| 4684 line 39 | line 37 is not more than line 36: 72,000 − 62,750 | 9,250 |
| Section D lines 52–54 | the tornado, its date, the address | Tornado (DR-9940); 01/24/2026; 88 Palmetto Lane, … |
| 4797 line 2 | lot: 40,000 − 60,000 | −20,000 |
| 4797 line 3, 7, 11 | 4684 line 39; −20,000 + 9,250 | 9,250; −10,750; 10,750 |
| 4797 line 14, 17 | 4684 line 31; −10,750 − 6,000 | −6,000; −16,750 |
| 4797 line 18a, 18b | smaller of 10,750 and 56,750; −16,750 + 10,750 | 10,750; −6,000 |
| Schedule 1 line 4, 10 | 4797 line 18b, box 4797 checked | −6,000 |
| 1040 line 7a, 8, 9, 11 | Schedule D line 16 1,000; 185,000 + 1,000 − 6,000 | 1,000; −6,000; 180,000 |
| Schedule A line 16 | 4684 lines 32 and 38b 6,500 + 4797 line 18a 10,750 | 17,250 |
| Schedule A line 17 | 5,600 + 14,200 + 2,500 + 17,250 | 39,550 |
| 1040 line 15, 16 | 180,000 − 39,550; QDCG worksheet with 400 of long-term gain | 140,450; 26,519 |
| 1040 line 34, 35a | 31,000 − 26,519 | 4,481 |
