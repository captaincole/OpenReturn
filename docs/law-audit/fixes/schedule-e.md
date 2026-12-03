# Schedule E — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-e-F5 | fixed | A unit with personal-use days takes the rental part of each expense (an expense of the rental alone in full, decision schedule-e-2); a home rented 15 days or more runs Pub. 527 Worksheet 5-1 with last year's carryovers (new stated answers) and waits on the deduction choice; an itemizer's home with interest or taxes and a rental loss, and Form 4562 depreciation with personal use, are gaps. | tests/unit/federal/schedule-e/personalUse.test.ts |
| schedule-e-F6 | fixed | A home rented fewer than 15 days is on no return (statedRentalsOnReturn): it takes no column, files no Schedule E, and no longer blocks lines 23a–26 and 41. | tests/unit/federal/schedule-e/personalUse.test.ts |
| schedule-e-F7 | fixed | A 1099-MISC with box 1 or box 2 names a business, a rental property (new rentalPropertyId) or personal property rent (new personalPropertyRental); until then Schedule E asks for it, and a named property must state the line the form starts. Personal property rent makes Schedule 1 line 8l asked. | tests/unit/federal/schedule-e/miscRentsAndRoyalties.test.ts |
| schedule-e-F4 | fixed (side effect of F5) | A dwelling unit used as a home is not a passive activity (rentals/passive.ts), so Form 8582 no longer takes it. | tests/unit/federal/schedule-e/personalUse.test.ts |
