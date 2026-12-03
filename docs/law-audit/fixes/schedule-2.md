# Schedule 2 — law audit fixes

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-2-F1 | already fixed | Nothing: since e5835971 (2026-12-02) `schedule2OwnLines` figures lines 13, 17h and 17k from W-2 box 12 codes A, B, M, N, K and Z, Form 1099-MISC box 15 and Form 1099-NEC box 3, and an amount files Schedule 2; on a one-W-2 return codes A $300 and B $70 put $370 on Form 1040 line 23, code K or 20% of $50,000 on 1099-NEC box 3 puts $10,000 on line 17k. The stale "not exposed" comment is gone. | engine/tests/unit/federal/schedule-2/documentTaxesAlone.test.ts |
| schedule-2-F3 | already fixed | Nothing: since 8a3d842e (2026-11-29) Form 5329 Parts III, VI and VII read the traditional IRA, Archer MSA and HSA limits, an excess files Form 5329 and Schedule 2, and line 8 adds Part I and every other part (`schedule2Line8`). $6,000 against the $4,300 self-only HSA limit gives $102 on line 8; with a $10,000 code 1 distribution, $1,102. | engine/tests/unit/federal/5329/excessAlone.test.ts |
