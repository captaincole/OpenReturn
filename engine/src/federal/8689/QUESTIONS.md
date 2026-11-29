# Form 8689: open doubts

Each item is a place where the form and its instructions do not settle a rule. The items are sorted under three headings: two official texts that conflict (decided, with a row in `DECISIONS.md`), doubts that ask "should we do this now", and changes to a pattern of the repository.

## Two texts conflict

1. **Where the credit goes (8689-1).** The form's instructions send lines 41 and 46 to Schedule 3 line 13z; Pub. 570 (2025) sends lines 40 and 45 to Form 1040 line 33. Decided: lines 41 and 46 on Schedule 3 line 13z (`DECISIONS.md`, `results.ts`).
2. **Line 35's decimal places (8689-2).** "Rounded to at least 3 places" against a 3-digit box that line 36 multiplies by. Decided: exactly 3 places (`DECISIONS.md`, `lines.ts`).

## Should we do this now

1. **Line 33 is not below 0.** The form says "Subtract line 32 from line 31" (`irs-8689-form-2025::sec::face-part-iii::b01`), with no floor. Line 32 adds refundable credits (EIC, ACTC, American opportunity credit), so it can be more than line 31. A negative allocated tax would make line 42 larger than the payments. Default: 0. Dollars: only when line 32 is more than line 31. The blind fill (2026-11-28) took the arithmetic literally: line 31 of $2,000 and line 32 of $2,600 give line 33 of -$600, line 35 of .333 gives line 36 of -$200, and with $300 paid to the USVI line 41 is -$200 and line 42 is $500. The engine gives 0, 0, $300. The statute supports the floor: the person "shall pay the applicable percentage of the taxes imposed" to the USVI, and the credit is for the taxes "required to be paid ... which are so paid" (`usc-26-2025::sec::s932::b`; the same in `cfr-26-2025::sec::s1.932-1::b-2-i` and `b-2-ii`). A negative amount is not a tax paid, and line 42 is an "Overpayment", which cannot be more than the payments. Done: the floor applies.
2. **Line 35 with no USVI AGI.** When line 30 is 0 or less, line 35 is .000, and nothing is allocated. The box has no room for a sign. The blind fill (2026-11-28) entered a negative ratio: line 30 of -$7,000 over line 34 of $70,000 gives -.100, line 36 of -$900, line 41 of -$900 (a negative credit on Schedule 3 line 13z) and a USVI refund of $1,400 on $500 paid. The engine gives .000, 0, 0 and a refund of $500. The statute's "applicable percentage" is a share of a tax to be paid (`usc-26-2025::sec::s932::b`), so a negative share has no meaning. Dollars: the U.S. credit is $0 in the engine, -$900 on the literal reading. Done: .000.
3. **Line 35 with no worldwide AGI.** When line 34 is 0 or less and line 30 is above 0, the division has no meaning. The line is unsupported with that reason. Not now: no text gives a rule, and such a return has no U.S. tax to allocate in the common case.
4. **Lines 21 to 23: whose self-employment income.** The instruction divides "your USVI source self-employment income by your total (worldwide) self-employment income" (`lines-21-through-23::b01`). The engine takes the total from Schedule SE line 3 (net profit, before 92.35%); the fact states the USVI part on the same basis. The ratio is the same on either basis. The engine has the taxpayer's Schedule SE only, so a spouse's self-employment is a gap upstream. The ratio keeps every digit and is not more than 1. Dollars: no. Done.
5. **Line 25: the worldwide compensation.** The engine uses the IRA Deduction Worksheet's line 10 (wages, alimony, and net earnings from self-employment less Schedule 1 lines 15 and 16), as Schedule 1 line 20 figures it. The instruction says "your total (worldwide) compensation or earned income" (`line-25::b01`) and names no worksheet. A joint return with an IRA deduction is already a gap on Schedule 1 line 20. Dollars: small, when a person's compensation has items outside that worksheet. Done: the worksheet's figure.
6. **Line 29: the Archer MSA part.** "Figure the amount ... the same way you would an IRA deduction" (`line-29::b01`): the engine uses line 25's ratio on Schedule 1 line 23. Schedule 1 line 23 has no rules today, so the part is blank. Not now: Form 8853 has no rules.
7. **Line 29's dotted line and lines 27 and 28.** The instructions ask for "the name and amount of each deduction" on the dotted line next to line 29. The catalog has no widget for that text, nor for the reserved lines 27 and 28, so nothing prints there. The amounts are in line 29. Not now: the blank PDF has no field for it.
8. **Lines 17 to 20, 24 and 26 are stated.** The instructions give a rule only for lines 21 to 25 and 29. For the other lines the fact states the part that belongs to the USVI income. It is not capped at the Schedule 1 line. Dollars: no, when the answers are right. Done.
9. **Line 32 reads blank as none.** A cross-form read cannot tell a gap from a blank line. A gap on Form 1040 line 24 leaves line 31 blank, so Part III waits. A gap on Form 1040 line 27a, 28 or 29 alone would count as 0. Not now: no scenario has such a gap, and telling them apart is a change to how forms read each other.
10. **Line 32: the section 960(c) credit.** It is on Schedule 3 line 13z next to this form's own credit, so line 32 cannot read it. The engine has no fact for it. Dollars: only with that credit. Not now: the credit needs Form 1118-style foreign tax records the engine does not have.
11. **Line 32: Form 5329.** Only the excess contribution taxes (Parts III to VIII, lines 17, 25, 33, 41, 49, 51) and the excess accumulation tax (Part IX, line 55) count. The early distribution taxes (Parts I and II) are on Schedule 2 line 8 too, and they do not count. Done.
12. **Line 44 and line 43.** With no stated amount for 2026, all of line 42 is refunded (line 43). A stated amount above line 42 is capped at line 42. Done.
13. **Line 46.** The fact always asks whether the person pays line 45 with the return (`paysBalanceWithReturn`), because only tax actually paid is a credit (`line-46::b01`). A partial payment is `paymentWithReturn`, capped at line 45. Done.
14. **Line 35's whole-number box.** For a ratio under 1 it is blank, and the 3 places go in the second box (".360"), as Form 8611 prints its decimals. For 1.000 it prints "1" and "000". Done.
15. **A bona fide resident.** The fact says `bonaFideResidentAllYear: true` and Form 8689 does not file. That person files with the USVI only; the engine computes the same Form 1040 and does not say where it goes. Dollars: no. Not now: the return the USVI receives is out of scope.
16. **Schedule 3 may file with line 13z blank.** Its resolver cannot see line 36. With payments to the USVI and an allocated tax of 0, Schedule 3 files with line 13z blank (the same known gap as lines 6j and 6k). Not now: Schedule 3's filing rule is another form's structure.
17. **Joint returns.** One Form 8689 for the return. "The spouse with the higher adjusted gross income" decides residence (`future-developments::b02`); the fact states that person's answer, and Cade must ask about that spouse. Done.
18. **Form 2210 and Form 2210-F take the credit as withholding.** Their line 6 (Form 2210-F line 8) instructions say of this credit: "You can include that credit here" (`irs-2210-inst-2025::sec::line-6::b01`, `irs-2210f-inst-2025::sec::line-8::b01`). The engine includes lines 41 and 46, which only lowers the penalty, and counts it as paid evenly through the year, like withholding. Line 46 is paid with the return, after the due dates, but the instructions name "that credit", which is lines 41 and 46. With box D (withholding by date), the dated amounts must add up to line 6, so they must include the credit. Dollars: the penalty is lower by the credit's share. Done (`federal/2210/returnAmounts.ts`).

