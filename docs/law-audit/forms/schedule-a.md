# Schedule A — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-a`
- **Audit date:** 2026-11-27
- **Kept findings:** 7 Class 1 / 0 Class 2 / 1 Class 3 / 1 Class 4 (9 total)
- **Worked examples in the instructions:** 2

## Class 1: the texts agree and the engine does something else or less

**schedule-a-F1** (high confidence). Line 5a leaves out state estimated tax payments: it reads a fact that no question records.

- Text, `irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01`: "State and local estimated tax payments made during 2025"
- Text, `usc-26-2025::sec::s164::a`: "State and local, and foreign, income, war profits, and excess profits taxes."
- Engine: Line 5a adds the fact state_local_tax.estimated_payments (0 when it is missing). The key is not in the form's missing inputs, the deductions catalog gives the state income tax item no amount key, and nothing in cade/src names the key. Cade records California estimates as ca_payments.estimated_tax and ca_payments.prior_year_overpayment_applied (Form 540 line 72); Schedule A does not read them. A fix cannot copy those facts as they are: a fourth payment made in January 2026 is not paid in 2025.
- Effect: W-2 box 17 of $15,000 and $20,000 of California estimates paid in 2025: line 5a is $15,000, not $35,000. Line 17 is $20,000 too low (the $40,000 limit is not reached); at 35% that is $7,000 of tax.
- Who meets this: Common for the target user: an itemizer with RSU, K-1 or investment income who pays state estimates.
- Code: `engine/src/federal/schedule-a/resolveInfo.ts:260`

**schedule-a-F2** (high confidence). Line 5a leaves out state tax withheld on forms other than Form W-2.

- Text, `irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01`: "Forms W-2G, 1099-G, 1099-R, 1099-MISC, and 1099-NEC may also show state and local income taxes withheld"
- Text, `irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01`: "Mandatory contributions you made to the California, New Jersey, or New York Nonoccupational Disability Benefit Fund"
- Engine: Line 5a adds W-2 box 17 only. The engine holds the other boxes and adds them to Form 540 line 71 (engine/src/state/ca/540/withholding.ts: W-2G box 15, 1099-INT box 17, 1099-K box 8, 1099-MISC box 16, 1099-NEC box 5, 1099-R box 14). Two smaller points in the same sum: the SDI amount counts only when the box 14 label matches 'CA SDI' (a label 'SDI' or 'VPDI' is not counted), and the W-2 fact has no box 19, so local income tax has no input.
- Effect: A Form 1099-R with $3,000 in box 14 (California tax withheld): Form 540 line 71 counts it, Schedule A line 5a is $3,000 too low.
- Who meets this: Common: a retirement distribution, a bonus paid on Form 1099, or gambling winnings with state withholding.
- Code: `engine/src/federal/schedule-a/resolveInfo.ts:258`

**schedule-a-F3** (high confidence). Line 5a has no input for prior-year state tax paid in 2025, and its comment names amounts the code does not use.

