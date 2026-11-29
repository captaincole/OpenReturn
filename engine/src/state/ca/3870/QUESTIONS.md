# FTB 3870 — open questions

FTB 3870 lists each business credit that the $5,000,000 limit disallowed,
adds them (line 2) and takes 20% (line 3). The instructions publish no
example with numbers. No item below has two official texts that conflict on
a 2025 line, so this form has no DECISIONS.md.

## Two texts conflict

None on a 2025 line. Two places where the statute and the instructions
read differently, for docs/law-findings.md:

- **The other state tax credit (code 187).** Done (2026-11-28): code 187
  cannot be elected; a stated amount for it makes line 1 a gap. The
  Schedule P (540) instructions say "The limitation only applies to
  business credits" and list the credits it does not apply to; code 187 is
  not on that list (`ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01`).
  FTB 3870 settles which credits count: "Qualified credits mean credits
  subject to the $5,000,000 credit limitation under R&TC Sections 17039.4
  and 23036.4" (`ca-3870-inst-2025::sec::b-definitions::b02`). Section
  17039.4 limits only "business credits otherwise allowable under any
  provision of Chapter 2 (commencing with Section 17041)"
  (`ca-rtc-2025::sec::s17039.4::a`, `::c`), and the other state tax credit
  is section 18001 (`ca-rtc-2025::sec::s18001::a`), outside that chapter.
  Schedule P applies it in Section B3, after the business credits of
  Section B2 (`::section-b3-instructions::b01`), and the engine's Schedule S
  applies no limit to it. The asterisk on Schedule P line 20 column (b)
  proves nothing: every column (b) has it, also the renter's and head of
  household credits that the limit does not apply to. Dollars: a stated
  $200,000 of code 187 no longer becomes $200,000 on line 2 and $40,000 on
  line 3. No scenario states it.
- **The election years.** The instructions: taxable years "beginning on or
  after January 1, 2024, and before January 1, 2027"
  (`ca-3870-inst-2025::sec::c-limitations::b01`). The statute as amended in
  2026: "before January 1, 2030" (`ca-rtc-2025::sec::s17039.5::a`). No
  effect on a 2025 return.

## Should we do this now

1. **Which credit the limit cuts.** Not now: it needs every business credit
   together (the proposal below). The limit applies to the total of all
   business credits (`ca-3870-inst-2025::sec::general-information::b01`),
   and the taxpayer may pick the order of the Section B2 credits: "you may
   apply credits with no limitation on carryover first, if that is to your
   advantage" (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`).
   So no text settles each credit's disallowed part. Today FTB 3507 line 6c
   is used as the form figures it (code 162 is the first credit of Part III,
   `::section-a1-instructions::b01`). Above $5,000,000 of tax, each other
   credit form that files needs a stated amount
   (`ca_refundable_credit_election.<slug>`), or line 1 is a gap.
2. **A credit form that prints a blank line.** Done: FTB 3541 line 12c and
   FTB 3809 line 1d are blank, not 0, when nothing is elected. Above the
   limit FTB 3870 cannot tell a blank from a gap there, so it asks for a
   stated 0. No dollars.
3. **Order of the rows.** Done: the instructions say only to list assigned
   credits "separately" (`ca-3870-inst-2025::sec::line-1::b01`). The
   taxpayer's own credits go by code, then the assigned ones by code. A code
   with several stated amounts is one row. No dollars.
4. **The name of an assigned credit.** Done: the Credit Table name with
   "(assigned)" after it, so the separate listing is visible. No dollars.
5. **A stated amount at or under $5,000,000 of tax.** Done: Form 540 line
   35 at $5,000,000 or less means the limit disallows nothing, so a stated
   amount above 0 makes line 1 a gap. No dollars on a correct return.
6. **More than ten credits.** Done as a gap. Line 1 has ten rows and the
   instructions do not say where an eleventh goes. A second printed copy
   (the copies mechanism) would print its own line 2 and line 3, and line 2
   must be the total of all rows, so the copies are not clean here. No
   dollars.
7. **Form 540NR, Form 541, Form 100 and combined reports.** Done as a gap:
   the limit is figured on other lines, and a combined group files one
   FTB 3870 for the group and one per member
   (`::specific-line-instructions::b01`). No dollars for a resident.
