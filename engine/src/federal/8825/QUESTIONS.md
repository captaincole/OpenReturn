# Form 8825: open questions

## Who files, and what the engine does with it

- A partnership or an S corporation files Form 8825 with Form 1065 or Form 1120-S (`irs-8825-inst-2025::sec::general-instructions::b01`; `irs-8825-face-2025::sec::face-page-1::b01`). The engine does not prepare those returns and will not.
- The form files only by the decision `decisions.scope.must_file_8825`. No fact files it. The individual's own rental properties (`rental.property.*`, Schedule E) are never read here.
- The entity's answers are their own facts (`facts/kinds/entityRental.ts`): one entity fact (`entity_rental.entity`: name, EIN, line 21, the line 22 sources) and one fact per property (`entity_rental.property.<slug>`).
- Line 23 goes to the entity's Schedule K line 2. Nothing goes to the individual's Schedule E or Form 1040. An owner's share reaches the return only through a Schedule K-1 (`federal/passThrough/`).
- Rows: four properties on page 1 and four on each page 2 copy (`spec.ts`, `copies`), as many copies as the properties need. Past 702 properties (letter ZZ) every line is unsupported; past three line 22b sources line 22b is unsupported.

## Two texts conflict

- **8825-1, descriptions of the line 1 codes.** The face lets the description of code 8 and of codes A–I go "on Form 8825 or on a separate statement" (`face-page-2::b02`; `irs-8825-inst-2025::sec::line-1::b02`). Decided: on the form, after its code; the engine writes no statements. No dollars change. `DECISIONS.md` and `lines.ts`.

## Should we do this now

1. **Line 20b and line 23.** Done. The face prints "20b ( )" and line 23 says "Combine lines 20a through 22a" (`face-page-1::b02`, `::b03`). Line 20b prints the expense total as a positive number inside the parentheses, and line 23 subtracts it. It is the only reading the parentheses allow. A trailing space keeps the last digit clear of the printed ")".
2. **Blank or 0.** Done. A line with no stated amount prints blank. Line 18 is blank when a property states no expense; line 23 is blank when no line feeds it. Line 2a is a required answer, so a vacant property states 0 rents, and lines 2a, 2c and 20a print 0 (the blind fill left them blank). No dollars change.
3. **Rounding.** Done. Each stated amount rounds to the nearest dollar, and the totals add the rounded lines. Line 22a keeps the K-1 cents while adding and rounds the total (AGENTS.md, "Whole-dollar rounding convention"). At most $1 per line.
4. **Column (c) and Schedule M-3.** Not now: "Column (c) is only required for partnerships and S corporations that have a Schedule M-3 filing requirement" (`line-1::b02`), and that requirement is a rule of Form 1065 and 1120-S, which the engine does not prepare. The engine prints what the entity states and does not ask. Codes A, B and F say "(specify)"; the engine prints a description when stated and does not require one.
5. **Line 17 and Schedule A (Form 8825).** Not now: Schedule A (Form 8825) is another entity form, needed only with Schedule M-3 (`::schedule-a-form-8825-rental-real::b01`). The entity states the line 17 total.
6. **Line 8 interest, line 14 depreciation, section 179.** Not now: interest "may be limited" by the entity's Form 8990 (`::line-8-interest::b01`) and depreciation comes from the entity's Form 4562 (`::line-14-depreciation::b01`). The engine's Forms 8990 and 4562 are the individual's, so the entity states each amount after its own limit. A section 179 deduction is not reported on Form 8825 (`general-instructions::b02`), so line 14 is depreciation without it.
7. **Days.** Columns (d) and (e) print as stated, each at most 365 and together at most 365. "For details, see section 280A" (`::allowable-codes-for-other-information::b01`): the form has no line that limits an expense by the days, and the engine does not figure the entity's limit. A property with personal-use days waits for `expensesAfterSection280A` (the expenses are stated after any section 280A limit: an S corporation's fair-rental share and residence cap, 280A(c)(5) and (e); a partnership states them whole) (law audit 8825-F1).
8. **Property letters past H.** Done. The instructions allow as many page 2 copies as needed (`general-instructions::b01`) and give no letters past H. The engine continues E, F, ... Z, then AA to ZZ (the letter box holds two characters). Past ZZ (702 properties) the whole form is unsupported.
9. **More than three line 22b sources.** Not now: "Attach a statement if more space is needed" (`face-page-1::b02`), and the engine writes no statements. Line 22b is unsupported with four or more sources; line 22a still adds them all.
10. **Activities for the passive rules.** Not now: with more than one rental activity, the entity attaches a statement to Schedule K by activity (`general-instructions::b02`). That statement belongs to the entity's Schedule K, which the engine does not prepare.
11. **Only one entity.** Not now: there is one entity fact key, so a person who prepares two entities' forms cannot state the second. A second entity is outside the product's scope.

## Pattern change

- **Facts of an entity, not of the taxpayer.** Before: every fact on a return described the taxpayer, the spouse or a dependent. After: `entity_rental.*` holds a partnership's or S corporation's own answers, read only by Form 8825 and by no form of the individual's return.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (name, EIN) | stated rule |
| Line 1 columns (a), (d), (e) | stated rule |
| Line 1 columns (b), (c) with descriptions | own reading (DECISIONS.md 8825-1) |
| Lines 2a, 2b, 3–14, 17 (each property) | stated rule (stated answers) |
| Lines 2c, 18, 19 | stated rule (the face's arithmetic) |
| Lines 20a, 20b, 23 | stated rule; the sign of 20b is an own reading |
| Lines 21, 22a | stated rule (stated answers) |
| Line 22b | stated rule; four or more sources unsupported |
| Page 2 letters and copies | own reading |

No field has a published example with numbers: the instructions have none.

## Blind fill

A blind preparer filled 13 cases from the blank form and the instructions only (2026-11-29). Every dollar amount matched the engine. The one difference was blank against 0: a vacant property (no rents) prints 0 on lines 2a, 2c and 20a in the engine, blank in the blind fill (item 2). The blind preparer's doubts on rounding (item 3), blank totals (item 2) and the line 8 interest limit (item 6) are above.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit 8769cc75bc): it does not model Form 8825 or any entity return. Rental income is a bare input (`tax_unit_rental_income` adds `rental_income`), so it has no constant or formula to compare.
- **IRS Direct File**: not compared. Its scope has no rental income and no entity forms, and no checkout is in reach.
