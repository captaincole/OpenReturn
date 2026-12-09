# Schedule A (Form 8936): open questions

Each item is a place where the schedule and the instructions do not settle a rule. The engine applies the default shown. Block ids are in `irs-8936-inst-2025` unless named; the form face is `irs-8936-scha-face-2025`. The questions that Form 8936 shares with the schedule (a 2025 joint return after a 2024 return that was not joint, line 13d on a joint return, a transfer that lines 5–7 rule out, Schedule 2 line 1b or 1c) are in `federal/8936/QUESTIONS.md`. The items keep their numbers; the headings sort them.

## Two texts conflict

### 8. Line 9 for a transferred credit that still qualifies

- Source: lines 8c and 8d (13b and 13c the same): "No. If you transferred the credit amount to the dealer at the time of sale, stop here and see instructions" (`irs-8936-scha-face-2025::sec::face-part-ii::b01`, `::b02`). Basis reduction: "reduce the basis of each vehicle by the amount entered on line 9 ... if: ... 2. You transferred the credit to the dealer" (`new-clean-vehicle-certification-and::b03`, `::b04`).
- Default: lines 9–12 (14–17) blank; line 4a holds the transferred amount. Decided by the author: `docs/rule-decisions.md` row A161 and the `DECISION` comment in `steps.ts`.
- Changes dollars: line 9 only (blank, not the tentative credit); no credit or tax changes.

## Should we do this now

### 1. Line 10 with a partial year

- Source: "Multiply that percentage by the number of months you use the property in your business ... and divide the result by 12" (`line-10::b02`). The example gives a whole number (25%). The instructions do not say how many decimals line 10 keeps.
- Default: line 10 keeps at most two decimals (50% for 7 months is 29.17%), and line 11 multiplies the printed line 10.
- Changes dollars: at most $1 on line 11, and only for a percentage with more than two decimals.
- Now: done, as the default.

### 2. Line 8b

- Source: "Are you filing this form with an individual income tax return?"
- Default: always "Yes". The engine prepares individual returns only.
- Changes dollars: no.
- Now: done.

### 3. Line 18a

- Source: "If making an elective payment election, enter the IRS-issued registration number for the vehicle." The election for this credit is for the applicable entities the instructions list (`tax-exempt-and-governmental::b01`, `::b02`).
- Default: blank. An individual is not an applicable entity.
- Changes dollars: no.
- Now: done.

### 4. Line 20 with no section 179 deduction

- Source: "Enter any section 179 expense deduction you claimed for the vehicle from Part I of Form 4562" (`line-20::b01`).
- Default: line 20 reads the linked Form 4562 asset's Part I section 179 deduction via `depreciationAsset` (`4562/cleanVehicleSection179.ts`), guards mismatches, Part I limits, and unlinked commercial vehicles omitting `section179Deduction` when Form 4562 elects section 179 on a 2025 asset, and stays blank when no section 179 deduction is claimed. Line 21 floors at 0 (`atLeast(0, line19 - (line20 ?? 0))`).
- Changes dollars: yes, when a commercial vehicle elects section 179 on Form 4562 Part I.
- Now: done (`depreciationAsset` linkage and Form 4562 Part I coordination).

### 5. Lines 5–7 trust the vehicle's kind

- Source: lines 5–7 say "See instructions for definitions". A previously owned vehicle "Has a model year that is at least 2 years earlier than the calendar year in which you acquire the vehicle" (`previously-owned-clean-vehicle::b02`; IRC § 25E(c)(1)(A)); a vehicle that qualifies as new and as commercial lets the taxpayer "choose which of those credits to claim" (`line-5::b01`, `line-7::b01`).
- Default: the fact's `kind` decides the line (Cade records it from the seller report or the taxpayer's choice), while `passesLines5To7` enforces the placed-in-service and acquisition dates plus the IRC § 25E(c)(1)(A) model-year rule (`modelYear <= acquisitionYear - 2`) for previously owned vehicles.
- Changes dollars: yes, if a previously owned vehicle's model year is fewer than 2 years before its acquisition year (line 6 answers "No").
- Now: done for dates and the IRC § 25E(c)(1)(A) model-year test; the remaining seller-report eligibility tests come from `kind`.

### 6. A line after a gap

