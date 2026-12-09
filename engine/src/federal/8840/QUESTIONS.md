# Form 8840: open questions

Form 8840 is how an alien who meets the substantial presence test claims to be a nonresident because of a closer connection to a foreign country. It computes no tax. The engine reads one answer fact per person (`facts/kinds/closerConnection.ts`), tests who can claim the exception from the days and two answers (`lines.ts`), and prints the answers. The instructions are `irs-8840-form-2025` (the form and its instructions in one file). Pub. 519 is `irs-pub-519-2025`.

## Two texts conflict

One decision, `DECISIONS.md` 8840-1: the form and a resident Form 1040 exclude each other. The form prints only when it is sent by itself. Next to a Form 1040 every field is a gap that names Form 1040-NR.

## Should we do this now

Each item is a doubt with no conflicting text. Each default changes no dollars.

### 1. What line 5 counts — done

- Text: line 5 asks "the number of days you were present in the United States" (`face-part-i::b01`). The instructions say "you do not count the following days of presence ... for purposes of the substantial presence test" (`substantial-presence-test::b01`, `b02`).
- Default: the fact holds the days the test counts, and line 5 prints them. The statute agrees that an exempt individual's days are not days of presence: "An individual shall not be treated as being present in the United States on any day if ... such individual is an exempt individual" (`usc-26-2025::sec::s7701::b-3-D`).
- The 183-day limit uses the same days.
- Form 8843 (`federal/8843`) asks for all days present and the excluded days on its own lines, in its own fact. Joining the two facts is for the lead: the counted days here are Form 8843's days less its excluded days.

### 2. A person who does not meet the substantial presence test — done

- Text: "If you are an alien individual and you meet the closer connection exception to the substantial presence test, you must file Form 8840" (`who-must-file::b01`); the exception applies "Even though you would otherwise meet the substantial presence test" (`closer-connection-exception::b01`).
- Default: no form files without the test met. Such a person is a nonresident by the days alone.

### 3. A green card holder — done

- Text: "You are not eligible ... if ... You are a lawful permanent resident of the United States" (`general-instructions::b01`; IRC § 7701(b)(1)(A)(i), 26 CFR § 301.7701(b)-1(b)(1): at any time during the calendar year).
- Default: `lawfulPermanentResident` is a required, unprinted boolean on the claim fact (`facts/kinds/closerConnection.ts`), and `resolve8840Info` also checks `expatriation.general` for LPR status overlapping 2025; either disqualifies the claim in `claimOutcome`. Line 6 covers an application.

### 4. Lines 11 to 13 — done, except the line 11 attachment

- Text: line 11 "If 'No,' attach an explanation"; lines 12 and 13 "If 'No' to either line 12 or line 13, please explain" (`face-part-iii::b01`). The two-country rule needs all five conditions (`closer-connection-to-two-foreign-countries::b01`; 26 CFR § 301.7701(b)-2(e)(5)), including resident tax status (line 12).
- Default: line 12 No on a two-country claim disqualifies the claim in `claimOutcome` (`files: false`, `reason: "not_eligible"`). When forced via `decisions.scope.must_file_8840 = true`, `bindings.ts` still prints line 12 No and the line 13 explanation. Line 13 No with line 12 Yes still files the form with its explanation.
- Line 13 asks "Have you filed or will you file": a return that will be filed is a Yes. The ila scenario says Yes for that reason, and the unit tests cover line 12 No (disqualified by default, printed when forced) and line 13 No.
- Line 11 No is a gap, not done now: the explanation is an attachment, and the engine writes no attached statement (see "Pattern change").
- Line 12 or 13 Yes: "attach verification" (`face-part-iii::b01`). The verification is a foreign document the person attaches. The engine prints the box.

### 5. Line 1 with several entries — done

- Text: "enter your visa type and the date you entered the United States" (`specific-instructions::b01`).
- Default: the visa or status and one date, as stated. The engine does not choose the entry.

### 6. Line 20 with a fifth bank — not now

- Text: four boxes, a to d (`face-part-iv::b01`); "attach a statement" for more detail on lines 14 to 30 (`face-part-iv::b02`).
- Default: banks fill a, b, c, d in order (a and b on the left, c and d on the right, checked on the page image). A fifth bank makes the four boxes a gap.
- Not now: a second Form 8840 is not the answer, because the form asks for an attached statement; the engine writes none (see "Pattern change").

### 7. A spouse's claim — done

- Text: "Each alien individual must file a separate Form 8840" (`who-must-file::b01`).
- Default: one copy per person (`spec.ts` copies). A spouse's claim prints when the return is joint or no return is filed. A joint return is a Form 1040, so in practice the spouse's copy prints only when sent by itself.

### 8. The addresses and the signature — done

- Text: "Fill in your addresses only if you are filing this form by itself" (`face-header::b01`); sign "only if you are filing this form by itself" (`face-part-iv::b02`).
- Default: the addresses print only when sent by itself, from the fact. The address in the United States is optional. The catalog has no signature field: the person signs.

## Pattern change

### Proposals for a discussion

- **Form 1040-NR.** Before: a person who claims the exception and must file a return gets a Form 8840 with every field a gap. After: the engine prepares Form 1040-NR and attaches Form 8840. This is a new return, so a person decides it.
- **Attached statements.** Before: a line that asks for an attached explanation (line 11 No, a fifth bank on line 20) is a gap. After: the engine writes a statement page from stated text and attaches it to the form; many forms ask for such statements, so a person decides the shape.

## Blind fill

- A blind preparer filled 14 cases from the form and its instructions only (2026-11-28). The engine and the blind fill agree on every compared line: who files, line 5, line 6, Parts II and III, lines 11 to 13, the line 20 count and the addresses.
- The preparer's doubts change no dollars. Lines 12 and 13 with a No are item 4. A U.S. tax home at any time is a stated answer (`taxHomeInUnitedStates`); a job in the United States for part of the year is a fact the person or Cade judges, not the engine.
- Line 20: the face prints "a c b d" (`face-part-iv::b01`), and the catalog puts a and b on the left, c and d on the right. The bindings fill them in that order.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75bc): it does not model the substantial presence test, the closer connection exception or Form 8840. Nonresident alien status is a bare input (`is_nonresident_alien_for_lifetime_learning_credit`). Nothing to compare.
- IRS Direct File (commit e365f9f, `backend/src/main/resources/tax/filers.xml`): residency is a stated yes or no (`writableIsNoncitizenResidentFullYear`), with no day count. A nonresident is out of scope there ("When we support nonresident aliens ..."). That agrees with 8840-1: a resident return does not file with a nonresident claim. No constant or formula to compare.

## Confidence

| Field group                                       | Confidence                                                          |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| Who files (test, 183 days, line 6, U.S. tax home) | published example with numbers (Pub. 519, 120 days) and stated rule |
| Next to Form 1040: every field a gap              | own reading of the stated rule (8840-1)                             |
| Header names and number                           | stated rule                                                         |
| Header tax year                                   | stated rule (calendar year: blank)                                  |
| Header addresses                                  | stated rule                                                         |
| Part I lines 1 to 6                               | stated rule (line 5: own reading, item 1)                           |
| Part II and Part III                              | stated rule                                                         |
| Line 11 No                                        | unsupported (item 4)                                                |
| Part IV lines 14 to 30                            | stated rule                                                         |
| Line 20 with a fifth bank                         | unsupported (item 6)                                                |
