# Form 8843 questions

Doubts in the rules of Form 8843, sorted in three groups. The one decision between two texts is in `DECISIONS.md` (8843-1, line 12).

## Two texts conflict

### 1. Line 12, whether 2025 counts in "more than 5 calendar years"

- Decided: `DECISIONS.md` row 8843-1, and the `DECISION` comment above `line12Yes` in `lines.ts`. Line 12 has no "preceding", where line 8 does; the statute stops the exemption after the 5th exempt year. The engine counts the prior years and 2025.

## Should we do this now

### 2. The return next to this form (done)

- Text: "If you are filing a 2025 Form 1040-NR, attach Form 8843 to it ... If you don't have to file a 2025 tax return, mail Form 8843" alone (`irs-8843-form-2025::sec::when-and-where-to-file::b01`). Pub. 519: "Attach Form 8843 to your 2025 income tax return" (`irs-pub-519-2025::sec::days-of-presence-in-the-united-states::b15`).
- The engine prepares Form 1040 only. It runs the substantial presence test on the form's own days (line 4a less line 4b) and the stated days of 2024 and 2023 that the test does not count (`lines.ts`).
- Not met: a nonresident alien. Met, and residency does not end in 2025: a resident all year when the person was a resident during 2024 (`department-of-the-treasury-3::b02`), or when the residency starting date is January 1 (`first-year-of-residency::b01`, item 3). Met otherwise: a dual-status year.
- Done: for a nonresident or a dual-status year, both address boxes are a gap that names the return the engine does not prepare. The addresses are the lines that depend on that return (`face-header::b01`). Every other line prints. Form 1040 is not changed.
- Dollars: yes, the whole return. A nonresident's Form 1040 computes, but the gap on this form says it is not the person's return.

### 3. The residency starting date of a first year (done)

- Text: "your residency starting date is generally the first day you are present in the United States during that calendar year" (`irs-pub-519-2025::sec::first-year-of-residency::b01`).
- Done: for a person who meets the test and was not a resident during 2024, the fact holds the stated `residencyStartingDate`. January 1 is a resident all year; a later date is a dual-status year. Until it is given, the claim is listed as missing and the address boxes stay blank.
- Doubt: Pub. 519 does not say whether a day as an exempt individual early in the year can be the starting date. The form leaves those days out "for purposes of the substantial presence test" (`irs-8843-form-2025::sec::substantial-presence-test::b01`), not for the starting date. The engine applies neither reading: the person states the date.
- Dollars: yes, through which return files. A wrong date gives a dual-status gap or no gap; it changes no line of this form.

### 4. Line 18, the physician's statement (done)

- Text: "Have your physician or other medical official complete line 18" (`part-v-individuals-with-a-medical-condition::b01`).
- Done: the three line 18 boxes stay blank for the physician, also the taxpayer's name.
- Dollars: no.

### 5. Lines 7 and 11, the visa of each year (done)

- Text: "Enter the type of U.S. visa (J or Q)" and "(F, J, M, or Q)" (`face-part-ii::b01`, `face-part-iii::b01`). Each box takes 1 character.
- Done: the class letter prints when it is one the line names. Another class (an H-1B year) or no visa leaves the box blank. A change within a year needs an attached statement, which the engine does not write (item 9).
- Dollars: no.

### 6. Which visa makes a "Q" visa holder (done)

- Text: "If you have a 'Q' visa, complete Part I and only lines 6 through 8 of Part II" (`part-ii-teachers-and-trainees-2::b02`); the same for lines 10 to 14 (`part-iii-students-2::b02`).
- Done: the current status of line 1b, on the last day of the year. Its first letter Q makes a Q holder.
- Dollars: no.

### 7. The text of lines 1a and 1b (done)

- Text: line 1a, the visa type "and the corresponding date of the most recent entry" (`line-1a::b01`); line 1b, the current status and, after a change, "the date of change and previous status" (`line-1b::b01`).
- Done: "H-1B, 03/16/2025" and "F-1, changed 06/01/2025 from H-1B".
- Dollars: no.

### 8. A person a limit stops (done)

- Text: a teacher "can't exclude days" after 2 of 6 years unless the Exception applies (`part-ii-teachers-and-trainees-2::b02`); a student after more than 5 years unless no intent to reside permanently is established (`part-iii-students-2::b01`).
- Done: that person files no Form 8843: they have no days to exclude, and all days count in the test. With the explicit decision the form still prints, with line 4b 0.
- Dollars: yes, through residency, but only as the instructions direct.

### 9. Attached statements (not now)

- Text: lines 7 and 11 (a visa change), line 12 (no intent to reside permanently), the Exception (foreign pay), and Part IV ("all of the net proceeds ... were contributed").
- Not now: the engine writes no attachment for any form yet; the person or the preparer attaches it.
- Dollars: no.

