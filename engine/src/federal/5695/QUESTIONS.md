# Form 5695 — open questions

Each item is a place where the form and its 2025 instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount. Block ids are in `irs-5695-inst-2025` unless named. The items are sorted under three headings: two texts that conflict (each a decision in `DECISIONS.md`), work that could be done now, and a pattern change.

## Two texts conflict

### 13. Property related to building a new main home (decision 5695-2)

- Text: line 17e skips only "lines 18a through 20d"; the same block and the caution bar the credit for "expenses related to the construction of a new home" and say Part II "is only available for existing homes" (`line-17e::b01`, `who-can-take-the-credits::b02`).
- Default: an item's `relatedToHomeConstruction` answer. Absent means an existing home. It is asked only for Section B property, and only when line 17e is Yes; a filer with only Section B property is never asked line 17e, so such property counts unless the answer says otherwise.
- Changes dollars: yes, up to $600 for each item. Found by the blind fill (case 14).
- The statute disagrees with the caution (for `docs/law-findings.md`): 26 U.S.C. 25C(d)(1) (`usc-26-2025::sec::s25c::d-1`): "qualified energy property which is— (A) installed on or in connection with a dwelling unit located in the United States and used as a residence by the taxpayer, and (B) originally placed in service by the taxpayer." It names no existing-home condition. The instructions decide; a person may decide otherwise.

### Line 32a, the joint occupancy box (decision 5695-1)

- Text: the Section B rule checks the box when the occupants' credit is over the limit (`section-b-residential-energy-property::b04`); line 32a's own instruction checks it for every joint occupant who claims the credit (`line-32a::b01`).
- Default: the line's own instruction. Changes no dollars.

## Should we do this now

Each item below is a default where no text conflicts. "Done" means the engine applies the default now.

### 1. Line 10: the kilowatt capacity in half kW increments

- Text: "The nameplate capacity must be 0.5 kW or greater to claim the credit and may only be claimed in half kW increments. Multiply the kW capacity by $1,000" (`line-10::b01`). The form: "If less than 0.5 kW, enter -0-".
- Default: each fuel cell's capacity rounds down to the half kW (1.7 kW claims 1.5 kW), then the fuel cells are added. The whole kW and the tenth print in the two boxes.
- Changes dollars: yes, up to $499 on line 10 for one fuel cell.
- Now: done.

### 2. Joint occupancy of a fuel cell: line 10

- Text: the allocable cost is "the lesser of: 1. The amount you paid, or 2. The maximum qualifying cost of the property multiplied by a fraction" (`residential-clean-energy-credit::b05`, `b06`). Nothing is said about line 10.
- Default: line 8 holds the allocated cost; line 10 is the property's whole capacity times $1,000, as the form prints it. The $1,667 cost per half kW already holds the occupant's credit under $500 per half kW.
- Changes dollars: no in the cases tested; the Ava example is a unit test.
- Now: done.

### 3. Line 29h with joint occupants: the denominator

- Text: "Multiply $2,000 by a fraction. The numerator is the amount on line 29g. The denominator is the total amount paid by you and all other occupants for the item of property" (`section-b-residential-energy-property::b04`, `b05`).
- The gap: line 29g adds several items, and only some of them may be shared.
- Default: the denominator is what all occupants paid for every item on lines 29a to 29f; an item no one else paid for counts at the taxpayer's cost. The same reading serves each line's own limit (`allocatedLimit` in `partII.ts`) and line 28.
- Changes dollars: yes. Barmellin: $2,000 x 20,000 / 26,000 = $1,538.
- Now: done.

### 4. When the joint occupancy rule lowers a line

- Text: the allocation applies "If the aggregate credit that would be allowed to all occupants for any item of property exceeds the credit limit" (`section-b-residential-energy-property::b04`).
- Default: the line takes the smaller of 30% of the taxpayer's cost (with its limit) and the limit times the taxpayer's share. The second is the smaller exactly when the occupants' credit is over the limit. Line 28 is $1,200 times the share only when line 27 is over $1,200.
- Changes dollars: no (this follows the text).
- Now: done.

### 5. A battery under 3 kWh next to one of 3 kWh or more

