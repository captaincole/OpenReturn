# Schedule H — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-h-F2 | already fixed | Nothing: with the household answers stated and no household W-2, the employees are an empty list, so lines A and B print No and line C Yes (`resolveInfo.ts` householdEmployeesOf). Two sitters at $1,500 in one quarter: A No, B No, C Yes. | tests/unit/federal/schedule-h/lawAudit.test.ts |
| schedule-h-F3 | already fixed | Nothing: line 1 takes at most $176,100 of each employee's box 3 (`lines.ts` line1Wages). A $200,000 box 3 gives line 1 $176,100 and line 2 $21,836. | tests/unit/federal/schedule-h/lawAudit.test.ts |
| schedule-h-F4 | already fixed | Nothing: Parts II and III are rules, line 27 is Yes on the line C path, and Schedule 2 line 9 reads line 26; Schedule 2 line 21, Form 1040 line 24 and Form 2210 wait while it waits. The finding's example puts $18 on Schedule 2 lines 9 and 21 and on Form 1040 line 24. | tests/unit/federal/schedule-h/lawAudit.test.ts |