8. **No 2025 payment line.** Nothing to do: a 2024 election is first paid
   in 2027, the third year after it
   (`ca-3870-inst-2025::sec::b-definitions::b02`). The 2025 Form 540 payment
   lines (71 to 78) have no line for it; line 74 is only FTB 3541's program
   4.0 credit
   (`ca-540-inst-2025::sec::line-74-refundable-program-4-0-california-motion-picture-and-television-production-credit::b01`).
   Form 540 is not changed.
9. **Cents in column (c).** Done: column (c) copies the credit form's line
   (`ca-3870-inst-2025::sec::line-1::b01`), and the instructions say nothing
   about cents. Each stated amount rounds to the nearest dollar before line
   2 adds the rows, because line 2 is arithmetic on printed lines (the
   whole-dollar rule in CLAUDE.md). Two stated amounts with cents for one
   code can then differ by $1 from one rounded total. The blind fill
   rounded the same way.
10. **A stated amount for a code that its credit form figures.** Done:
    FTB 3507 figures its line 6c. A stated amount for code 162 that equals
    line 6c is the same credit, so it is one row, not two. A stated amount
    that differs makes line 1 a gap, because two figures for one credit
    disagree. The blind fill also listed the credit once.

## Pattern change

**One business credit limit for the whole return** (see "Proposals for a
discussion"). Before: each credit form makes its "elected refundable" line
a gap above $5,000,000 of tax, and FTB 3870 reads stated amounts. After:
Schedule P (540) Part III splits the limit among the credits, each credit
form reads its part, and FTB 3870 reads only the credit forms' lines.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 13 cases by hand from the
  blank form and the instructions. Every dollar amount and every credit code
  matched the engine, in the same row order. The only differences were lines
  2 and 3 in cases 2 and 10 (nothing disallowed): the engine's arithmetic
  gives 0, the preparer left them blank. On a whole return the form files
  only with an amount on line 2, so it drops off and prints nothing, as the
  preparer wrote. The preparer's dollar doubts are items 1, 9 and 10; the
  preparer also read College Access (code 235) as a business credit that can
  be elected, as the engine does.
- **PolicyEngine-US 2.154.4 (commit 8769cc7).** It does not model the
  California $5,000,000 business credit limitation or FTB 3870: its
  California nonrefundable and refundable credit lists
  (`parameters/gov/states/ca/tax/income/credits/`) hold only personal credits
  (CalEITC, young child, foster youth, renter, dependent care). Not compared.
- **IRS Direct File.** Federal only; it has no California logic. Not
  compared.

## Proposals for a discussion

**One business credit limit for the whole return.** Today the credit forms
(FTB 3503, 3523, 3540, 3541, 3547, 3548, 3554, 3592, 3805Z, 3807, 3809, 3814
and 3835) make their "elected refundable" line, or the credit they use, a
gap above $5,000,000 of tax. Only FTB 3507 figures its part. The limit needs
every business credit together, so no form can close its own gap.

Proposal: Schedule P (540) Part III keeps a running total of the business
credits' column (b) and stops it at $5,000,000, in the order of its lines.
Each row then has its disallowed part: "the amount of credit that would have
otherwise been available to reduce tax ... but for the $5,000,000 credit
limitation". Each credit form reads its row's part for its line "elected
refundable" (with the election) or its carryover (without it). FTB 3870 then
reads the credit forms' lines only, and the stated amounts go away. The
order of the Section B2 credits is the engine's present order (the DECISION
in 3503/creditUsed.ts) unless a person decides the taxpayer states it. This
changes the structure of Schedule P and of every credit form, so it waits for
a discussion.

## Confidence

| Field group                                    | Confidence                                             |
| ---------------------------------------------- | ------------------------------------------------------ |
| Header (name, SSN, box, SOS number blank)      | stated rule                                            |
| Line 1 from FTB 3507 line 6c                   | stated rule (the limit's order for code 162)           |
| Line 1 from other credit forms above the limit | unsupported unless stated (item 1)                     |
| Line 1 at or under the limit (no row)          | stated rule                                            |
| Line 1 order and assigned name                 | own reading (items 3, 4)                               |
| Line 1 codes (187 not qualified)               | stated rule (FTB 3870's definition, section 17039.4)   |
| Line 2                                         | stated rule                                            |
| Line 3                                         | stated rule; the refundable years are a published fact |
