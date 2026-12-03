# Open questions: Form 7203

Each question has its source and the default the code uses now. The
computation is `figureBasis` in `federal/passThrough/basis.ts`, with Part I in
`stockBasis.ts` and Part II in `debtBasis.ts`; the corpus has the December
2022 revision of the instructions (`irs-7203-inst-2025`). The instructions
print no example with numbers, so the tests use the examples of the
regulations they cite (`tests/unit/federal/7203/examples.test.ts`).
The items keep their numbers under the three headings.

## Two texts conflict

12. **Lines 8 to 14 when line 7 is 0, and the election's order.** The form
    says to skip lines 8 to 14 and enter 0 on line 15, while line 28 still
    takes nondeductible expenses "in excess of stock basis (line 9 minus line
    7)" (::line-28::b01). Line 28 also puts the election's line 13 amount
    against the loans before line 30's losses, while the election itself puts
    losses first (::basis-limitations::b02). Decided: DECISIONS.md 7203-1, the
    election's order; lines 8a to 14 print blank, and line 28 uses lines 8a to
    8c less line 7. Under the election this holds for line 13 too: the
    election's expenses print on no line, the computation still carries them,
    and the loan takes the losses first. Example: stock basis $0, a $1,000
    loss, $800 of expenses, a $1,000 loan: line 13 and line 28 blank, line 30
    $1,000, $800 of expenses carried. Reading the election's line 13 as $800
    and line 28 as the smaller of it and line 27 would allow only $200 of the
    loss.

## Should we do this now

1. **Who files: "an aggregate loss".** The form is filed by a shareholder
   "claiming a deduction for their share of an aggregate loss ... (including
   an aggregate loss not allowed last year because of basis limitations)", or
   who received a non-dividend distribution, disposed of stock, or received a
   loan repayment (irs-7203-inst-2025::sec::who-must-file::b01). Done: any
   loss or deduction item (a charitable contribution included), any carried
   basis loss, a distribution, a loan repayment or a disposal files it, one
   copy for each such K-1. A K-1 with only income and nondeductible expenses
   does not. No dollars change.
2. **The election's carryover.** Under the section 1.1367-1(g) election,
   nondeductible expenses above the stock and debt basis carry to next year
   (::basis-limitations::b03). The form has no line for the amount carried.
   Done: the computation keeps it (`nondeductibleCarryover`); next year the
   owner states it as `carriedNondeductibleExpenses`, which joins line 13
   (::line-13::b01). Without the election the answer is not read.
3. **The loans.** "You must account for each formal note ... in its own
   column", and an open account is one more (::part-ii::b01). Done: the
   `loans` list of the Form 7203 answers fact (`stock_basis.<K-1 key>`,
   `facts/kinds/stockBasisAnswers.ts`) gives one column each, in the order
   given. The holding's older answers (one total for all loans) are read as
   one loan in column (a) with both kind boxes blank. No dollars change: the
   totals are the same. Not now: Cade cannot record the new fact yet, because
   his holding tool lists every holding field; that is Cade's work, not the
   engine's.
4. **More than three loans.** "If you have more than three loans, use
   additional copies of Part II. List the total sum of all loans on the first
   page only" (::part-ii::b01). Done: column (d) adds every loan; columns (a)
   to (c) are a gap that names the case, because the engine prints no extra
   Part II. Not now: the copies mechanism prints the whole form for each
   copy, and a continuation page must print Part II only, with column (d) on
   the first page only.
5. **The repayment on the K-1 and the loans.** Box 16 code E gives one total;
   line 19 is "the amount of principal repayment specific to each loan"
   (::line-19::b01). Done: each loan's stated `principalRepaid`; with one loan
   and no repayment stated, the K-1's total; with two or more and none
   stated, the form waits for the answers. A stated split that differs from
   the K-1 total is used as stated. A stated repayment that an open account's
   netting turns into 0 stays 0: the K-1's gross total does not replace it.
6. **An open account's netting.** "Advances and repayments ... on an open
   account are netted at the close of the ... tax year" (::line-17::b01,
   ::line-19::b02). Done: an open account's `newLoans` and `principalRepaid`
   are netted; a formal note's are not. "Any debt that exceeded $25,000 at the
   end of the prior year is treated as a formal note for purposes of
   calculating the gain on loan repayment" (::line-17::b01): an open account
   whose line 16 (the balance at the end of the prior year) is above $25,000
   is not netted, so its repayment is its own line 19 amount. Its kind box
   stays as the owner states it. Example: a $30,000 open account at $15,000
   of basis, $10,000 advanced and $10,000 repaid: line 17 $10,000, line 19
   $10,000, line 25 0.6250, line 34 a $3,750 gain (netted, it showed none).
   Open doubt: the regulation makes only "the aggregate principal amount of
   that indebtedness" a note (`cfr-26-2025::sec::s1.1367-2::a-2`, (ii)), so
   an advance in a later year is new open account debt. The engine keeps
   such an advance on line 17 of the same column, as the instructions' "same
   column as the open account debt" reads (::line-17::b01). The owner can
   state the converted account as a formal note and the new advances as a
   second loan. In the example above that reading gives a $5,000 gain when
   the repayment is on the note (basis 15,000 of 30,000), or none when it is
   on the new advance; the engine gives $3,750.