- Source: none; the schedule asks its questions in order.
- Default: when a vehicle's walk stops on a gap inside its part (a missing answer, a joint return in 2025 after a separate one in 2024, Form 2555 on line 2), each line of that part it did not reach is unsupported with the gap's reason. The lines it answered still print. Line 4b is unsupported only when a credit was transferred.
- Changes dollars: no.
- Now: done.

### 7. The order of the copies

- Source: "Complete a separate Schedule A (Form 8936) for each clean vehicle placed in service during the tax year" (form face, Notes). No order is given.
- Default: the order the vehicle facts were recorded. There is no limit on the number of vehicles: each one is a copy (`copies` in `federal/index.ts`), and Form 8936 lines 6, 9, 14 and 19 total every copy.
- Changes dollars: no.
- Now: done.

## Pattern change

- The per-vehicle schedule. Before: Form 8936 figured each vehicle in its own `scheduleA.ts`, and the schedule was never printed. After: the schedule is its own form with one copy per vehicle, the same walk (`steps.ts`) prints each copy and gives Form 8936 its totals, and the repeat uses the existing `copies` entry, so no new pattern.

## Proposals for a discussion

- Join a vehicle fact to its Form 4562 asset: implemented via `CleanVehicleFactValue.depreciationAsset` (`4562/cleanVehicleSection179.ts` for line 20 section 179 coordination; `4562/creditBasis.ts` and `4562/listed.ts` for mandatory basis reduction under IRC §§ 30D(f)(1)/(g)(6)(A), 25E(e), and 45W(d)(1)).

## Blind fill (2026-11-28)

A blind preparer filled 15 cases (new, previously owned and commercial vehicles; transfers, resales, the September 30 cutoff) from the blank schedule and the instructions. Every amount matched. One difference, blank against 0:

- Line 20 with no section 179 deduction: 0 in the blind fill, blank in the engine. Item 4; engine kept, line 21 is the same.

The blind doubts: line 10 for personal use only (0%, as the engine), line 10's decimals (item 1), a transferred credit that still qualifies (item 8), a vehicle that is both new and commercial (item 5), line 20 (item 4), the joint return note on 8d, 13c, 13d and line 13e at $25,000 (Form 8936 `QUESTIONS.md` items 1, 8, 9).

## Second opinions

- PolicyEngine-US 2.154.3 (commit fa8c98f4cf), `variables/gov/irs/credits/clean_vehicle/`: the new and the previously owned credits only. Constants agree: the MAGI limits of both charts, 30% of the sales price, the $4,000 maximum, the $25,000 price limit. Logic agrees: either year's MAGI under its own year's status limit qualifies; the price test is "not more than". Scope differences, not rules: no commercial credit (Part V: 15% or 30%, the $7,500 and $40,000 maximums, the 14,000-pound line), no business-use split (lines 10–12), no transfer or repayment, the new credit figured from battery components instead of the seller report, and no September 30 cutoff (its own note calls the year-end end an approximation). Nothing to change.
- IRS Direct File: no clean vehicle credit (Form 8936 `QUESTIONS.md`, Second opinions). Nothing to compare.

## Confidence

| Field group                       | Confidence                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header (name, identifying number) | stated rule                                                                                                                                                         |
| Part I lines 1a–3                 | stated rule (`specific-instructions-for-schedule-a::b01`, `line-3::b01`)                                                                                            |
| Lines 4a, 4b                      | stated rule (`line-4::b01`); a transfer that lines 5–7 rule out is unsupported (8936 item 7)                                                                        |
| Lines 5–7                         | stated rule for the dates (`what-s-new::b01`); the kind is own reading (5)                                                                                          |
| Part II lines 8a–8e               | stated rule; 8b own reading (2); the change-in-status example has numbers (`lines-1a-and-3a::b03`)                                                                  |
| Lines 9–12                        | stated rule; line 10's partial year has a published example (`line-10::b02`); its decimals are own reading (1); blank after a transfer is decided by the author (8) |
| Part IV lines 13a–17              | stated rule (form face; `previously-owned-clean-vehicle::b01`)                                                                                                      |
| Part V lines 18b–26               | stated rule (`qualified-commercial-clean-vehicle::b01`–`b03`, `line-18d::b01`, `line-20::b01`); line 20 blank is own reading (4)                                    |
| Line 18a                          | stated rule: blank for an individual (3)                                                                                                                            |