### 10. Lines 1a to 4a with Form 1040-NR (done)

- Text: with Form 1040-NR "you aren't required to complete lines 1a through 4a" (`specific-instructions::b01`).
- Done: the engine completes them always, which the form allows.
- Dollars: no.

### 11. A spouse, and the choice to treat a nonresident spouse as a resident (not now)

- Text: Pub. 519, Nonresident Spouse Treated as a Resident (`nonresident-spouse-treated::b01`).
- Done: a spouse's claim prints only on a joint return.
- Not now: the choice is an election for the whole return, with its own statement, that no form in the engine models yet; a spouse who is a nonresident under the test gets the nonresident gap of item 2.
- Dollars: yes, but it shows as a gap.

### 12. Form 8840, the green card test (not now)

- The closer connection exception (Form 8840) and the green card test can change residency. This form does not read Form 8840's facts (its own folder) or a green card date. Each form states its own days of presence in its own fact kind.
- Not now: Form 8840's rules are written at the same time in their own folder; joining the two is one shared residency answer, which is a later change.
- Dollars: possible, rare: a person who meets the test and claims a closer connection.

### 13. The tax year boxes (done)

- Done: blank. The engine prepares calendar-year returns, and the form reads "For calendar year 2025".
- Dollars: no.

### 14. Line 13, a petition an employer filed (done)

- Text: line 13, "did you apply for, or take other affirmative steps to apply for, lawful permanent resident status ... or have an application pending" (`irs-8843-form-2025::sec::face-part-iii::b01`). Pub. 519: "You personally applied, or took other steps during the year" (`irs-pub-519-2025::sec::closer-connection-to-a-foreign-country::b05`).
- The regulation that line 13's words come from lists "The filing of ... Form I-140 (Petition for Prospective Immigrant Employee) on behalf of the alien" as an affirmative step (`cfr-26-2025::sec::s301.7701(b)-2::f`).
- Done: line 13 prints the stated answer. A pending petition an employer filed for the person is Yes. The blind fill read it as No; the texts do not conflict, because Pub. 519's "or took other steps" covers it.
- Dollars: no. Line 13 changes no line 4b and no residency on this form.

### 15. Long text answers (not now)

- The text boxes (lines 9, 10, 14, 15, 16, 17a) each take one answer. A long answer prints in a smaller font in the same box; the engine writes no continuation statement.
- Not now: the easar answers fit (line 10 wraps onto its two lines). A list of many sports events or charities is rare; the person attaches the list.
- Dollars: no.

## Pattern change

### Proposals for a discussion

- A return-level gap. Before: a nonresident's or a dual-status person's Form 1040 computes, and the gap sits on this form's address boxes. After: a return-level mark (or Form 1040 line 12b, "You were a dual-status alien", bound from this form's result) shows on Form 1040 itself that it is not the person's return; that changes Form 1040 and how a gap reaches the return, so it waits for a person.

## Confidence

| Field group | Confidence |
| --- | --- |
| Header names, TIN, tax-year boxes | stated rule |
| Header addresses (blank or gap) | own reading (items 2, 3) |
| Part I lines 1a to 4a | stated rule |
| Line 4b | stated rule; the limits have published examples (Pub. 519 Carla, Regulations examples 1 to 4) |
| Substantial presence test (no printed line) | published example with numbers (Pub. 519, 120 days each year) |
| Part II lines 5 to 7 | stated rule; own reading for the visa letters (item 5) |
| Line 8 | published example (Pub. 519, Regulations examples) |
| Part III lines 9 to 11, 13, 14 | stated rule |
| Line 12 | decision 8843-1, supported by the statute |
| Part IV lines 15, 16 | stated rule |
| Part V lines 17a to 17c | stated rule |
| Line 18 | stated rule (left for the physician) |

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75bc, 2026-11-28): it does not model this form. It has no substantial presence test, no exempt-individual day counts and no limits for teachers, trainees or students. Nonresident status is a bare input (`is_nonresident_alien_for_lifetime_learning_credit`, and the same for the American opportunity credit), with no formula. There was nothing to compare.
- No other reference implementation is in the repository. IRS Direct File (issue #140) has no checkout here and was not compared.
- Blind fill (15 cases, 2026-11-28): two differences, neither a dollar amount. Case 10: 30 counted days in 2025 is under the "at least 31 days during 2025" floor (`irs-8843-form-2025::sec::substantial-presence-test::b01`), so the test is not met; the engine is right and the blind fill missed its own 31-day rule. Case 14 line 13: item 14; the engine is right.
- Tax review (2026-11-28): a first year of residency whose starting date is January 1 was a dual-status gap. Fixed (item 3).
