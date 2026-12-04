# Schedule S — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-s-F1 | fixed | On a separate California return the other-state fact asks `jointOtherStateReturn`, and with a joint return `spouseCaliforniaIncome` (the spouse's separate Form 540 line 17); line 7 takes the joint tax in proportion to this return's line 17 (b-application-of-the-credit::b01). $6,000 of joint Massachusetts tax, $95,000 and $63,333 of California AGI: line 7 and line 11 are $3,600, not $6,000. | engine/tests/unit/state/ca/schedule-s/lawAudit.test.ts |
| schedule-s-F2 | fixed | New answer `taxKind` on the fact, asked for DC, NH and TN only: DC allows its unincorporated business tax, and its income tax only for a dual resident (`dualResident` now reads for DC too); NH its business profits tax; TN its excise tax. $3,000 of DC income tax for a taxpayer who is not a dual resident files no Schedule S, not a credit of up to $3,000. | engine/tests/unit/state/ca/schedule-s/lawAudit.test.ts |
| schedule-s-F9 | fixed | The comment above line 2's credit list and QUESTIONS.md item 4 now name every credit line 2 subtracts, each read from its own form. | none (comment) |