7. **Line 25's places.** The box gives no places and the instructions say
   only "Divide line 24 by line 18". Done: four places, and line 26 is line
   19 times line 25 as printed, rounded to the dollar. It changes a dollar
   only when the ratio has more than four places.
8. **Lines 19, 25, 26 and 32 to 34 without a repayment.** Section C is the
   "Gain on Loan Repayment". Done: these lines print only for a loan with a
   repayment (line 19 above 0); line 34 prints 0 when the repayment has its
   full basis. No dollars change.
9. **The order of the restoration among repaid loans.** "The net increase is
   applied first to restore the reduction of basis in any debt repaid in the
   tax year ... Any remaining net increase is applied to each debt in
   proportion to its reduced basis" (::line-4::b01). "Its reduced basis"
   could be read as the basis left after the reduction; the cited regulation
   settles it: "in proportion to the amount that the basis of each
   outstanding indebtedness has been reduced ... and not restored"
   (`cfr-26-2025::sec::s1.1367-2::c-2`). Done: as the regulation says; when
   the net increase does not cover every repaid loan, it is shared among them
   in proportion to their reductions too. Example: loans reduced by $1,000
   and $4,800 (bases left $0 and $200) share a $1,300 remainder as $224 and
   $1,076; the other reading gives $0 and $1,300.
11. **Lines 3j, 3l, 3m, 8b, 8c and 13.** No K-1 box gives these amounts: line
    3j is the owner's figure from box 15 code C (::line-3j::b01), 8b the oil
    and gas depletion the owner claimed (::line-8b::b01), 8c and 3l the
    section 50(c) amounts. Done: they are the owner's stated answers
    (`adjustments` in the Form 7203 answers fact); absent means none. A K-1
    with a box 13 credit or the property of an investment credit (box 17
    codes C, D, AS to AV) waits for 8c, one with box 17 code G (recapture of
    the investment credit) waits for 3l, box 15 code C waits for 3j, box 17
    code R waits for 8b, and box 14 checked (Schedule K-3) waits for the CFC
    inclusions of line 3i (`cfcInclusions`, Notice 2020-69); 0 is an answer
    (law audit 7203-F2, F5). A box 15 code C item still has no route, so its
    K-1 stops on Schedule E (README.md of passThrough). A box 16 amount the
    K-1 prints only as "STMT" waits for the owner's `statementAmounts`
    (7203-F3); loans on the K-1's item I wait for the loans (7203-F4).
13. **Line 13 after the losses.** The form takes line 13 off line 10 after
    line 11 (lines 14 and 15), so other decreases come after the losses.
    Done: as printed; an amount that line 10 less line 11 does not cover
    reduces nothing (line 15 is never below 0). It changes no allowed loss.
14. **Rounding the proportion.** Part III allocates "on a pro rata basis"
    (::part-iii::b01, Regulations section 1.1366-2(a)(4)) and says column (c)
    "can't exceed" line 10 (::part-iii::b02); no block says how to round.
    Done: whole dollars, each running total rounded once (`prorateDollars` in
    `money.ts`), so the parts add up to the basis exactly. The loans' share
    of lines 28 and 30 is rounded the same way.
15. **Line 38 holds two items.** "Net capital loss" is one line, but
    short-term and long-term losses keep their character when carried
    (::part-iii::b01). Done: each is its own row in the computation, and line
    38 prints their sum; the holding carries them as `netShortTermCapitalLoss`
    and `netLongTermCapitalLoss`.
16. **Stock blocks and partial sales.** One form can cover all shares; a
    partial sale or redemption needs two forms (::item-c::b01,
    ::line-13::b01). Done (law audit 7203-F1): fewer shares at the end of the
    year than at the start (item H) asks for the holding's `partialDisposal`
    (the date, the shares' basis at the start, the distributions paid on
    them before the date). The first copy figures the shares sold to that day
    (Part I, Part III columns (a) and (c)); the second, every share to the
    year end, with the first form's line 15 on line 13; item C describes each.
    The losses on the second form are allowed from line 10 less that basis
    (DECISIONS.md 7203-2).
