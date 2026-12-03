# Schedule RDP — law audit fixes

The California RDP Adjustments Worksheet (FTB Pub. 737, pages 9 and 10). Tests are under engine/tests/unit/state/ca/schedule-rdp/.

| Finding | Outcome | What changed | Test |
| --- | --- | --- | --- |
| schedule-rdp-F2 | fixed | A separate return (or a former RDP's single one) without Form 8958 asks `ca_rdp.community_income_split`: true keeps column A, false is a named gap that asks for the community property items. With the items, Form 1040 already reports this filing's half (1040-F20), so column A does too ($95,000 and $38,000 of community wages: $66,500). | lawAudit.test.ts |
| schedule-rdp-F3 | fixed | A gap upstream was already fixed by the gap-on-read rule (column D and Form 540 line 13 are blank behind it; locked by a test). A waiting Schedule D line 16 was read as $0: line 7a and column D now wait while Schedule D files and its line 16 is blank. | lawAudit.test.ts |
| schedule-rdp-F7 | fixed | The couple's line 6b adds this filing's Form 8815 line 14, Form 8839 line 30 and Form 4563 line 15 (Pub. 915 Worksheet 1), and the partner's, from a new field of the stated return (`exclusions`), asked when either return has social security or student loan interest. Line 21 adds either partner's Form 4563 income instead of a gap. Form 2555 stays a gap, as on Form 1040. | lines.test.ts, lawAudit.test.ts |
| schedule-rdp-F9 | fixed | Line 3 is asked when this filing's Schedule C business elects section 179 or carries one over (separately 50%, jointly the couple's limits need the partner's figures). A farm's section 179 is already a gap on Schedule F. | lawAudit.test.ts |
| schedule-rdp-F11 | fixed | Line 3 is asked when a business's reforestation on one property passes $5,000 on a separate return, or both partners have line 3 amounts jointly. | lawAudit.test.ts |
| schedule-rdp-F15 | fixed | A separate return figures line 8c column C: this filing's Form 982 line 1e exclusion over $375,000 ($500,000 excluded adds $125,000). A joint return asks line 8c when this filing has such an exclusion; the partner's is on no line. | lawAudit.test.ts |
| schedule-rdp-F17 | fixed | Line 24c column D is 0 when the couple's AGI without the exclusion is over $1,000,000 ($500,000 separately); decision schedule-rdp-7 (no column C box on the line). | lines.test.ts |
| schedule-rdp-F18 | fixed | Line 12 is asked with a qualified performing artist's Form 2106 fact: separately unless the partners lived apart all year, jointly for the couple's AGI test; also jointly when the partner's line 12 has an amount. | lawAudit.test.ts |
| schedule-rdp-F19 | fixed | Line 17 is asked when either return takes the self-employed health insurance deduction. | lawAudit.test.ts |
| schedule-rdp-F21 | fixed | When either partner paid student loan interest, the worksheet asks this filing's dependent answer and the partner's (a new field, `claimedAsDependent`); either one claimed makes line 21 column D 0 (it was a gap for this filing and unchecked for the partner). | lawAudit.test.ts |
| schedule-rdp-F22 | fixed | Line 24d is asked when investment timber reforestation passes $5,000 on one property on a separate return (or with a stated Schedule 1 line 24d amount), or both partners have line 24d amounts jointly. | lawAudit.test.ts |