## Pattern change

1. **A Form W-2VI input.** Before: the engine reads no W-2VI, so the scenario records it as a W-2 fact with box 2 at 0 and puts box 2 on the Form 8689 fact (line 37); its box 2 is USVI tax, never federal withholding (`line-37::b01`). After (proposed): a `territory` field on the W-2 fact ("VI"), whose box 2 the engine sends to Form 8689 line 37 and never to Form 1040 line 25a; see "Proposals for a discussion".

## Confidence

| Field group | Confidence |
| --- | --- |
| Header (name, SSN) | stated rule |
| Part I, lines 1 to 16 | published example with numbers (Pub. 570 (2007), the Smiths: lines 2, 11, 16) |
| Part II, lines 17 to 20, 24, 26 | stated answers (own reading, doubt 8) |
| Part II, lines 21 to 23 and 25 | stated rule (doubts 4 and 5) |
| Part II, lines 29 and 30 | published example with numbers (the Smiths: no adjustments) |
| Part III, lines 31 to 36 | published example with numbers (the Smiths: 4,831 x .122 = 589); line 32's list a stated rule |
| Part IV, lines 37 to 41, 45, 46 | published example with numbers (the Smiths: 400 paid, 189 owed) |
| Part IV, lines 42 to 44 | stated rule (doubt 12) |
| Schedule 3 lines 13z, 14, 15; Form 1040 line 31 | stated rule, decision 8689-1 |

## Second opinions

- **Blind fill (2026-11-28).** Thirteen cases filled by hand from the blank form and its instructions. Every line agrees with the engine except the two cases of doubts 1 and 2 (a negative line 33, a negative line 30), where the blind fill follows the arithmetic with no floor. The engine keeps its floors (see those doubts). One blank-against-0 difference: line 46 with nothing paid.
- **PolicyEngine-US 2.154.4 (commit 8769cc75bc).** It does not model Form 8689 or section 932: no variable or parameter names the U.S. Virgin Islands. Nothing to compare.
- **IRS Direct File.** No checkout here, and Direct File does not cover territory income. Not compared.

## Proposals for a discussion

- **A Form W-2VI input.** A W-2 fact has no field that says the form is a W-2VI, so box 2 must be left at 0 by hand. A proposal: a `territory` field on the W-2 fact ("VI"), whose box 2 the engine sends to Form 8689 line 37 and never to Form 1040 line 25a. It changes how a document fact is read, so a person decides.
