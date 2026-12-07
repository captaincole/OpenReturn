# Schedule X (California, 2025): open questions

The form has no answer key, and the FTB publishes no example with numbers
for it. Each item is a place where the form and its instructions do not
settle a rule: the source text, the default, and whether it changes dollars.

**This is not amended-return support.** The engine computes one return. It
has no state in which that return is "the amended one", and no fact about the
original return except what the taxpayer states for this schedule. When the
decision `decisions.scope.must_file_schedule_x` says the return is amended,
the engine prints the explanation: Part I reconciles the return this run
computes with the original return's stated results, and Part II prints the
stated reasons.

## Two texts conflict

Each is decided and has a row in `DECISIONS.md` and a `DECISION` comment.

- **schedule-x-1, line 1.** Form 540 line 111 ("Amount you owe"), not line
  114 ("Total amount due"). Comment in `bindings.ts`.
- **schedule-x-2, line 2.** The original refund plus the amount applied to
  estimated tax (the instructions), not the original "Overpaid tax" line
  (the form face). Comment in `lines.ts`.

## Should we do this now

### 1. Line 2 after an FTB change that lowered the overpayment — done

- Source: the face, "Overpaid tax, if any, as shown on original tax return
  or as previously adjusted by the FTB"
  (`ca-540-sched-x-face-2025::sec::face-part-i::b01`). The instructions name
  only an increase: "If the FTB changed your original tax return and the
  result was an additional overpayment of tax, also include the amount"
  (`ca-540-sched-x-inst-2025::sec::line-2-overpaid-tax::b01`).
- Done: the fact has `ftbOverpaymentReduction`, which line 2 takes off, down
  to 0. A bill that the taxpayer paid stays on line 5. The two texts do not
  conflict: the instructions are silent on a decrease, and the face covers it.
- Changes dollars: yes, only when the FTB lowered the refund.

### 2. A corrected-return line that is a gap — done

- Source: Part I lines 1 and 4 read the corrected return's amount owed and
  refund (`bindings.ts`, `CORRECTED_RETURNS`).
- Done: `withGapsOnRead` (`gapsOnRead.ts`, applied in `engine.ts`) intercepts
  cross-form reads so an unsupported line on Form 540, 540 2EZ, or 540NR
  propagates as a gap on Schedule X Part I instead of reading as blank.
- Changes dollars: no. Nothing prints that is not computed.

### 3. Line 11, the refund — done

- Source: the 2025 form prints "REFUND. See instructions", and the
  instructions give no arithmetic: "your Schedule X should show only the
  additional amount due to you" (`ca-540-sched-x-inst-2025::sec::line-11-refund::b01`).
- Done: line 9 less line 10. Line 10 is "Amount of line 9 you want applied
  to your 2026 estimated tax", so the rest of line 9 is refunded.
- Changes dollars: no, on this reading.

### 4. Line 10 more than line 9 — done

- Source: "You can apply all or part of the amount on line 9 to your 2026
  estimated tax" (`::line-10-amount-you-want-applied-to-your-2026-estimated-tax::b01`).
- Done: line 10 is the stated amount, never more than line 9. With no line
  9 (no refund), line 10 is blank and the stated amount is not used.
- Changes dollars: yes, only for a stated amount above line 9.

### 5. Penalties (line 8a) — not now

- Source: "attach a statement to your tax return that shows ... type of
  penalty ... the IRC or R&TC section ... how you computed the penalty"
  (`::line-8a-penalties::b01`).
- Default: a stated penalty above 0 is a named gap. None stated: blank; the
  FTB bills the penalties.
- Not now: the engine writes no attached statements (see "Pattern change").
  Changes dollars: no. The line is a gap, never a guess.

### 6. Penalties or interest with a refund — done

- Source: 8a: "If you are including penalties with your payment"; 8b: "If
  you owe additional tax (line 7) and are including interest with your
  payment" (`::line-8a-penalties::b01`, `::line-8b-interest::b01`).
- Done: a stated penalty or interest with no line 7 is a named gap: the form
  has no line that takes it off the refund.
- Changes dollars: no.

### 7. Interest not stated — done

- Source: "If you do not include interest with your payment or include only
  a portion of it, the FTB will figure the interest and bill you for it"
  (`::line-8b-interest::b01`).
- Done: only stated interest prints. The engine never figures interest.
- Changes dollars: no.

### 8. The explanation box (Part II line 2) — not now

- Source: the PDF field's label: "Limit approximately 600 characters"; the
  form: "If needed, attach a separate sheet that includes your name and SSN
  or ITIN" (`ca-540-sched-x-inst-2025::sec::line-2::b01`).
- Default: up to 600 characters print. A longer explanation is a named gap.
- Not now: the engine writes no attached sheet (see "Pattern change").
  Changes dollars: no.

