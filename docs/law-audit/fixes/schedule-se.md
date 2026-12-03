# Schedule SE — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-se-F2 | fixed | One Schedule SE for each person whose facts make them file (`schedule-se/person.ts`, `copies.ts`, spec.ts `copies`): each copy takes its owner's businesses, farms, answers (the spouse's under `self_employment.spouse.`), W-2 wage base and own Forms 4137 and 8919; the facts decide who files, so the open must-file question and the named gap of the earlier pass are gone. Schedule 2 line 4, Schedule 1 line 15, Form 8959 line 8 and its must-file test, the IRA deduction (Schedule 1, Forms 5329 and 8606), Forms 2441, 4563, 5074 and 8689 and EIC Worksheet B add or pick each copy; Form 2210 Schedule AI with two copies is a named gap. | engine/tests/unit/federal/schedule-se/spouseBusiness.test.ts |
