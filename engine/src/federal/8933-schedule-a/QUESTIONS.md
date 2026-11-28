# Schedule A (Form 8933) — open questions

See `../8933/QUESTIONS.md` for the form's shared doubts.

## Two texts conflict

None.

## Should we do this now

1. **Line 17 comes from a received Schedule E.** Done. "Check here if you attest that the supplier ... elected to allow you to claim ... If you checked the box, attach Schedule E" (`irs-8933-scha-face-2025::sec::face-part-ii::b03`). The engine checks it when the taxpayer holds a received Schedule E whose electing taxpayer's TIN is the supplier's EIN, for disposal or injection.
2. **Lines 11 to 14 are stated.** Not now: they "should agree with" the operator's Schedule B line 10 or Schedule C line 20 (`face-part-ii::b02`), usually another person's schedule, so the engine takes the stated tons and does not compare them.
3. **Lines 9 and 10 only without line 8** ("Unless line 8 is checked"). Done.

## Pattern change

None.

| Field group | Confidence |
| --- | --- |
| Header line A, lines 1 to 10 | stated rule |
| Lines 11 to 16 | stated rule (15 and 16 add) |
| Line 17 | own reading (item 1) |