### 9. Lines printed blank at 0 — done

- Source: the form prints lines 1, 2, 4 and 5 as amounts "if any".
- Done: lines 1, 2, 4 and 5 are blank at 0; lines 3 and 6 always print
  (0 included); lines 7 and 9 print only when their condition holds.
- Changes dollars: no.

### 10. Amended-return boxes, estimated-tax application, and direct deposit — done

- Source: "Enter zero on amended Form 540NR, line 102 and get the
  instructions for Schedule X for the actual amount you want applied"
  (`ca-540nr-booklet-2025::sec::amount-you-want-applied-to-your-2026-estimated-tax::b01`);
  "The amount from Schedule X, line 11 ... will be entered on line 116 and
  line 117" (`ca-540-inst-2025::sec::line-116-and-line-117-direct-deposit-of-refund::b02`).
- Done on Forms 540, 540 2EZ, and 540NR: when Schedule X files, all three
  forms check their AMENDED box (`540/headerAnswers.ts`,
  `540-2ez/headerAnswerLines.ts`, `540nr/header.ts`), carry Schedule X
  line 11 to their direct deposit lines (`540/directDeposit.ts`,
  `540-2ez/refund.ts`, `540nr/directDeposit.ts`), leave Form 540 line 98
  blank (`540/refundOrAmountDue.ts`), and enter 0 on Form 540NR line 102
  (`540nr/refundOrAmountDue.ts`). Changes dollars: no.

### 11. Voluntary contributions — done

- Source: "You cannot amend voluntary contributions. Enter the amount from
  your original return" (`ca-540nr-booklet-2025::sec::voluntary-contributions::b01`).
- Done: the corrected return's refund is net of its contributions (Form 540
  line 110, the stated contributions). Line 2 is the original refund, also
  net of them (`DECISIONS.md`, schedule-x-2).
- Changes dollars: no.

## Pattern change

- **A return that is "the amended one".** Done for the California returns:
  Forms 540, 540 2EZ, and 540NR all read `must_file_schedule_x` to check
  their AMENDED box, clear line 98 / set line 102 to 0, and carry Schedule X
  line 11 to direct deposit.
- **A gap-aware cross-form read.** Done: `withGapsOnRead` (`gapsOnRead.ts`,
  `engine.ts`) passes upstream gaps across cross-form reads engine-wide, so
  Part I shows a gap where the corrected return has one.
- **Attached statements.** Before: no form writes a statement, so a penalty
  on line 8a and a long explanation are gaps. After: the engine prints an
  attached sheet with the name and SSN, and those lines fill.

## Confidence by field group

| Field group                      | Confidence                                                                        |
| -------------------------------- | --------------------------------------------------------------------------------- |
| Header (name, SSN)               | stated rule                                                                       |
| Lines 1 and 4 (corrected return) | stated rule (Form 540 and 2EZ tested; Form 540NR read but not computed in a test) |
| Lines 2 and 5 (original return)  | stated rule                                                                       |
| Lines 3, 6, 7, 9                 | stated rule (the form's arithmetic)                                               |
| Lines 8a, 8b, 8c                 | stated rule; 8a with a penalty is unsupported                                     |
| Line 10                          | stated rule                                                                       |
| Line 11                          | own reading                                                                       |
| Part II boxes and explanation    | stated rule; a long explanation is unsupported                                    |

No line has a published example with numbers.

## Blind fill

A blind preparer filled 13 cases of Part I by hand from the blank form and
its instructions (2026-11-29). Every line of every case matched the engine:
no dollar difference and no blank-against-0 difference. The preparer's
doubts (line 10 above line 9, line 10 with no line 9, a refund received on
the original return) follow the same readings as items 4 and 9 above.

## Second opinions

- PolicyEngine-US 2.155.1 (commit c44636b2b7): its California code
  (`variables/gov/states/ca`, `parameters/gov/states/ca`) models no amended
  return, no Schedule X, and no original-return overpayment or payment. It
  has nothing to compare.
- The repository names no other reference implementation. IRS Direct File
  computes federal returns only.

## Proposals for a discussion

Real amended-return support would need:

- A full amended-return state beyond `must_file_schedule_x` (Forms 540,
  540NR, and 540 2EZ already check their AMENDED box, handle line 98 / line
  102, and carry Schedule X line 11 to direct deposit, and `withGapsOnRead`
  already propagates corrected-return gaps to Schedule X).
- The original return as data: its lines as filed (and as the FTB adjusted
  them), so line 2 and line 5 come from the original return and the FTB's
  notices, not from the taxpayer's memory, and Part II can list the lines
  that changed.
- An attached-statement output (penalty statements for line 8a, a long
  explanation), which no form writes today.
