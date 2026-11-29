# FTB 3870 — open questions

FTB 3870 lists each business credit that the $5,000,000 limit disallowed,
adds them (line 2) and takes 20% (line 3). The instructions publish no
example with numbers. Each item below is a default; none has two official
texts that conflict on a 2025 line, so this form has no DECISIONS.md.

## Doubts

1. **Which credit the limit cuts.** The limit applies to the total of all
   business credits (`ca-3870-inst-2025::sec::general-information::b01`).
   The taxpayer may pick the order of the Section B2 credits: "you may apply
   credits with no limitation on carryover first, if that is to your
   advantage" (`ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01`).
   So no text settles each credit's disallowed part. Default: FTB 3507 line 6c
   is used as the form figures it (code 162 is the first credit of Part III,
   `::section-a1-instructions::b01`). Above $5,000,000 of tax, each other
   credit form that files needs a stated amount
   (`ca_refundable_credit_election.<slug>`), or line 1 is a gap. Changes
   dollars: yes, the rows; line 2 can change too.
2. **A credit form that prints a blank line.** FTB 3541 line 12c and FTB
   3809 line 1d are blank, not 0, when nothing is elected. Above the limit
   FTB 3870 cannot tell a blank from a gap there, so it asks for a stated 0.
   No dollars.
3. **Order of the rows.** The instructions say only to list assigned credits
   "separately" (`ca-3870-inst-2025::sec::line-1::b01`). Default: the
   taxpayer's own credits by code, then the assigned ones by code. A code
   with several stated amounts is one row. No dollars.
4. **The name of an assigned credit.** Default: the Credit Table name with
   "(assigned)" after it, so the separate listing is visible. No dollars.
5. **A stated amount at or under $5,000,000 of tax.** Form 540 line 35 at
   $5,000,000 or less means the limit disallows nothing. A stated amount
   above 0 then disagrees with the return. Default: line 1 is a gap with that
   reason. No dollars on a correct return.
6. **More than ten credits.** Line 1 has ten rows and the instructions do not
   say where an eleventh goes. Default: a gap. No dollars.
7. **Form 540NR, Form 541, Form 100 and combined reports.** The limit is
   figured on other lines, and a combined group files one FTB 3870 for the
   group and one per member (`::specific-line-instructions::b01`). Default:
   a gap without Form 540. No dollars for an individual resident.
8. **No 2025 payment line.** A 2024 election is first paid in 2027, the
   third year after it (`ca-3870-inst-2025::sec::b-definitions::b02`). The
   2025 Form 540 payment lines (71 to 78) have no line for it; line 74 is
   only FTB 3541's program 4.0 credit
   (`ca-540-inst-2025::sec::line-74-refundable-program-4-0-california-motion-picture-and-television-production-credit::b01`).
   Form 540 is not changed. No dollars in 2025.
9. **Cents in column (c).** Column (c) copies the credit form's line
   (`ca-3870-inst-2025::sec::line-1::b01`), and the instructions say nothing
   about cents. Default: each stated amount rounds to the nearest dollar
   before line 2 adds the rows, because line 2 is arithmetic on printed lines
   (the whole-dollar rule in CLAUDE.md). Two stated amounts with cents for one
   code can then differ by $1 from one rounded total. Changes dollars: at most
   $1 per stated amount. The blind fill rounded the same way.
10. **A stated amount for a code that its credit form figures.** FTB 3507
    figures its line 6c. A stated amount for code 162 that equals line 6c is
    the same credit, so it is one row, not two. A stated amount that differs
    makes line 1 a gap, because two figures for one credit disagree. Changes
    dollars: yes, a double count would double the row. The blind fill also
    listed the credit once.

## Where the statute and the instructions differ

- **The other state tax credit (code 187).** The instructions exclude only
  the credits they list (`ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01`;
  `ca-3870-inst-2025::sec::general-information::b01`); code 187 is not listed,
  so the engine lets it be elected. The statute limits "the total of all
  business credits otherwise allowable under any provision of Chapter 2
  (commencing with Section 17041)" (`ca-rtc-2025::sec::s17039.4::a`), and the
  other state credit is section 18001 (`ca-rtc-2025::sec::s18001::a`),
  outside that chapter. For docs/law-findings.md.
- **The election years.** The instructions: taxable years "beginning on or
  after January 1, 2024, and before January 1, 2027"
  (`ca-3870-inst-2025::sec::c-limitations::b01`). The statute as amended in
  2026: "before January 1, 2030" (`ca-rtc-2025::sec::s17039.5::a`). No
  effect on a 2025 return. For docs/law-findings.md.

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
| Line 2                                         | stated rule                                            |
| Line 3                                         | stated rule; the refundable years are a published fact |
