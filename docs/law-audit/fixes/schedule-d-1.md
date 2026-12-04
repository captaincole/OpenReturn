# Schedule D-1 — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-d-1-F1 | already fixed | Lines 5 and 16 take Form 8824 with California amounts (received.ts), line 7 and line 17 add them, and a `ca_like_kind_exchange` fact with a different California basis is a differing key; the stale "Form 8824 has no rules" text is gone. | tests/unit/state/ca/schedule-d-1/received.test.ts |
| schedule-d-1-F2 | fixed | A sale whose California additional depreciation cannot be the federal amount (section 1250 property acquired before 1977, or inherited) makes the schedule file and asks for the sale's California amounts; until stated, the gap reaches Schedule CA line 4. | tests/unit/state/ca/schedule-d-1/lawAudit.test.ts |
| schedule-d-1-F4 | fixed | A gain or loss of an asset of an activity that is passive for California (every rental, a passive business) while FTB 3801 files is a gap, and the schedule files for it, so Schedule CA line 4 shows the gap and never a $0 adjustment. | tests/unit/state/ca/schedule-d-1/lawAudit.test.ts |
| schedule-d-1-F16 | fixed | A section 179 recapture whose federal deduction is above California's $25,000 limit (R&TC 17255(a)) and states no California amount is asked for; Part IV column (a) and Schedule CA line 3 are a gap until it is stated. | tests/unit/state/ca/schedule-d-1/lawAudit.test.ts |
