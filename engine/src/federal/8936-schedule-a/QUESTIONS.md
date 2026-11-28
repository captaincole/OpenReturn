# Schedule A (Form 8936): open questions

Each item is a place where the schedule and the instructions do not settle a rule. The engine applies the default shown. Block ids are in `irs-8936-inst-2025` unless named; the form face is `irs-8936-scha-face-2025`. The questions that Form 8936 shares with the schedule (a 2025 joint return after a 2024 return that was not joint, line 13d on a joint return, a transfer that lines 5–7 rule out, Schedule 2 line 1b or 1c) are in `federal/8936/QUESTIONS.md`.

## 1. Line 10 with a partial year

- Source: "Multiply that percentage by the number of months you use the property in your business ... and divide the result by 12" (`line-10::b02`). The example gives a whole number (25%). The instructions do not say how many decimals line 10 keeps.
- Default: line 10 keeps at most two decimals (50% for 7 months is 29.17%), and line 11 multiplies the printed line 10.
- Changes dollars: at most $1 on line 11, and only for a percentage with more than two decimals.

## 2. Line 8b

- Source: "Are you filing this form with an individual income tax return?"
- Default: always "Yes". The engine prepares individual returns only.
- Changes dollars: no.

## 3. Line 18a

- Source: "If making an elective payment election, enter the IRS-issued registration number for the vehicle." The election for this credit is for the applicable entities the instructions list (`tax-exempt-and-governmental::b01`, `::b02`).
- Default: blank. An individual is not an applicable entity.
- Changes dollars: no.

## 4. Line 20 with no section 179 deduction

- Source: "Enter any section 179 expense deduction you claimed for the vehicle from Part I of Form 4562" (`line-20::b01`).
- Default: line 20 is blank when the vehicle fact states none, and line 21 equals line 19. The amount is stated on the vehicle fact; the engine does not read it from Form 4562, which has no asset list for the vehicle.
- Changes dollars: no.

## 5. Lines 5–7 trust the vehicle's kind

- Source: lines 5–7 say "See instructions for definitions". A previously owned vehicle "Has a model year that is at least 2 years earlier than the calendar year in which you acquire the vehicle" (`previously-owned-clean-vehicle::b02`); a vehicle that qualifies as new and as commercial lets the taxpayer "choose which of those credits to claim" (`line-5::b01`, `line-7::b01`).
- Default: the fact's `kind` decides the line (Cade records it from the seller report or the taxpayer's choice). The engine checks the dates of lines 5–7, not the vehicle definitions.
- Changes dollars: only if Cade records the kind wrong.

## 6. A line after a gap

- Source: none; the schedule asks its questions in order.
- Default: when a vehicle's walk stops on a gap inside its part (a missing answer, a joint return in 2025 after a separate one in 2024, Form 2555 on line 2), each line of that part it did not reach is unsupported with the gap's reason. The lines it answered still print. Line 4b is unsupported only when a credit was transferred.
- Changes dollars: no.

## 7. The order of the copies

- Source: "Complete a separate Schedule A (Form 8936) for each clean vehicle placed in service during the tax year" (form face, Notes). No order is given.
- Default: the order the vehicle facts were recorded.
- Changes dollars: no.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (name, identifying number) | stated rule |
| Part I lines 1a–3 | stated rule (`specific-instructions-for-schedule-a::b01`, `line-3::b01`) |
| Lines 4a, 4b | stated rule (`line-4::b01`); a transfer that lines 5–7 rule out is unsupported (8936 item 7) |
| Lines 5–7 | stated rule for the dates (`what-s-new::b01`); the kind is own reading (5) |
| Part II lines 8a–8e | stated rule; 8b own reading (2); the change-in-status example has numbers (`lines-1a-and-3a::b03`) |
| Lines 9–12 | stated rule; line 10's partial year has a published example (`line-10::b02`); its decimals are own reading (1) |
| Part IV lines 13a–17 | stated rule (form face; `previously-owned-clean-vehicle::b01`) |
| Part V lines 18b–26 | stated rule (`qualified-commercial-clean-vehicle::b01`–`b03`, `line-18d::b01`, `line-20::b01`); line 20 blank is own reading (4) |
| Line 18a | stated rule: blank for an individual (3) |
