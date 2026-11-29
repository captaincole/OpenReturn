# Form 8825: open questions

## Who files, and what the engine does with it

- A partnership or an S corporation files Form 8825 with Form 1065 or Form 1120-S (`irs-8825-inst-2025::sec::general-instructions::b01`; `irs-8825-face-2025::sec::face-page-1::b01`). The engine does not prepare those returns and will not.
- The form files only by the decision `decisions.scope.must_file_8825`. No fact files it. The individual's own rental properties (`rental.property.*`, Schedule E) are never read here.
- The entity's answers are their own facts (`facts/kinds/entityRental.ts`): one entity fact (`entity_rental.entity`: name, EIN, line 21, the line 22 sources) and one fact per property (`entity_rental.property.<slug>`).
- Line 23 goes to the entity's Schedule K line 2. Nothing goes to the individual's Schedule E or Form 1040. An owner's share reaches the return only through a Schedule K-1 (`federal/passThrough/`).
- Only one entity: there is one entity fact key, so a person who prepares two entities' forms cannot state the second. No proposal: a second entity is outside the product's scope.

## Doubts with no conflicting text

1. **Line 20b and line 23.** The face prints "20b ( )" and line 23 says "Combine lines 20a through 22a" (`face-page-1::b02`, `::b03`). Default: line 20b prints the expense total as a positive number inside the parentheses, and line 23 subtracts it. Changes dollars: no; it is the only reading the parentheses allow.
2. **Blank or 0.** A line with no stated amount prints blank. Line 18 is blank when a property states no expense; line 23 is blank when no line feeds it. Line 2a is a required answer, so a vacant property states 0 rents, and lines 2a, 2c and 20a print 0 (the blind fill left them blank). Changes dollars: no.
3. **Rounding.** Each stated amount rounds to the nearest dollar, and the totals add the rounded lines. Line 22a keeps the K-1 cents while adding and rounds the total (CLAUDE.md, "Whole-dollar rounding convention"). Changes dollars: at most $1 per line.
4. **Column (c).** "Column (c) is only required for partnerships and S corporations that have a Schedule M-3 filing requirement" (`line-1::b02`). The engine prints what the entity states and does not ask. It does not check the M-3 requirement (the Form 1065 and 1120-S instructions are not in the corpus). Codes A, B and F say "(specify)"; the engine prints a description when stated and does not require one. Changes dollars: no.
5. **Line 17 and Schedule A (Form 8825).** An entity with a Schedule M-3 requirement must attach Schedule A (Form 8825) and enter its total on line 17 (`::schedule-a-form-8825-rental-real::b01`). The engine has no Schedule A (Form 8825): the entity states the line 17 total. Changes dollars: no.
6. **Line 8 interest and line 14 depreciation.** Interest "may be limited" by the entity's Form 8990 (`::line-8-interest::b01`); depreciation comes from the entity's Form 4562 (`::line-14-depreciation::b01`). The engine's Forms 8990 and 4562 are the individual's, so the entity states each amount after its own limit. Changes dollars: no.
7. **Days.** Columns (d) and (e) print as stated. "For details, see section 280A" (`::allowable-codes-for-other-information::b01`): the form has no line that limits an expense by the days, so the engine applies no limit. Changes dollars: no.
8. **Property letters past Z.** The instructions allow as many page 2 copies as needed (`general-instructions::b01`) and give no letters past H. The engine continues E, F, ... Z, then AA to ZZ (the letter box holds two characters). Past ZZ (702 properties) the whole form is unsupported. Changes dollars: no.
9. **More than three line 22b sources.** "Attach a statement if more space is needed" (`face-page-1::b02`). The engine writes no statements, so line 22b is unsupported with four or more sources; line 22a still adds them all. Changes dollars: no.
10. **Activities for the passive rules.** With more than one rental activity, the entity attaches a statement to Schedule K by activity (`general-instructions::b02`). The engine writes no statement. Changes dollars: no.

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

A blind preparer filled 13 cases from the blank form and the instructions only (2026-11-29). Every dollar amount matched the engine. The one difference was blank against 0: a vacant property (no rents) prints 0 on lines 2a, 2c and 20a in the engine, blank in the blind fill (doubt 2). The blind preparer's doubts on rounding (doubt 3), blank totals (doubt 2) and the line 8 interest limit (doubt 6) are above.

## Second opinions

- **PolicyEngine-US 2.154.4** (commit 8769cc75bc): it does not model Form 8825 or any entity return. Rental income is a bare input (`tax_unit_rental_income` adds `rental_income`), so it has no constant or formula to compare.
- **IRS Direct File**: not compared. Its scope has no rental income and no entity forms, and no checkout is in reach.