- Text, `irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01`: "State and local income taxes paid in 2025 for a prior year, such as taxes paid with your 2024 state or local income tax return."
- Text, `irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b02`: "Refund of or credit for prior year state and local income taxes you actually received in 2025."
- Engine: The field comment (filingInfo.ts:20) says line 5a is W-2 box 17 + CA SDI + state estimates + prior-year balance paid this year − last year's itemized refunds. The code adds only the first three. No fact holds the balance paid with the 2024 state return, so the line leaves it out. The comment's refund subtraction is against the instructions (b02 lists it under 'Don't reduce your deduction by any'); the code is right to leave it out and the comment is stale.
- Effect: A $6,000 balance paid in April 2025 with the 2024 California return: line 5a is $6,000 too low.
- Who meets this: Common: anyone who owed with last year's state return.
- Code: `engine/src/federal/schedule-a/resolveInfo.ts:274`

**schedule-a-F4** (high confidence). A mortgage over the debt limit leaves line 8a blank with no reason and no question.

- Text, `irs-1040sa-inst-2025::sec::line-8a::b01`: "Only enter on line 8a the deductible mortgage interest and points that were reported to you on Form 1098."
- Text, `irs-1040sa-inst-2025::sec::line-8::b04`: "See Pub. 936 to figure your deduction if you have loans taken out after October 13, 1987, that exceed $750,000 ($375,000 if you are married filing separately)."
- Text, `irs-pub-936-2025::sec::home-acquisition-debt::b02`: "Any secured debt you use to refinance home acquisition debt is treated as home acquisition debt."
- Text, `usc-26-2025::sec::s163::h-3-F-i-V`: "who purchases such residence before April 1, 2018, subclause (IV) shall be applied by substituting "April 1, 2018" for "December 15, 2017"."
- Engine: When box 2 is over the limit, mortgageInterestWithinLimit returns interest undefined and limited true. Line 8a is then blank (undefined, not unsupported), lines 8e, 10 and 17 are blank, Form 1040 line 12e is blank, and the form's missing inputs hold nothing for it. The engine's own rule is that a gap is unsupported(reason) and a blank line has a question. The same blank covers two cases the texts treat as the older, $1,000,000 loan: a refinanced loan from before December 16, 2017 (box 3 shows the new date) and the binding-contract exception.
- Effect: No dollars are wrong. A $900,000 loan from 2021: the itemized return never finishes and no line says why.
- Who meets this: Common for the target user: a California home loan above $750,000.
- Code: `engine/src/federal/schedule-a/resolveInfo.ts:90`

**schedule-a-F5** (medium confidence). The debt limit tests one Form 1098 only: interest on line 8b and points on line 8c are outside it.

- Text, `irs-pub-936-2025::sec::part-ii::b01`: "Your home mortgage interest deduction is limited to the interest on the part of your home mortgage debt that isn't more than your qualified loan limit."
- Text, `usc-26-2025::sec::s163::h-3-B`: "The aggregate amount treated as acquisition indebtedness for any period shall not exceed $1,000,000 ($500,000 in the case of a married individual filing a separate return)."
- Engine: The limit compares the one Form 1098's box 2 with $750,000 or $1,000,000. Lines 8b and 8c copy the stated amounts with no limit, and their loan's principal is not added to the test. The limit in the texts is on all home debt together (main and second home).
- Effect: A $700,000 bank loan (Form 1098, $35,000 interest) and a $400,000 seller-financed loan on a second home ($20,000 interest, line 8b), both from 2022: the engine deducts $55,000. Debt is $1,100,000 against a $750,000 limit, so about $37,500 is deductible: $17,500 too much.
- Who meets this: Rare: a second loan with no Form 1098 and total debt over the limit. The case holds only if the stated line 8b amount is the interest paid and not an amount the taxpayer already limited; the fact's comment says 'interest not reported on a Form 1098'.
- Code: `engine/src/federal/schedule-a/bindings.ts:188`

**schedule-a-F6** (medium confidence). Form 1098 interest is deducted in full with no question on how the loan proceeds were used.

- Text, `irs-1040sa-inst-2025::sec::line-8::b02`: "You can only deduct home mortgage interest to the extent that the loan proceeds from your home mortgage are used to buy, build, or substantially improve the home securing the loan"
- Text, `irs-1040sa-inst-2025::sec::line-8::b01`: "Interest paid on home mortgage proceeds used for other purposes isn't deductible on lines 8a or 8b."
- Text, `usc-26-2025::sec::s163::h-3-B`: "is incurred in acquiring, constructing, or substantially improving any qualified residence of the taxpayer"
- Engine: Line 8a is Form 1098 box 1 plus box 6 when box 2 is within the limit. No fact or decision records the use of the proceeds, and Cade's Form 1098 skill does not ask. The line 8 checkbox is in the unsupported list ('no fact or decision key exists'), which reports the box on every return and does not stop the dollars.
- Effect: A $100,000 home equity loan used for a car and tuition, $7,000 of interest on its Form 1098: the engine deducts $7,000; the texts allow $0.
- Who meets this: Not rare: a home equity loan or a cash-out refinance used for something other than the home.
- Code: `engine/src/federal/schedule-a/resolveInfo.ts:88`

**schedule-a-F7** (high confidence). Gifts to charity have no percentage-of-income limit and no guard.

- Text, `irs-1040sa-inst-2025::sec::line-11::b01`: "Only enter on line 11 the deductible value of gifts you made in cash or by check."
- Text, `irs-pub-526-2025::sec::limits-on-deductions::b01`: "The amount you can deduct for charitable contributions is generally limited to no more than 60% of your AGI."
- Text, `usc-26-2025::sec::s170::b-1-G-i`: "60 percent of the taxpayer's contribution base for the taxable year"
- Text, `usc-26-2025::sec::s170::b-1-C-i`: "shall not exceed 30 percent of the taxpayer's contribution base for such year"
- Engine: Line 11 is the stated cash gifts plus the K-1 cash gifts, line 12 the gift deductions, line 13 the stated carryover, line 14 their sum. No line compares anything with Form 1040 line 11b, nothing is unsupported when the total is high, and no carryover to 2026 is figured. The code comments say 'Before the AGI limits'. The instructions' 30% and 20% figures only say when to read Pub. 526; Pub. 526 and the statute agree on the limits, so this is not a disagreement of texts.
- Effect: AGI $400,000 and $200,000 of stock held over a year given to a public charity: the engine deducts $200,000; the limit is 30%, $120,000, and $80,000 carries over. Line 17 is $80,000 too high.
- Who meets this: Uncommon, but it is the target user's case: a large gift of appreciated stock, or cash gifts over 60% of income.
- Code: `engine/src/federal/schedule-a/bindings.ts:231`

## Class 3: a text is unclear, in error, or not in the library

**schedule-a-F8** (low confidence). Effective date not checkable: five places where the statute text in the library differs from the 2025 form.

- Text, `usc-26-2025::sec::s165::d`: "shall be equal to 90 percent of the amount of such losses during such taxable year, and"
- Text, `usc-26-2025::sec::s170::b-1-I`: "shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer's contribution base for the taxable year."
- Text, `usc-26-2025::sec::s68::a`: "the amount of the itemized deductions otherwise allowable for the taxable year (determined without regard to this section) shall be reduced by 2⁄37 of the lesser of—"
- Text, `usc-26-2025::sec::s67::a`: "the miscellaneous itemized deductions for any taxable year shall be allowed only to the extent that the aggregate of such deductions exceeds 2 percent of adjusted gross income."
- Text, `usc-26-2025::sec::s165::h-5-A`: "shall be allowed as a deduction under subsection (a) only to the extent it is attributable to a Federally declared disaster (as defined in subsection (i)(5)) or a State declared disaster."
- Text, `irs-1040sa-inst-2025::sec::other-itemized-deductions-2::b01`: "but only to the extent of gambling winnings reported on Schedule 1 (Form 1040), line 8b."
- Engine: The engine follows the 2025 form and instructions in each place: (1) gambling losses in full up to winnings, not 90%; (2) no 0.5% floor on gifts; (3) no overall reduction of line 17; (4) line 16 takes only the listed items, with no 2% floor; (5) line 15 is Form 4684 line 18, which the form limits to federally declared disasters. The library holds the current statute and not its notes, so no text here says when each amendment starts. Each difference can be an amendment that starts after 2025.
- Effect: If an amendment applied to 2025, for example $10,000 of gambling winnings and losses: the form gives $10,000 on line 16, the statute text $9,000. The 2025 form and instructions show none of the five.
- Who meets this: Any itemizer for points 2 and 3 if the dates were 2025; the 2025 form and instructions, written for the year, apply none of them.
- Code: `engine/src/federal/schedule-a/bindings.ts:53`

## Class 4: a possible loophole

**schedule-a-F9** (medium confidence). The stated medical total is not tied to amounts the engine already knows were not out of pocket.

- Text, `irs-1040sa-inst-2025::sec::line-1::b01`: "if you claimed the self-employed health insurance deduction on Schedule 1 (Form 1040), line 17, reduce the premiums by the amount on line 17."
- Text, `irs-1040sa-inst-2025::sec::specific-instructions::b01`: "If you received a distribution from a health savings account or a medical savings account in 2025, see Pub. 969 to figure your deduction."
- Text, `irs-1040sa-inst-2025::sec::line-1::b01`: "If advance payments of the premium tax credit were made or you think you may be eligible to claim a premium tax credit, fill out Form 8962 before filling out Schedule A, line 1."
- Engine: Line 1 copies medical.expenses_total. The same return can hold Schedule 1 line 17 (Form 7206), tax-free HSA distributions for the same bills (Form 8889) and the premium tax credit (Form 8962). Nothing compares the stated total with them or asks whether it already leaves them out.
- Effect: AGI $100,000, $18,000 of premiums deducted on Schedule 1 line 17 and also inside a stated medical total of $30,000: line 4 is $22,500; with the premiums left out it is $4,500. $18,000 is deducted twice.
- Who meets this: Uncommon: an itemizer over the 7.5% floor who is self-employed, has an HSA or has Marketplace coverage. It holds only when the stated total includes those amounts; the question Cade asks decides that, and no engine text does.
- Code: `engine/src/federal/schedule-a/bindings.ts:109`

## Candidates the check rejected

None.
