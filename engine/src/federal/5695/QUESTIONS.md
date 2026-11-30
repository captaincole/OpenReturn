# Form 5695 — open questions

Each item is a place where the form and its 2025 instructions do not settle a rule. It gives the text, the block id, the default the engine applies, and whether the default can change a dollar amount. Block ids are in `irs-5695-inst-2025` unless named.

## 1. Line 10: the kilowatt capacity in half kW increments

- Text: "The nameplate capacity must be 0.5 kW or greater to claim the credit and may only be claimed in half kW increments. Multiply the kW capacity by $1,000" (`line-10::b01`). The form: "If less than 0.5 kW, enter -0-".
- Default: each fuel cell's capacity rounds down to the half kW (1.7 kW claims 1.5 kW), then the fuel cells are added. The whole kW and the tenth print in the two boxes.
- Changes dollars: yes, up to $499 on line 10 for one fuel cell.

## 2. Joint occupancy of a fuel cell: line 10

- Text: the allocable cost is "the lesser of: 1. The amount you paid, or 2. The maximum qualifying cost of the property multiplied by a fraction" (`residential-clean-energy-credit::b05`, `b06`). Nothing is said about line 10.
- Default: line 8 holds the allocated cost; line 10 is the property's whole capacity times $1,000, as the form prints it. The $1,667 cost per half kW already holds the occupant's credit under $500 per half kW.
- Changes dollars: no in the cases tested; the Ava example is a unit test.

## 3. Line 29h with joint occupants: the denominator

- Text: "Multiply $2,000 by a fraction. The numerator is the amount on line 29g. The denominator is the total amount paid by you and all other occupants for the item of property" (`section-b-residential-energy-property::b04`, `b05`).
- The gap: line 29g adds several items, and only some of them may be shared.
- Default: the denominator is what all occupants paid for every item on lines 29a to 29f; an item no one else paid for counts at the taxpayer's cost. The same reading serves each line's own limit (`allocatedLimit` in `partII.ts`) and line 28.
- Changes dollars: yes. Barmellin: $2,000 x 20,000 / 26,000 = $1,538.

## 4. When the joint occupancy rule lowers a line

- Text: the allocation applies "If the aggregate credit that would be allowed to all occupants for any item of property exceeds the credit limit" (`section-b-residential-energy-property::b04`).
- Default: the line takes the smaller of 30% of the taxpayer's cost (with its limit) and the limit times the taxpayer's share. The second is the smaller exactly when the occupants' credit is over the limit. Line 28 is $1,200 times the share only when line 27 is over $1,200.
- Changes dollars: no (this follows the text).

## 5. A battery under 3 kWh next to one of 3 kWh or more

- Text: line 5a asks one question for all battery storage technology; "If you check the 'No' box, you can't include any battery storage technology costs on line 5b" (`lines-5a-and-5b::b01`).
- Default: Yes when one battery has 3 kWh or more; line 5b adds only the batteries of 3 kWh or more.
- Changes dollars: yes, the cost of a small battery is left out.

## 6. The address above line 1 and line 7b

- Text: "list the complete address of the home with the greatest total cost ... Then, attach a statement listing the additional addresses" (`specific-instructions::b01`).
- Default: the home of lines 1 to 4 and 5b with the greatest total cost; a tie keeps the first home recorded. A property with no home is at the home on the return. Line 7b is the first fuel cell's home, or the home on the return. The engine writes no statement.
- Changes dollars: no.

## 7. Statements the instructions ask for

- Text: lines 19e, 20b, 22b, 23b, 24b, 29b, 29d and 29f: "attach a statement to your return listing the QMID and cost of each item"; lines 7c and 32a: "attach a statement"; more homes for Part I (`specific-instructions::b01`).
- Default: the engine prints the lines and writes no statement, as in `docs/rule-decisions.md` row 13.
- Changes dollars: no.

## 8. QMID boxes 5 to 17

- Text: "you must include the four-character alphanumeric unique qualified manufacturer identification number (QMID) for each item" (`what-s-new::b01`).
- Default: the 13 shaded boxes after the first four stay blank. A missing QMID on a door, window, skylight, energy property or enabling property lists the invoice again as a missing input (`part-ii::b01`). Insulation and audits have no QMID box.
- Changes dollars: no.

## 9. Line 31 and a gap in a credit it subtracts

- Text: the worksheet subtracts Schedule 3 lines 6l, 1, 2, 6d, 3 and 4 (`energy-efficient-home-improvement-credit-limit::b01`).
- Default: line 31 counts a gap there as 0, as it did before; Forms 8396 and 8812 read line 32 in that case and their tests lock it. Line 14 (Part I) is new and is a gap when one of its credits is a gap.
- Changes dollars: yes, when Form 1116 or another listed credit is a gap. Follow-up: make line 31 a gap too, with the 8396 and 8812 tests.

## 10. Line 26 with a No on line 21a or 21b

- Text: "If you checked the 'No' box for line 21a or 21b ... Skip lines 22 through 25 and line 29. Go to line 26."
- Default: an audit counts when the main home is in the United States (the line 17a and 21a answer), whatever line 21b says. Before, a No on line 21b also dropped the audit.
- Changes dollars: yes, up to $150. No locked scenario has this case.

## 11. Line 25b codes

- Text: codes A to G, each "reported on Form 5695, line 20a / 22a / 23a / 24a / 29a / 29c / 29e" (`line-25b::b01`, `b02`).
- Default: the codes of the kinds the enabling property states it enables, each once, in the list's order. The engine does not check that the return holds such an item.
- Changes dollars: no.

## 12. Line 25a and property installed in 2024

- Text: enabling and enabled property installed in consecutive years may be treated as installed in the later year (`line-24b::b02`).
- Default: the stated answer `home_energy.enabling_property_both_installed_2025` says Yes when both were installed in 2025 or are treated so. An enabled property installed in 2026 gets No: the credit ends after 2025 (`what-s-new::b01`).
- Changes dollars: no (a stated answer).

## Other forms that read line 5a

- Forms 8801, 8834, 8911, 8912 and 3800 still list Form 5695 as a form whose Schedule 3 line 5a the engine does not compute, so their limit lines are gaps whenever Form 5695 files. Schedule 3 line 5a is computed now. Each form's owner can drop the entry.
- The Schedule 8812 comment on Credit Limit Worksheet A says line 5a is unsupported; it now reads the value.

## Proposals for a discussion

- **Spouses with separate main homes.** "If you are filing a joint return ... Complete lines 17a through 30 of a separate Form 5695 for each main home ... enter the combined amount on line 30 of one of the forms" (`section-b-residential-energy-property::b03`). The engine has no fact that says which spouse's main home an invoice serves, and the form prints one copy. A proposal: an `owner` on each invoice for a joint return, and a copy of pages 2 to 4 for each main home, with line 30 combined on the first. Until then, all Part II property is at one main home.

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
