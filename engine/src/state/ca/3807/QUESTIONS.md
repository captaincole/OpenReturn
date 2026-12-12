# FTB 3807 — open points

FTB 3807 carries the repealed LAMBRA credits and NOL forward. The engine
fills it for an individual on Form 540. Each point below says what the texts
leave open, what the engine does, and whether it changes dollars.

## Two texts conflict

Each is decided by the author, with a `DECISION` comment and a row in
`docs/rule-decisions.md`.

1. **Schedule P (540) column (a) for code 198 (row A84, `lines.ts`).**
   Schedule P column (a) is "the amount of credit available to offset tax"
   (`ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01`).
   FTB 3807 line 8A column (f) is the credit "used on Schedule P ... The amount
   cannot be greater than the amount on line 8A, column (e) or the amount
   computed on line 8B, column (d)"
   (`ca-3807-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b01`).
   Column (a) is the credit already limited by line 7, so column (b) never
   passes line 7. Column (d) then carries only the part Schedule P limits;
   FTB 3807 line 9B column (g) carries all of it ("This carryover includes
   both the Schedule P ... limitation and the limitation based on LAMBRA
   business income", `::b04`). Dollars: no tax changes; only Schedule P
   columns (a) and (d). The blind fill put the whole carryover in column (a)
   and line 1c in column (b); that breaks column (b), "the smaller of the
   amount in column (a) or the amount in column (c) from the previous line",
   whenever the tax over TMT is above line 7 (blind case 10: $3,000 against
   line 7 $1,535). With line 7 at 0 (a loss, or an NOL that takes all the
   LAMBRA income) the engine writes no Schedule P row; the blind fill wrote
   one with column (b) 0.
2. **The order inside Schedule P (540) Section A2 (row A82, `creditUsed.ts`).**
   Section A2 sets no order ("complete column (a) through column (d) for each
   credit in each section", `ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01`),
   and Section B2's rule (limited carryovers first, `::section-b2-instructions::b01`)
   does not pick one: LAMBRA keeps 10 years, the film credits 9. The film
   credits keep lines 6 and 7; code 198 takes the next line. A unit test
   (`form.test.ts`) locks code 198 on line 7 (with code 223) and on line 8
   (with 223 and 237). Dollars: only when the tax over TMT cannot cover all.
3. **Line 8B column (b) (row A83, `bindings.ts`).** The instruction reads the
   hiring carryover from last year's line 9B column (g) (`::b01`); the form's
   line 9B is the sales or use tax credit (`::b03`). The engine reads last
   year's line 8B column (g). Dollars: none in the engine.

## Should we do this now

4. **One Schedule P line for both credits.** Done. Both credits use code 198
   (`ca-540-sched-p-inst-2025::sec::credit-table::b06`), and "Do not enter the
   same credit code or name on more than one line within a section"
   (`::to-complete-part-iii::b01`): one line, named "LAMBRA", with line 1c.
   The hiring credit takes the line's column (b) first (line 9A column (e) is
   line 8A column (e) less line 8B column (e)). Dollars: none; the total is
   the same either way (`lines.ts`, creditOffered).
5. **Line 6a and the exemption credits.** Done as the text reads: "Compute the
   tax as if the former LAMBRA taxable income represented all of your taxable
   income" (`ca-3807-booklet-2025::sec::part-i-computation-of-credit-limitations::b02`);
   individuals "Use the tax table or tax rate schedule" (`::individuals::b01`).
   The table or schedule on line 5, with no exemption credit taken off.
   Dollars: yes, the exemption credit ($153 single) when line 6a is the
   smaller line. A CPA may read it the other way.
6. **Line 1 when Worksheet I line 14 is a loss.** Done. "If the amount is
   negative, you do not have any business income attributable to the former
   LAMBRA and you cannot utilize any LAMBRA NOL carryover or credit
   carryover(s)" (`::located-within-and-outside-the-former-lambra-and-california::b03`);
   the line 14 instruction enters the amount on line 1 only when it "is a
   positive amount" (`::b02`). Schedule Z line 1 is 0 and every credit
   carries forward. The blind fill entered the loss (−$30,000) on lines 1 and
   5, as the form face reads alone. Dollars: none.
7. **Decimal places of line 2.** Done. No text sets them. The combined report
   example prints 800,000 ÷ 1,200,000 as 66.66%, the average as 73.33%, and
   gets $183,325 from $250,000 (`::corporations-filing-a-combined-report::b03`).
   Each factor and the average are cut to four places, as the example prints
   them. Dollars: under $1 for each $10,000 of income.
8. **Carryover periods and NOL eligibility.** Guarded (`3807-F1`, `3807-F12`,
   `3807-F16`). A LAMBRA credit "remaining for carryover to taxable years
   beginning on or after January 1, 2014, shall be carried over only to the
   succeeding 10 taxable years" (`::lambra-credits-carryover-period::b01`),
   extended only for years disallowed by the $5,000,000 business credit
   limitation (`::general-information::b03`; R&TC §§ 17039.3(f), 17039.4(i)).
   No LAMBRA sales or use tax credit could be generated after 2013
   (`::line-1b-sales-or-use-tax-credit-carryover::b01`), so its period ended
   with 2023. A positive sales or use tax credit carryover asks the shared
   answer `prior_year.ca_business_credit_limitation_denied`: no, and line 9B
   column (b) is 0 (decision 3807-1); yes, and the taxpayer states the parts
   that ran out and that end with 2025
   (`prior_year.ca_lambra_sales_use_tax_credit_period_parts`, decision ca-1).
   For the hiring credit, `prior_year.ca_lambra_hiring_credit_origination_year`
   is required whenever the carryover is above 0; with a year of 2015 or
   before the same two parts are asked
   (`prior_year.ca_lambra_hiring_credit_period_parts`). Column (b) leaves out
   the part that ran out, and column (g) the part ending with 2025 that 2025
   does not use. On Worksheet II, a pre-2008 LAMBRA NOL has a
   15-year period that ended by 2022 unless an NOL suspension denied its
   deduction (R&TC §§ 17276.3(b), 17276.21(b), 17276.23(b), 17276.24(b)). It
   asks the shared answer `prior_year.ca_nol_suspension_denied`: no, and the
   loss is left out of Worksheet II (decision 3807-1); yes, and it is guarded
   as unsupported
   (with a separate designation-date guard for 2001 losses of mid-2001
   LAMBRAs San Diego Naval Training Center and Tustin Legacy), leaving
   2008–2013 20-year NOLs supported. A positive LAMBRA NOL sharing a loss year
   with a positive FTB 3805V, FTB 3805Z, or FTB 3809 NOL carryover asks its
   row's `designatedLambraNol`: the category designated on that year's
   original return (`::part-iii-net-operating-loss-nol-carryover-and-deduction::b06`).
   Yes keeps the row; no leaves it out (decision 3807-2). Dollars: prevents expired or mutually exclusive
   carryovers from silently reducing tax.
9. **NOL deduction above the return's income.** Done as the worksheet says.
   Worksheet II limits the deduction to the modified taxable income, which is
   the LAMBRA business income (`::instructions-for-worksheet-ii-...::b02`,
   `::b05`), not to California AGI. Dollars: only when the LAMBRA business
   income is above California AGI (the self-employment tax deduction can do
   that).
10. **The NOL suspension test.** Done. The booklet repeats FTB 3805V's rule
    (`::part-iii-net-operating-loss-nol-carryover-and-deduction::b01`, `::b02`).
    The engine uses FTB 3805V's test and its decision on disaster loss
    carryovers (`state/ca/3805v/figures.ts`), so a disaster loss does not free
    a LAMBRA NOL. Dollars: yes, above $1,000,000 of income.
11. **The $5,000,000 limit.** Partially modeled (`schedule-p/businessCreditLimit.ts`,
    `state/ca/3870/rows.ts`). Schedule P (540) now enforces the aggregate
    $5,000,000 business credit limitation across Part III, and FTB 3870
    figures the refundable credit election from each credit form's line 1d or
    stated `ca_refundable_credit_election` facts. On FTB 3807, line 1d is 0
    when Form 540 line 35 is $5,000,000 or less; above $5,000,000, the engine
    still does not split the business credit limitation or FTB 3870 election
    for code 198 on FTB 3807 itself, so line 1d and the credit offered on
    Schedule P remain unsupported (FTB 3870 then reads a stated
    `ca_refundable_credit_election` fact for code 198 when provided). Dollars:
    none at or below $5,000,000.
12. **Without Schedule P (540).** Done as a gap. A LAMBRA credit attaches
    Schedule P. With an explicit decision that Schedule P does not file,
    Form 540 lines 43 to 48 and FTB 3807 Part I are unsupported. FTB 3801-CR
    and FTB 3804-CR, which figure their tax left without Schedule P, do not
    subtract the LAMBRA credit then. Dollars: only with that contrary decision.
13. **Two NOL deductions.** Done (`schedule-ca/nolDeduction.ts`,
    `3805v/figures.ts`). Schedule CA (540) computes FTB 3807 line 3b on line
    9b3 and FTB 3805V's NOL deduction on line 9b2 together: line 9b3 applies
    first, and FTB 3805V's modified taxable income starts from Form 540 line
    17 after line 9b3 (adding back only lines 9b1 and 9b2, per
    `schedule-ca-F27`), so both deductions never offset the same income twice.
    A LAMBRA NOL that shares its year of loss with an FTB 3805V, FTB 3805Z,
    or FTB 3809 NOL stays only when designated a LAMBRA NOL (item 8).
14. **Booklet NOL dates.** Nothing to do. `::what-s-new::b02` and
    `::part-iii-net-operating-loss-nol-carryover-and-deduction::b03` read "on
    or after January 1, 2025, and before January 1, 2025";
    `::general-information::b04` has the 2024 dates. No LAMBRA NOL arises
    after 2013, so no dollars change.
15. **A wage, expense or pass-through row with no share.** Done. Such a row
    needs its own column (b) share
    (`::part-i-individual-income-and-expense-items::b01`,
    `::part-ii-pass-through-income-or-loss::b02`); without it, FTB 3807 asks
    for `ca_lambra.business_income` again, so Schedule Z never waits with
    nothing to ask.

## Pattern change

None. The LAMBRA credit uses the shared Schedule P (540) and Form 540 credit
path (`540/credits.ts`) the same way FTB 3541's credits do.

## Second opinions

- **PolicyEngine-US 2.154.1** (commit `0fbed6dd`, sparse checkout of
  `variables/gov/states/ca` and `parameters/gov/states/ca`, 2026-11-26): no
  LAMBRA, enterprise zone or other California business credit carryover is
  modeled (the California credits are the dependent care, renter, earned
  income, foster youth and young child credits). Nothing to compare.
- **IRS Direct File**: federal only, with no California logic. Nothing to
  compare.
- **The blind fill** (14 cases, 2026-11-26): it matched the engine on every
  line of FTB 3807 and Schedule Z except line 2 in one case (item 7, the
  engine changed) and lines 1 and 5 with a loss (item 6, the engine kept 0).
  Schedule P columns (a) and (d) differ by decision A84 (item 1). Its 0
  against blank differences (Schedule Z line 4 with no NOL) change no dollars.

## Proposals for a discussion

- **More than one LAMBRA business.** "Attach a separate form FTB 3807 for each
  LAMBRA business" (`::how-to-claim-deductions-and-credit-carryovers::b01`).
  A business with no carryover needs no form, so with more than one business
  (`multipleBusinesses: true` or more than one `ca_lambra.business` fact) the
  engine asks how many carry a credit or NOL
  (`ca_lambra.businesses_with_carryover`, `3807-F2`): one is one form; two
  or more stay a gap. A repeating form (issue #174) would let each business have its
  own form, Worksheet I and Schedule Z. The credits of all the forms would
  add on one Schedule P line.
- **Form 540NR.** Line 6b is Form 540NR line 42 and line 3b goes to Schedule
  CA (540NR). Both forms have no rules for this path yet.
- **Carryover extensions from prior $5,000,000 limitations or NOL suspensions
  (item 8).** With no extension, an expired sales or use tax credit and an
  expired pre-2008 NOL compute as nothing (decision 3807-1); a credit
  carryover that can hold an expired part is split by the stated parts
  (decision ca-1). Still unsupported: a pre-2008 NOL with an extension (the
  engine does not know the extended years).

## Confidence by field group

| Field group                                                | Confidence                                   |
| ---------------------------------------------------------- | -------------------------------------------- |
| Header, items A to D                                       | stated rule                                  |
| Items E to H                                               | stated rule (operators only)                 |
| Line 2 (Worksheet I, Section A)                            | published example with numbers               |
| Worksheet I, Section B (Schedule Z line 1, 3)              | published example with numbers               |
| Part III, Worksheet II (lines 3a to 3c, Schedule Z line 4) | published example with numbers               |
| Schedule Z lines 5 to 7                                    | stated rule; line 6a is own reading (item 5) |
| Schedule Z Part II, lines 1a to 1c                         | published example with numbers               |
| Line 1d                                                    | own reading (item 11)                        |
| Schedule Z line 2, column (c), Parts III and IV            | stated rule (blank for an individual)        |
| Schedule P (540) Section A2 row                            | own reading (items 1, 2, 4)                  |