- Text: line 5a asks one question for all battery storage technology; "If you check the 'No' box, you can't include any battery storage technology costs on line 5b" (`lines-5a-and-5b::b01`).
- Default: Yes when one battery has 3 kWh or more; line 5b adds only the batteries of 3 kWh or more.
- Changes dollars: yes, the cost of a small battery is left out.
- Now: done.

### 6. The address above line 1 and line 7b

- Text: "list the complete address of the home with the greatest total cost ... Then, attach a statement listing the additional addresses" (`specific-instructions::b01`).
- Default: the home of lines 1 to 4 and 5b with the greatest total cost; a tie keeps the first home recorded. A property with no home is at the home on the return. Line 7b is the first fuel cell's home, or the home on the return. The engine writes no statement.
- Changes dollars: no.
- Now: done.

### 7. Statements the instructions ask for

- Text: lines 19e, 20b, 22b, 23b, 24b, 29b, 29d and 29f: "attach a statement to your return listing the QMID and cost of each item"; lines 7c and 32a: "attach a statement"; more homes for Part I (`specific-instructions::b01`).
- Default: the engine prints the lines and writes no statement, as in `docs/rule-decisions.md` row 13.
- Changes dollars: no.
- Now: not done, because the engine writes no attached statement for any form, so a statement writer is its own change.

### 8. QMID boxes 5 to 17

- Text: "you must include the four-character alphanumeric unique qualified manufacturer identification number (QMID) for each item" (`what-s-new::b01`).
- Default: the 13 shaded boxes after the first four stay blank. A missing QMID on a door, window, skylight, energy property or enabling property lists the invoice again as a missing input (`part-ii::b01`). Insulation and audits have no QMID box.
- Changes dollars: no.
- Now: done.

### 9. Line 31 and a gap in a credit it subtracts

- Text: the worksheet subtracts Schedule 3 lines 6l, 1, 2, 6d, 3 and 4 (`energy-efficient-home-improvement-credit-limit::b01`).
- Default: a gap in lines 6l, 1, 2, 3 or 4 makes lines 31 and 32 a gap with its reason, as line 14 does (law audit 5695-F19). Schedule 3 line 5b still reads a line 32 gap as blank; that is Schedule 3's change to make.
- Changes dollars: yes, when Form 1116 or another listed credit is a gap.
- Now: done.

### 10. Line 26 with a No on line 21a or 21b

- Text: "If you checked the 'No' box for line 21a or 21b ... Skip lines 22 through 25 and line 29. Go to line 26."
- Default: an audit counts when line 26a is Yes: the main home is in the United States and the stated answer `home_energy.audit_qualifies` says the audit had an inspection and a written report by a Qualified Home Energy Auditor (`line-26a::b01`). Lines 21a and 21b do not touch it.
- Changes dollars: yes, up to $150. A unit test has it.
- Now: done.

### 11. Line 25b codes

- Text: codes A to G, each "reported on Form 5695, line 20a / 22a / 23a / 24a / 29a / 29c / 29e" (`line-25b::b01`, `b02`).
- Default: the codes of the kinds the enabling property states it enables, each once, in the list's order. The engine does not check that the return holds such an item.
- Changes dollars: no.
- Now: done.

### 12. Line 25a and property installed in 2024

- Text: enabling and enabled property installed in consecutive years may be treated as installed in the later year (`line-24b::b02`).
- Default: the stated answer `home_energy.enabling_property_both_installed_2025` says Yes when both were installed in 2025 or are treated so. An enabled property installed in 2026 gets No: the credit ends after 2025 (`what-s-new::b01`).
- Changes dollars: no (a stated answer).
- Now: done.

### 14. Lines 21a and 21b have their own answers

- Text: line 17a asks about "your main home located in the United States"; line 21a asks about "a home located in the United States that you use as a residence". Line 17b asks for the "original user"; line 21b asks whether the property was "originally placed into service by you" (`irs-5695-face-2025::sec::face-part-ii::b01`, `b04`).
- Default: line 21b is `home_energy.placed_in_service_by_you`, asked for Section B property. Line 21a is Yes without a question when all Section B property is at the main home in the United States; otherwise `home_energy.residence_in_us` is asked (law audit 5695-F4, F5).
- Changes dollars: yes, for property at a second home or property placed in service by someone else.
- Now: done.

### 15. Section A needs an owned main home; an item's nonbusiness share; a valid QMID