17. **What the first form of a partial sale takes.** The shares sold take
    their part of each K-1 item and of each stated adjustment by share-days
    (26 CFR 1.1377-1(a)), counting the day of the sale. Done: item H's shares
    at the start are held through that day and its shares at the end after
    it, so one disposal and no shares bought in the year; a second disposal
    or a purchase in the same year gives a wrong share. Distributions are
    the stated amount, not a share (they go to the shares outstanding on the
    day paid). Loans, contributions, carried losses and last year's
    nondeductible expenses stay on the year-end form. Open: a corporation
    that closed its books at the sale (section 1377(a)(2), 1.1368-1(g)(2))
    assigns the items by period, not by day; the answers have no field for
    it. Open: a partial transfer to a spouse splits the carryover between
    them by the shares held at the start of next year (1.1366-2(a)(6)(ii));
    column (e) prints the whole.
18. **All of the stock gone.** "If you disposed of all your stock, see
    Regulations section 1.1366-2(a)(6)" (::part-iii::b03), which makes the
    losses the basis does not cover "permanently disallowed", except a
    section 1041(a) transfer, whose losses carry to the spouse. Done (law
    audit 7203-F18): the holding's `disposedOfEntirely` (or item H at 0) with
    a loss above the basis asks `disposedToSpouse`; column (e), "Carryover
    amounts", is empty and nothing carries unless it is true. A final K-1
    asks `disposedOfEntirely`; false (the S election ended with the stock
    held) carries the losses as usual, to the post-termination transition
    period (section 1366(d)(3)). The gain or loss on the sale is a Form 8949
    row from a trade fact; the engine does not tie its basis to line 15.

## Pattern change

10. **A gain on a repayment, and a distribution above basis.** Before: Form
    7203 prints line 34's gain (a capital gain on Form 8949 for a formal
    note, ordinary income on Form 4797 for an open account, ::line-34::b01)
    and line 6 above line 5 (a capital gain, ::line-6::b01), and the K-1
    stops at the basis stage with the gain in its reason, so the return
    cannot look finished. After: the basis stage sends each gain as a row to
    Form 8949 (box C or F, with the holding period of the stock or the note
    as a holding answer) or to Form 4797 Part II; see the proposal below.

## Confidence by field group

| Field group | Confidence |
| --- | --- |
| Header, items A, B, D | stated rule |
| Item C, line 13 with a partial sale | stated rule; the first form's share-days own reading (item 17), the year-end limit DECISIONS.md 7203-2 |
| Item E and the election's lines (8a to 8c blank, 13, 28) | own reading (DECISIONS.md 7203-1) |
| Part I lines 1 to 15 | published example with numbers (1.1367-1(h) Example 2) |
| Lines 3j, 3l, 3m, 8b, 8c | stated rule, owner's answers |
| Part II Section A and B, lines 16 to 24 and 27 to 31 | published example with numbers (1.1367-2(e) Examples 1 to 5) |
| Line 23 with several loans | published example with numbers (1.1367-2(e) Example 2) |
| Lines 25, 26 and Section C, lines 32 to 34 | published example with numbers (1.1367-2(e) Examples 3 and 7); line 25's places own reading |
| An open account above $25,000 | stated rule (::line-17::b01), unit test |
| More than three loans, columns (a) to (c) | unsupported |
| Part III, every row and column | published example with numbers (1.1366-2(a)(6) Example 2) and the scenarios |

## Blind fill (2026-11-29)

A preparer filled 14 cases from the blank form and the instructions only.
Every compared line matched the engine's computation. The one difference,
line 13 in the election case, is a skipped line: the printed field is blank
(question 12) and the blind fill wrote 0.

## Second opinions

- **PolicyEngine-US 2.155.7** (commit edf32cac4b): does not model Form 7203.
  S corporation income is an input (`s_corp_income`) with no stock or debt
  basis limit, so it checks no line here.
- **IRS Direct File**: its published scope has no Schedule K-1 income, so it
  has no basis rules to compare (no checkout read).

## Proposals for a discussion

- **Gains the basis computation finds.** A distribution above stock basis
  (line 6 above line 5) and a gain on a loan repayment (line 34) are amounts
  the return must report: on Form 8949 and Schedule D, or on Form 4797 for an
  open account. Today the K-1 stops at the basis stage. A proposal: a route
  from the basis stage to Form 8949 (box C or F, with the holding period of
  the stock or of the note as a holding answer) and to Form 4797 Part II.
  That is a new source of rows for two other forms, so it needs a decision.
- **Continuation pages of Part II.** More than three loans need extra copies
  of Part II only. A proposal: a copy kind that prints one form section, so
  the copies mechanism can add Part II pages without a second Part I and
  Part III.
