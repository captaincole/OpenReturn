# Form 8911: open questions

The instructions have no example with numbers. Two IRS publications do (`.scratch` evidence, not committed): Publication 6027 (a home charger, $900) and Publication 6029 (60 charging ports, $8,250 each). Both are unit tests in `tests/unit/federal/8911/lines.test.ts`.

## Confidence by field group

| Fields                                   | Confidence                                                           |
| ---------------------------------------- | -------------------------------------------------------------------- |
| Item A (count of properties)             | Own reading (item 9)                                                 |
| Schedule A lines 8–16, Form 8911 line 1  | Published example with numbers (Pub. 6029); 6% rate a stated rule    |
| Line 2 (K-1 code AO)                     | Stated rule (line-2::b01)                                            |
| Line 3                                   | Stated rule (the form's arithmetic); 0 when the form leaves (item 3) |
| Schedule A lines 17–21, Form 8911 line 4 | Published example with numbers (Pub. 6027)                           |
| Lines 5, 6a, 6c, 7, 9, 10                | Stated rule (the blank form)                                         |
| Line 6b                                  | Stated rule (line-6b::b01), with item 1                              |
| Line 8                                   | Stated rule, with a decision (docs/rule-decisions.md row A1)         |
| Schedule 3 line 6j                       | Stated rule (irs-1040-inst-2025::sec::line-6j::b01)                  |
| Header (name, SSN)                       | Stated rule                                                          |

No field of the form is unsupported in general. These cases are gaps (unsupported with a reason): line 8 when Form 6251 does not file by decision; lines 5–10 when a credit that line 6b adds is a gap; lines 5–10 when the foreign tax credit is a gap; Part I (and Part II when applicable) when a Schedule A claims the section 30C(e)(2) seller exception (`ownerName`/`ownerTin` set); Part I when a Schedule A section 179 deduction conflicts with Form 4562, is reduced by Form 4562 Part I limits, or is claimed with 50% or less business use. When Form 1116 files, line 8 subtracts the AMT foreign tax credit figured by Form 6251 (`6251/amtForeignTaxCredit.ts`). The business credit on line 3 is figured and reaches Form 3800 line 1s (guarded when a Schedule A states a `registrationNumber` for a section 6418 transfer/EPE), then Schedule 3 line 6a through the Form 3800 limit.

## Two texts conflict

### 2. Line 8 when Form 6251 leaves its line 8 blank

- Text A: Form 8911 line 8 is "the amount from Form 6251, line 9", and "you must still figure the tentative minimum tax (TMT) to figure your credit" (irs-8911-inst-2025::sec::line-8::b01).
- Text B: "If the amount on line 10 is greater than or equal to the amount on line 7 ... Leave line 8 blank" (irs-6251-inst-2025::sec::line-8-alternative-minimum-tax-foreign-tax::b01).
- Decided by the author: line 8 is Form 6251 line 7 less the AMT foreign tax credit, also when Form 6251 leaves its line 8 blank. docs/rule-decisions.md row A1, and the `DECISION` comment in `credit.ts`. In `pevara`, Form 6251 line 9 prints 23,097 and Form 8911 line 8 prints 23,002; the credit is the same.

## Should we do this now

### 1. Line 6b and Schedule 3 line 7

- Text: "Enter the total of any credits or adjustments on Form 1040 ... line 19, and Schedule 3 (Form 1040), lines 2 through 5, and 7 (reduced by any general business credit reported on line 6a, any credit for prior-year minimum tax reported on line 6b, or any credit to holders of tax credit bonds reported on line 6k)" (irs-8911-inst-2025::sec::line-6b::b01).
- Schedule 3 line 7 also holds line 6j, this form's own credit. A credit cannot limit itself.
- Done: line 6b leaves out line 6j as well. Line 6e is reserved and line 6z is blank for 2025. No dollars: any other reading has no answer.

### 3. The form leaves the return with no credit

- Text: lines 7 and 9: "If zero or less, enter -0- and stop here; do not file this form unless you are claiming a credit on line 3."
- Done for Form 8911 and Schedule A (Form 8911): Form 8911 names line 3 and Schedule 3 line 6j in `filesOnlyWithAmountOn`, and Schedule A declares `filesOnlyWith: "form-8911"` (`8911-schedule-a/bindings.ts`), so Schedule A leaves the return whenever Form 8911 leaves with no credit. With no business part, line 3 is blank while line 10 holds a credit or waits, and 0 when the personal part ends with none, so both forms leave.
- Not now for Schedule 3 and Form 6251: their resolvers cannot see the tax, so they still file from the facts (KNOWN GAP, as for Form 8936). No dollars.

### 4. Line 6b credits the engine cannot figure

- Done for Form 5695 (line 5a, `5695/receivers.ts`), Form 8834 (line 6i, `8834/credit.ts`), and Form 8978 (line 6l, `8978/receivers.ts`): each now computes its credit, and `otherCreditsGap` (`credit.ts`) blocks lines 5–10 only when a credit line 6b adds is itself an engine gap.

### 5. Section 179 on line 11

- Text: "Enter any section 179 expense deduction you took for the property from Part I of Form 4562" (line-11::b01).
- Done: when `depreciationAsset` links the property to a 2025 Form 4562 asset, line 11 derives from and cross-checks against the asset's allowed Form 4562 Part I section 179 election (`4562/refuelingSection179.ts`, `8911-schedule-a/schedules.ts`, `4562/creditBasis.ts`), emitting a gap on mismatch or when Form 4562 Part I limits reduce the allowable deduction; stating `section179Deduction > 0` with 50% or less business use is also guarded as a gap.

### 6. Line 9 for a change of use

- Text: "Multiply that percentage by the number of months ... and divide the result by 12" (line-9::b01).
- Done: line 9 prints two decimal places (40% × 5 ÷ 12 = 16.67%), and line 10 multiplies line 8 by the printed line 9 (Schedule A QUESTIONS.md item 3). At most $1 on line 10 below a $10,000 cost.

### 7. Line 12 below 0

- Done: line 12 is at least 0. A section 179 deduction above the business part of the cost should not happen. No dollars on a correct return.

### 8. Placed in service in another year

- Text: "You placed the refueling property in service during your tax year" (qualified-alternative-fuel-vehicle::b01). After June 30, 2026, no credit (what-s-new::b01).
- Done: a property with a date outside 2025 files no Schedule A on this return. No dollars.

### 9. Item A

- Text: "Enter the total number of qualified alternative fuel vehicle refueling properties for which you are claiming this credit ... If your only ... credit is from line 2, enter -0-" (specific-instructions-for-form::b01).
- Done: the count of Schedules A with an amount on line 16 or line 21. No dollars.

### 10. Line 13 and Form 7220

- Text: "You must file Form 7220 ... to establish compliance with the prevailing wage requirements" (line-13::b01).
- Not now: the property fact states the line 13 answer, and Form 7220 is its own form with no rules. Dollars: the 30% rate in place of 6%, on a business part.

### 11. Two- and three-wheel vehicles

- Text: a charger for these vehicles qualifies "only if the property is of a character subject to depreciation" (qualified-alternative-fuel-vehicle::b04).
- Not now: the fact does not name the vehicle, and the question is Cade's. Cade must not record a personal use part for such a charger. Dollars: up to $1,000 an item.

### 12. Doubts from the blind fill (settled by the Schedule A blank)

A blind preparer filled 15 cases from the blank Form 8911 and its instructions. Every line matched the engine. The preparer had no Schedule A (Form 8911) blank: it is not in `sources/` or the corpus (copy in `.scratch/dl/f8911sa.pdf`). Three doubts change dollars, and the blank settles each one the way the engine does. Done.

- **The limits on a property with mixed use.** The instructions say "limited to $1,000 for each single item" (amount-of-credit::b01) and do not say whether the limit scales with the personal share. Schedule A prints flat amounts: line 15 "Maximum business/investment use part of credit ... $100,000" and line 20 "Maximum personal use part of credit ... $1,000". The engine uses the flat limits. Dollars: a scaled limit gives $700 in place of $1,000 at 70% personal use.
- **Section 179 and the personal part.** Line 18 is "Subtract line 10 from line 8", and line 10 is before the section 179 deduction (line 11). The deduction lowers only the business part. Dollars: up to 30% of the deduction, below the $1,000 limit.
- **Construction before January 29, 2023.** The instructions for line 13 send the reader to the PWA requirements (line-13::b01). Schedule A line 13 says "If construction began before January 29, 2023 (see line 4), skip the instructions and answer 'Yes'", and line 14 then takes 30%. The engine answers Yes from the construction date. Dollars: 30% in place of 6% (case 14: $6,000 in place of $1,200).
- Done: the Schedule A blank is in `sources/2025/forms/federal/8911-schedule-a/`, and its face is in the corpus (`irs-8911-scha-face-2025`).

### 13. Rows past the form's limit

- Form 8911 has no rows that repeat: each property is a Schedule A, and the engine figures any number of them (line 1 and line 4 add them all). Nothing to do.

### 14. Form 3800

- The business part reaches Form 3800 Part III line 1s (`3800/currentCredits.ts`), with the K-1 code AO credits line 2 holds. A K-1 code AO credit with no Form 8911 goes to line 1s directly. Done.

## Pattern change

### Proposals for a discussion

- **Print Schedule A (Form 8911).** Done: `form-8911-schedule-a` prints one copy for each property (`federal/8911-schedule-a/`), and Form 8911 reads its lines from the schedules.
- **Basis reduction.** Done (law audit 4562-F29, 2026-12-03; updated for 8911-F3): the property fact names its Form 4562 asset (`depreciationAsset`: the business or rental fact and the asset's description, or "none"), and Form 4562 lowers that asset's basis by line 16, the credit of the business part (`federal/4562/creditBasis.ts`; section 30C(e)(1)). A property that elects out under IRC § 30C(e)(4) (`electOut: true`) files no Schedule A and takes no basis reduction; declining Form 8911 or Schedule A by decision while a claiming property reduces a Form 4562 asset's basis sets a conflict gap on `creditBasis.gap` (`8911/declined.ts`). A property that names no asset while the return has a 2025 asset makes Form 4562 ask for the property fact. Line 21 lowers the basis of the personal part, which no form depreciates.
- **Recapture.** Done: Form 4255 line 2b (`facts/kinds/creditRecapture.ts`, `4255/schedule2.ts`) models stated Form 8911 recapture onto Schedule 2 line 1y as `"ARPCR"`.
- **The K-1 credit's route.** Done: the pass-through layer (`passThrough/partnershipBoxes.ts`, `passThrough/sCorporationBoxes.ts`, `3800/k1Credits.ts`) routes K-1 code AO (`refueling_property`) directly to Form 3800 Part III line 1s without blocking Schedule E line 41.

## Second opinions

- PolicyEngine-US 2.153.8 (commit b3edc044): it does not model Form 8911 or the section 30C credit. No variable or parameter under `gov/irs` names refueling, charging, alternative fuel or 30C. Its list of nonrefundable credits (`parameters/gov/irs/credits/non_refundable.yaml`) has no entry for it. Nothing to compare for the rates, the limits or the tax limit in Part II.
- IRS Direct File (IRS-Public/direct-file): a code search finds no Form 8911 rules and no "refueling" (the two "8911" hits are a test scenario with no credits and a lock file). Nothing to compare.
