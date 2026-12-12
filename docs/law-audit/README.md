# The law audit: what was checked, what was fixed, what is left

The law audit compared every form rule of the engine with the official texts: the 2025 form faces, instructions and publications, the Internal Revenue Code, the Treasury regulations and California's tax code. It ran from 27 November to 10 December 2026. This page is the summary; each number links to its record.

## What was checked

All 257 forms the engine has: 195 federal and 62 California. For each form:

1. A reader with no access to the code wrote every requirement of the texts, each with a quote that a script checked word for word.
2. A second reader with no access to the texts wrote what the code does.
3. A matcher compared the two, in both directions.
4. The lead checked each candidate finding.

The method is in [process/](process/), the findings by form in [forms/](forms/), and the index in [findings.md](findings.md).

## What was found

| Class | Meaning | Findings | State |
| --- | --- | --- | --- |
| 1 | The texts agree, and the engine does something else or less | 1,321 | each has an outcome (below) |
| 2 | Two official texts disagree, and the engine follows one | 647 | parked, #1078 |
| 3 | A point the audit could not settle | 1,120 | parked, #1079 |
| 4 | A stated answer decides an amount, and nothing checks it | 123 | parked, #1080 |

## Class 1: the outcome of each finding

[fixes/README.md](fixes/README.md) has the count by form, and `fixes/<form>.md` has one row for each finding with its test.

| Outcome | Findings |
| --- | --- |
| fixed with a rule | 1,198 |
| already fixed (a test now locks it) | 91 |
| gap reported (the case stops with a named reason; the rule is not written) | 18 |
| needs a person | 12 |
| refuted | 2 |
| open | 0 |

The 18 gaps are listed in #1052 (9 of them wait for last year's tax return as an input document), and the decisions for a person in #1053.

## The fixes were checked again

Agents wrote the fixes in a few days, each tested only by its own unit test. So on 10 December a second reader checked a sample again: 20 forms, 232 fix rows, about a sixth of all fixes. The sample is the ten forms with the most fixes and ten chosen at random. The reader opened each finding's texts again, read the current rule and its test, and looked near each fix for a new error. The reports are in [recheck/](recheck/).

| Verdict | Rows |
| --- | --- |
| holds, also for the nearby cases of the same text | 179 |
| holds in part (right for the finding's example, wrong or silent for a nearby case) | 42 |
| gap, as recorded | 8 |
| does not hold | 1 |

Three rules that hold have a test that would also pass on the old code.

What the sample shows:

- **About three fixes in four hold fully.** None of the problems found is of high weight (wrong tax on a return a common filer can have).
- **The most common weakness is an answer the rule reads and never asks for.** The rule is right when the answer is stated, and with no answer it falls back to the old result in silence. The question "can someone claim you as a dependent" is the widest case.
- **The second is a fix on one form that another form reads wrongly.** Five of the seven groups found one such new error.
- The sample is not the whole. The same share of the fixes not sampled would be about 200 more rows that hold only in part.

## The side notes of the fixes

An agent that fixed one form wrote down errors it saw in other forms, in [fixes/seen-elsewhere.md](fixes/seen-elsewhere.md). On 10 December three readers split the 258 notes into 343 reports and checked each against the code. The tables are `fixes/seen-elsewhere-triage-1.md` to `-3.md`, and the open bugs are in #1082.

| Verdict | Reports |
| --- | --- |
| fixed since it was written | 88 |
| not a bug | 82 |
| open gap | 45 |
| duplicate of a recorded finding | 17 |
| could not tell | 9 |
| open bug | about 95 separate bugs: 2 high, about 74 medium, about 22 low |

Both high ones are fixed or in work: a rolled-over 401(k) withdrawal that got the early withdrawal tax (#1081), and the earnings inside an HSA that California taxes.

## What is left

| What | Where |
| --- | --- |
| 18 named gaps: rules not written | #1052 |
| 12 findings and other decisions for a person | #1053 |
| About 95 open bugs from the side notes | #1082 |
| 42 fixes that hold in part, and 1 that does not | [recheck/](recheck/), by form |
| Text for Cade that only the owner changes | #1076 |
| Decisions and design choices to read | #1077 |
| Classes 2, 3 and 4 | #1078, #1079, #1080 |

A form's rules are not "verified" by this audit. The audit shows where the code and the texts differed on the day each form was read, and the fixes moved the code toward the texts. The checks that remain are returns with a known answer: the published returns of public figures (#155) and the benchmark cases.