- Text: Section A components are installed "on or in your main home that you owned during 2025" (`section-a-qualified-energy-efficiency::b01`); "If less than 80% of the use of an item is for nonbusiness purposes, only that portion of the costs that is allocable to the nonbusiness use can be used" (`who-can-take-the-credits::b02`); a QMID is "four-character alphanumeric" (`what-s-new::b01`).
- Default: `home_energy.owns_main_home` is asked for Section A property; the form has no box, so a No leaves lines 17d through 20d blank. With a home office on the return, each item's `nonbusinessUsePercent` is asked. A QMID that is not four letters or digits is asked again. While any of these is missing, every Part II amount line waits (law audit 5695-F1, F2, F3).
- Changes dollars: yes.
- Now: done.

### Other forms that read line 5a

- Forms 8801, 8834, 8911, 8912 and 3800 still list Form 5695 as a form whose Schedule 3 line 5a the engine does not compute, so their limit lines are gaps whenever Form 5695 files. Schedule 3 line 5a is computed now. Each form's owner can drop the entry.
- The Schedule 8812 comment on Credit Limit Worksheet A says line 5a is unsupported; it now reads the value.
- Now: not done, because each entry is in another form's folder, which this change does not edit.

## Pattern change

### Proposals for a discussion

- **Spouses with separate main homes.** "If you are filing a joint return ... Complete lines 17a through 30 of a separate Form 5695 for each main home ... enter the combined amount on line 30 of one of the forms" (`section-b-residential-energy-property::b03`). Before: the engine has no fact that says which spouse's main home an invoice serves, prints one copy, and puts all Part II property at one main home. After: an `owner` on each invoice for a joint return, and a copy of pages 2 to 4 for each main home, with line 30 combined on the first.

## Second opinions

- PolicyEngine-US 2.155.7 (commit edf32cac4b), `variables/gov/irs/credits/energy_efficient_home_improvement`, `residential_clean_energy` and their parameters, compared on 2026-11-29.
- Constants agree: 30% for both parts through 2025 and none after; $1,200 yearly limit; $600 for each item of energy property and for windows and skylights; $500 for all doors (PolicyEngine leaves out the $250 for one door, which the engine has from line 19c); $150 for audits; $2,000 for heat pumps, heat pump water heaters and biomass stoves and boilers, added after the $1,200 limit (lines 28 to 30).
- Line 31: the same credits (Schedule 3 lines 1, 2, 6d, 3, 4; PolicyEngine does not model line 6l).
- Line 14: PolicyEngine subtracts the same credits and Form 5695 line 32, the clean vehicle credits and the child tax credit with the Worksheet B rule, but not Schedule 3 lines 6g, 6c and 6h. The engine follows the worksheet, which lists all three (`residential-clean-energy-credit-limit::b02`). A scope difference. A unit test locks the Worksheet B route on a joint return with two children (`form.test.ts`).
- Fuel cells: PolicyEngine caps the cost at $1,000 per kW and then takes 30%. The form caps the credit: line 11 is the smaller of line 9 (30%) and line 10 (kW times $1,000), as 25D(b)(1) does. The engine follows the form; PolicyEngine's reading gives $300 per kW. Not filed upstream.
- PolicyEngine does not model the 3 kWh battery rule, the joint occupancy rules, QMIDs, the construction rule or the carryforward; those had no second opinion.
- IRS Direct File: no checkout is available here; not compared.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Part I lines 1 to 6b, 12 to 16 | stated rule |
| Part I fuel cell, joint occupancy (lines 7c, 8) | published example with numbers (Ava and Bruce) |
| Part I line 10, half kW increments | stated rule, own reading of the boxes |
| Line 14 worksheet | stated rule |
| Part I address, line 7b | own reading |
| Part II Section A lines 17a to 20d | stated rule |
| Part II Section B lines 21a to 26c | stated rule |
| Line 21c homes, line 25b codes | own reading |
| Lines 27 to 32 | stated rule |
| Joint occupancy limits (lines 28, 29h, each line) | own reading of a stated rule |
| Lines 32a, 32b | stated rule (decision 5695-1) |
| QMID boxes 5 to 17 | stated rule (blank) |
| Line 21c with a fifth home, line 25d with a third QMID | unsupported for that case |
