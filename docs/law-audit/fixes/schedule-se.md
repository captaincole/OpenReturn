# Schedule SE — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-se-F2 | gap reported | A joint return's spouse with a business or farm and net earnings of $400 or more (`schedule-se/spouse.ts`) makes Schedule 2 lines 4 and 21, Form 1040 lines 23 and 24 and Schedule 1 line 15 a named gap, and files Schedule 2, whatever the must-file decision says; under $400 nothing changes. The full rule needs a second Schedule SE copy for the spouse and its amounts in every reader (Form 8959, the QBI forms, earned income), which the engine lacks. The open must-file question stays. | engine/tests/unit/federal/schedule-se/spouseBusiness.test.ts |
