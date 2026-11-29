# Form 8843 questions

Doubts in the rules of Form 8843 that no conflicting text settles. The one decision between two texts is in `DECISIONS.md` (8843-1, line 12).

## 1. The return next to this form

- Text: "If you are filing a 2025 Form 1040-NR, attach Form 8843 to it ... If you don't have to file a 2025 tax return, mail Form 8843" alone (`irs-8843-form-2025::sec::when-and-where-to-file::b01`). Pub. 519: "Attach Form 8843 to your 2025 income tax return" (`irs-pub-519-2025::sec::days-of-presence-in-the-united-states::b15`).
- The engine prepares Form 1040 only. It runs the substantial presence test on the form's own days (line 4a less line 4b) and the stated days of 2024 and 2023 that the test does not count (`lines.ts`).
- Not met: a nonresident alien. Met, and a resident during 2024 (`department-of-the-treasury-3::b02`), and residency does not end in 2025: a resident all year, and Form 1040 is right. Met otherwise: a dual-status year (`first-year-of-residency::b01`).
- Default: for a nonresident or a dual-status year, both address boxes are a gap that names the return the engine does not prepare. The addresses are the lines that depend on that return (`face-header::b01`). Every other line prints. Form 1040 is not changed.
- Dollars: yes, the whole return. A nonresident's Form 1040 computes, but the gap on this form says it is not the person's return.

## 2. Line 18, the physician's statement

- Text: "Have your physician or other medical official complete line 18" (`part-v-individuals-with-a-medical-condition::b01`).
- Default: the three line 18 boxes stay blank for the physician, also the taxpayer's name.
- Dollars: no.

## 3. Lines 7 and 11, the visa of each year

- Text: "Enter the type of U.S. visa (J or Q)" and "(F, J, M, or Q)" (`face-part-ii::b01`, `face-part-iii::b01`). Each box takes 1 character.
- Default: the class letter prints when it is one the line names. Another class (an H-1B year) or no visa leaves the box blank. A change within a year needs an attached statement, which the engine does not write (item 7).
- Dollars: no.

## 4. Which visa makes a "Q" visa holder

- Text: "If you have a 'Q' visa, complete Part I and only lines 6 through 8 of Part II" (`part-ii-teachers-and-trainees-2::b02`); the same for lines 10 to 14 (`part-iii-students-2::b02`).
- Default: the current status of line 1b, on the last day of the year. Its first letter Q makes a Q holder.
- Dollars: no.

## 5. The text of lines 1a and 1b

- Text: line 1a, the visa type "and the corresponding date of the most recent entry" (`line-1a::b01`); line 1b, the current status and, after a change, "the date of change and previous status" (`line-1b::b01`).
- Default: "H-1B, 03/16/2025" and "F-1, changed 06/01/2025 from H-1B".
- Dollars: no.

## 6. A person a limit stops

- Text: a teacher "can't exclude days" after 2 of 6 years unless the Exception applies (`part-ii-teachers-and-trainees-2::b02`); a student after more than 5 years unless no intent to reside permanently is established (`part-iii-students-2::b01`).
- Default: that person files no Form 8843: they have no days to exclude, and all days count in the test. With the explicit decision the form still prints, with line 4b 0.
- Dollars: yes, through residency, but only as the instructions direct.

## 7. Attached statements

- Text: lines 7 and 11 (a visa change), line 12 (no intent to reside permanently), the Exception (foreign pay), and Part IV ("all of the net proceeds ... were contributed").
- Default: the engine writes no attachment. The person or the preparer attaches it.
- Dollars: no.

## 8. Lines 1a to 4a with Form 1040-NR

- Text: with Form 1040-NR "you aren't required to complete lines 1a through 4a" (`specific-instructions::b01`).
- Default: the engine completes them always, which the form allows.
- Dollars: no.

## 9. A spouse, and the choice to treat a nonresident spouse as a resident

- Text: Pub. 519, Nonresident Spouse Treated as a Resident (`nonresident-spouse-treated::b01`).
- Default: a spouse's claim prints only on a joint return. The engine does not model the choice; a spouse who is a nonresident under the test gets the nonresident gap of item 1.
- Dollars: yes, but it shows as a gap.

## 10. Form 8840, the green card test

- The closer connection exception (Form 8840) and the green card test can change residency. This form does not read Form 8840's facts (its own folder) or a green card date. Each form states its own days of presence in its own fact kind.
- Default: residency comes from the test and the 2024 answer only.
- Dollars: possible, rare: a person who meets the test and claims a closer connection.

## 11. The tax year boxes

- Default: blank. The engine prepares calendar-year returns, and the form reads "For calendar year 2025".
- Dollars: no.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header names, TIN, tax-year boxes | stated rule |
| Header addresses (blank or gap) | own reading (item 1) |
| Part I lines 1a to 4a | stated rule |
| Line 4b | stated rule; the limits have published examples (Pub. 519 Carla, Regulations examples 1 to 4) |
| Substantial presence test (no printed line) | published example with numbers (Pub. 519, 120 days each year) |
| Part II lines 5 to 7 | stated rule; own reading for the visa letters (item 3) |
| Line 8 | published example (Pub. 519, Regulations examples) |
| Part III lines 9 to 11, 13, 14 | stated rule |
| Line 12 | decision 8843-1, supported by the statute |
| Part IV lines 15, 16 | stated rule |
| Part V lines 17a to 17c | stated rule |
| Line 18 | stated rule (left for the physician) |

## Proposals for a discussion

- A return-level gap. Today a nonresident's Form 1040 computes, and the gap sits on this form's address boxes. A return-level mark (or Form 1040 line 12b, "You were a dual-status alien", bound from this form's result) would show on Form 1040 itself that it is not the person's return. That changes Form 1040 and how a gap reaches the return, so it waits for a person.
