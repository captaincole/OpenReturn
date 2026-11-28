# Schedule E (Form 8933) — open questions

See `../8933/QUESTIONS.md`.

## Two texts conflict

1. **A164: the section 45Q(b)(3) election after 2022.** Schedule E line 16 offers it only with box 15a, 15b or 15c, while Form 8933 line 28a has no date limit. Each form follows its own text. `DECISION` comment in `../8933/election.ts`.
2. **A165: line 6 has no five-times amount.** Line 6 multiplies line 4 by the base rate of line 17, while the instructions multiply the rates by 5 for a facility that meets the requirements. The engine follows the schedule. `DECISION` comment in `../8933/election.ts`.

## Should we do this now

1. **A received copy prints the electing taxpayer's header.** Done. The claimant attaches "A copy of the electing taxpayer's Schedule E (Form 8933)" (`irs-8933-inst-2025::sec::section-45q-f-3-b-election::b05`): its name and TIN are in the header.
2. **No box for $17 on injection or utilization.** Not now: line 17 has no box for equipment placed in service after July 4, 2025 that injects or utilizes ($17, `how-to-figure-the-credit::b04`), and the engine cannot add a box to the form. It prints the rate on line 5 and a named gap on box 17e.
3. **Line 11 No.** Done. "If you can't answer 'Yes,' you can't elect" (`irs-8933-sche-face-2025::sec::face-part-i::b01`): Part II lines 4 to 8 are gaps, and Form 8933 line 1e, 2e or 3e leaves the tons with the electing taxpayer.
4. **Line 15 from the date and the path.** Done. Boxes a to c for equipment from February 9, 2018 through 2022, d to f after 2022; the section 45Q(f)(6) election counts as February 9, 2018.

## Pattern change

None.

| Field group | Confidence |
| --- | --- |
| Part I lines 1 to 14 | stated rule |
| Lines 15 to 17 | stated rule (rate table); A164 |
| Part II | stated rule; A165 |
