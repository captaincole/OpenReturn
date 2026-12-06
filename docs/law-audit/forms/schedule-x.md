# Schedule X (California) — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-x`
- **Audit date:** 2026-12-05
- **Kept findings:** 2 Class 1 / 1 Class 2 / 3 Class 3 / 0 Class 4 (6 total)
- **Worked examples in the instructions:** 0

## Class 1: the texts agree and the engine does something else or less

**schedule-x-F1** (high confidence). Header name uses federal instead of California filing status.

- Text, `ca-540-sched-x-face-2025::sec::face-header::b01`: "Name(s) as shown on amended tax return Your SSN or ITIN"
- Engine: 0.header.name calls namesOnReturn(info) (which checks federal info.filingStatus === "married_filing_jointly") instead of namesOnCaliforniaReturn(info) (which checks info.californiaFilingStatus), and withRdpPartnerGaps leaves header fields unguarded. Form 540 prints the spouse/RDP name based on info.californiaFilingStatus === "married_filing_jointly" (540/header.ts:29-32), so whenever California and federal filing statuses differ, Schedule X's header name disagrees with the amended California return (omitting the second partner on an RDP joint return, or printing both spouses on a separate California return after a joint federal return).
- Effect: no dollars
- Who meets this: rare (registered domestic partners filing jointly in California with a non-joint federal return, or married couples filing jointly federally and separately in California)
- Code: `engine/src/state/ca/schedule-x/bindings.ts:197`
- Note from the check: Verified in schedule-x/bindings.ts:14,197,206 and federal/returnNames.ts:7-23: 0.header.name calls namesOnReturn(info) (which checks federal info.filingStatus) instead of namesOnCaliforniaReturn(info) (which checks info.californiaFilingStatus), and withRdpPartnerGaps (schedule-rdp/rdpFiling.ts:81-105) leaves header fields unguarded. Form 540 (540/header.ts:29-32) and Form 540NR (540nr/header.ts:25-36) use californiaFilingStatus, so Schedule X prints the wrong name(s) whenever federal and California filing statuses differ (same bug pattern as 3503-F4, 3521-F8, 3870-F3, etc., occurring independently in Schedule X's bindings).

**schedule-x-F2** (high confidence). Stale comments claim no Form 540 handoff and list fixed gaps.

- Text, `ca-540-sched-x-inst-2025::sec::line-11-refund::b01`: "The refund amount on Schedule X, line 11 will be carried over to your amended tax return as your total direct deposit amount and will be entered as shown below:"
- Text, `ca-540nr-booklet-2025::sec::amount-you-want-applied-to-your-2026-estimated-tax::b01`: "Enter zero on amended Form 540NR, line 102 and get the instructions for Schedule X for the actual amount you want applied to your 2026 estimated tax."
- Engine: The top comment in schedule-x/bindings.ts:5 states 'Nothing goes back to Form 540.', and schedule-x/QUESTIONS.md:40-49, 122-123 states that gap-aware cross-form reads are 'not now' and that Form 540NR line 102 and the AMENDED boxes of Forms 540NR and 540 2EZ 'stay unsupported'. In actual code, Schedule X line 11 is carried to direct deposit on Form 540 (540/directDeposit.ts:25), Form 540 2EZ (540-2ez/refund.ts:120), and Form 540NR (540nr/directDeposit.ts:15-55 via fromForm540); all three forms check their AMENDED box when Schedule X files (540/headerAnswers.ts:24, 540-2ez/headerAnswerLines.ts:26, 540nr/header.ts:143-146); Form 540NR line 102 returns 0 (540nr/refundOrAmountDue.ts:116); and withGapsOnRead (gapsOnRead.ts, engine.ts:197) propagates upstream gaps engine-wide.
- Effect: no dollars
- Who meets this: common (misleads readers and audits of Schedule X cross-form behavior; no taxpayer output change)
- Code: `engine/src/state/ca/schedule-x/bindings.ts:5`
- Note from the check: Verified in schedule-x/bindings.ts:5 ('Nothing goes back to Form 540.') and schedule-x/QUESTIONS.md:40-49,122-123,136-142,183-192: Schedule X line 11 is carried to direct deposit on Form 540 (540/directDeposit.ts:23-25), Form 540 2EZ (540-2ez/refund.ts:118-120), and Form 540NR (540nr/directDeposit.ts:15-55 via 540nr/fromForm540.ts:58,69); all three forms set their AMENDED checkbox when Schedule X files (540/headerAnswers.ts:23-24, 540-2ez/headerAnswerLines.ts:25-26, 540nr/header.ts:143-146); Form 540NR line 102 returns 0 when Schedule X files (540nr/refundOrAmountDue.ts:116); and withGapsOnRead (gapsOnRead.ts, engine.ts:197) propagates upstream cross-form gaps.

## Class 2: two texts disagree and the engine follows one

**schedule-x-F3** (high confidence). Line 2 'Overpaid tax' face vs instructions definition.

- Text, `ca-540-sched-x-face-2025::sec::face-part-i::b01`: "2 Overpaid tax, if any, as shown on original tax return or as previously adjusted by the FTB. See instructions"
- Text, `ca-540-inst-2025::sec::line-97-overpaid-tax::b01`: "If the amount on line 95 is more than the amount on line 64, your payments and credits are more than your tax. Subtract the amount on line 64 from the amount on line 95. Enter the result on line 97."
- Text, `ca-540-sched-x-inst-2025::sec::line-2-overpaid-tax::b01`: "Enter the overpaid tax (refund + amount applied to your estimated tax, if any) from your original tax return. If the FTB changed your original tax return and the result was an additional overpayment of tax, also include the amount on line 2."
- Engine: Follows the Schedule X line 2 instructions (author decision schedule-x-2): sums originalRefund + originalAppliedToEstimatedTax + ftbAdditionalOverpayment minus ftbOverpaymentReduction (net of voluntary contributions and penalties), rather than reading the gross 'Overpaid tax' line (Form 540 line 97 / Form 540NR line 101 / Form 540 2EZ line 32).
- Effect: If the original Form 540 had $650 on line 97 ('Overpaid tax'), a $25 voluntary contribution on line 110, $0 applied to estimated tax, and a $625 refund on line 115, the instructions/engine enter $625 on Schedule X line 2, whereas using Form 540 line 97 ('Overpaid tax') would enter $650 — reducing an amended refund on line 11 (or increasing amount owed on line 7) by $25.
- Who meets this: rare (amended returns where the original return had an overpayment reduced by voluntary contributions or penalties/interest)
- Code: `engine/src/state/ca/schedule-x/lines.ts:61`
- Note from the check: Verified in schedule-x/lines.ts:45-68 (recorded author decision schedule-x-2): Schedule X face line 2 asks for 'Overpaid tax, if any, as shown on original tax return' (matching Form 540 line 97 / Form 540NR line 101 / Form 540 2EZ line 32, gross of voluntary contributions and lines 112-113 penalties/interest), whereas Schedule X line 2 instructions define it as '(refund + amount applied to your estimated tax, if any)' (net of contributions and penalties/interest). Engine follows the instructions, producing a real dollar difference when voluntary contributions or penalties reduced the original overpayment.

## Class 3: a text is unclear, in error, or not in the library

**schedule-x-F4** (high confidence). Line 2 instructions silent on FTB overpayment reductions.

- Text, `ca-540-sched-x-face-2025::sec::face-part-i::b01`: "2 Overpaid tax, if any, as shown on original tax return or as previously adjusted by the FTB. See instructions"
- Text, `ca-540-sched-x-inst-2025::sec::line-2-overpaid-tax::b01`: "Enter the overpaid tax (refund + amount applied to your estimated tax, if any) from your original tax return. If the FTB changed your original tax return and the result was an additional overpayment of tax, also include the amount on line 2."
- Engine: Subtracts taxpayer-stated ftbOverpaymentReduction from the sum of originalRefund, originalAppliedToEstimatedTax, and ftbAdditionalOverpayment, floored at 0 (lines.ts:61-68), giving effect to the form face's 'or as previously adjusted by the FTB' even though the instructions address only an FTB adjustment that increased the overpayment.
- Effect: If the original return claimed a $1,000 refund and the FTB reduced it by $400 before refunding $600, the engine enters $600 on line 2 instead of $1,000, making an amended refund on line 11 $400 larger (or amount owed on line 7 $400 smaller) than ignoring the FTB reduction.
- Who meets this: rare (amended returns where the FTB previously reduced the original overpayment before refunding or applying it)
- Code: `engine/src/state/ca/schedule-x/lines.ts:67`
- Note from the check: Verified in schedule-x/lines.ts:57-68: Schedule X face line 2 states 'or as previously adjusted by the FTB', whereas the line 2 instructions address only FTB adjustments resulting in an additional overpayment and are silent on FTB reductions of the original overpayment. Engine subtracts taxpayer-stated ftbOverpaymentReduction floored at 0.

**schedule-x-F5** (high confidence). Line 11 form face and instructions omit subtraction formula.

- Text, `ca-540-sched-x-face-2025::sec::face-part-i::b01`: "11 REFUND. See instructions."
- Text, `ca-540-sched-x-inst-2025::sec::line-11-refund::b01`: "If you are entitled to a refund greater than the amount claimed or allowed on your original tax return, your Schedule X should show only the additional amount due to you. This amount will be refunded separately from the amount allowed on your original tax return."
- Engine: Computes line 11 as line 9 minus line 10 (treating blank line 10 as 0), returning undefined when line 9 is blank and 0 when line 10 equals line 9 (lines.ts:114).
- Effect: With a $1,000 refund subtotal on line 9 and $300 applied to 2026 estimated tax on line 10, the engine enters $700 on line 11 (subtracting line 10 from line 9; omitting the subtraction would overstate the refund by $300).
- Who meets this: common (every amended return with a refund on Schedule X)
- Code: `engine/src/state/ca/schedule-x/lines.ts:114`
- Note from the check: Verified in schedule-x/lines.ts:94-95,114 and QUESTIONS.md:51-58: genuine drafting omission in both the 2025 Schedule X face ('11 REFUND. See instructions.') and line 11 instructions, neither of which states the subtraction formula ('subtract line 10 from line 9'). Engine computes line 9 minus (line 10 ?? 0).

**schedule-x-F6** (medium confidence). Line 1 omits amended-return line number when penalties apply.

- Text, `ca-540-sched-x-face-2025::sec::face-part-i::b01`: "1 Enter the amount you owe, as shown on the amended tax return"
- Text, `ca-540-sched-x-inst-2025::sec::line-1-amount-you-owe::b01`: "Enter the amount you owe from your amended tax return."
- Text, `ca-540-inst-2025::sec::line-111-amount-you-owe::b01`: "If you do not have an amount on line 99, add the amount on line 94, line 96, line 100, and line 110, if any. Enter the result on line 111."
- Text, `ca-540-inst-2025::sec::line-114-total-amount-due::b01`: "Yes: Add line 111, line 112, and line 113. Enter the result on line 114. For payment options, see line 111 instructions."
- Engine: Reads the amended return's 'Amount you owe' line — Form 540 line 111, Form 540NR line 121, or Form 540 2EZ line 35 (author decision schedule-x-1) — rather than 'Total amount due' (Form 540 line 114 / Form 540NR line 124), so interest/late penalties (line 112) and FTB 5805/5805F underpayment penalties (line 113) are excluded from Schedule X line 1 (even though Form 540 line 115 refund, read by Schedule X line 4, deducts lines 112–113).
- Effect: With $500 owed on amended Form 540 line 111 and a $120 FTB 5805 estimated tax penalty on line 113 (line 114 = $620), the engine enters $500 on Schedule X line 1 instead of $620, making Schedule X line 7 $120 lower (leaving the $120 penalty for Schedule X line 8a or FTB billing).
- Who meets this: rare (amended returns owing additional tax that also include interest, late penalties, or an FTB 5805/5805F estimated tax penalty on Form 540 lines 112–113)
- Code: `engine/src/state/ca/schedule-x/bindings.ts:52`
- Note from the check: Verified in schedule-x/bindings.ts:42-68 (recorded author decision schedule-x-1): neither Schedule X face nor its line 1 instructions name a line number on the amended return, leaving ambiguous whether to read Form 540 line 111 / Form 540NR line 121 ('Amount You Owe', excluding lines 112-113 / 122-123 interest and penalties) or Form 540 line 114 / Form 540NR line 124 ('Total Amount Due', including them), even though Form 540 line 115 / Form 540NR line 125 (read by Schedule X line 4) deducts lines 112-113 / 122-123. Engine reads line 111 / line 121 / line 35.

## Candidates the check rejected

None.
