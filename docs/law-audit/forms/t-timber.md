# Form T-TIMBER — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `t-timber`
- **Audit date:** 2026-12-02
- **Kept findings:** 5 Class 1 / 7 Class 2 / 6 Class 3 / 2 Class 4 (20 total)
- **Worked examples in the instructions:** 2

## Class 1: the texts agree and the engine does something else or less

**t-timber-F1** (high confidence). Part IV lines 4a–4b and Schedule 1 line 24d amortization guard are silently suppressed when filing status is unknown and no property elects section 194(b).

- Text, `irs-t-timber-face-2025::sec::face-part-iv::b01`: "b Amount to be amortized under IRC 194(a), including remaining reforestation expenditures not expensed under section 194(b)"
- Text, `usc-26-2025::sec::s194::a`: "the taxpayer shall be entitled to a deduction with respect to the amortization of the amortizable basis of qualified timber property based on a period of 84 months."
- Text, `usc-26-2025::sec::s194::c-2`: "The term "amortizable basis" means that portion of the basis of the qualified timber property attributable to reforestation expenditures which have not been taken into account under subsection (b)."
- Engine: reforestationLines() returns early at line 76 whenever marriedFilingSeparately is undefined, leaving line4a, line4b, and splits undefined even if no stand elects section 194(b). Meanwhile, needsFilingStatus() at line 97 only requests decisions.scope.filing_status in missingInputs when at least one stand both elects section 194(b) and has positive reforestation expenses. Consequently, when filing status is unknown and a stand elects only section 194(a) amortization (or elects neither), filing status is never requested, Part IV lines 4a and 4b print blank, and line24dReceipt() at line 124 returns { kind: "waits" } instead of { kind: "gap", reason: AMORTIZATION_GAP } (or { kind: "none" }), silently suppressing the Schedule 1 line 24d unsupported guard (or forcing Schedule 1 to file for a capitalized-only stand).
- Effect: With $15,000 of reforestation expenses on a stand electing only section 194(a) amortization (elects194bDeduction: false, elects194aAmortization: true) and unknown filing status, Part IV line 4b prints blank instead of $15,000 ($15,000 understatement of amortizable basis on Form T, with no missing-input request), and if held for investment, Schedule 1 line 24d silently shows blank ($0) instead of unsupported.
- Who meets this: rare
- Code: `engine/src/federal/t-timber/reforestation.ts:76`
- Note from the check: Verified in reforestation.ts:76,97,124 and resolveInfo.ts:55-65: reforestationLines() returns early whenever filing status is undefined even if no stand elects section 194(b), while needsFilingStatus() only requests decisions.scope.filing_status when a stand elects section 194(b), leaving Part IV line 4b blank and silently suppressing Schedule 1 line 24d's AMORTIZATION_GAP guard.

**t-timber-F2** (high confidence). Part II line 14 silently falls back to standard depletion basis when casualty FMV decrease is omitted.

- Text, `irs-t-timber-inst-2025::sec::lines-1-through-6::b01`: "The casualty loss limitation is determined by the decrease in fair market value (FMV) of the Single Identifiable Property (block) before and after the casualty event, not to exceed the basis in the affected block. Keep FMV appraisals in your records to support the claimed loss"
- Text, `cfr-26-2025::sec::s1.165-7::b-1`: "the amount of loss to be taken into account for purposes of section 165(a) shall be the lesser of either— (i) The amount which is equal to the fair market value of the property immediately before the casualty reduced by the fair market value of the property immediately after the casualty; or"
- Engine: In line14(), when casualtyFmvDecrease is undefined, the engine silently substitutes standard (unrounded line 8 times line 13, rounded to whole dollars) instead of requesting casualtyFmvDecrease as a missing input or returning unsupported.
- Effect: If 50 MBF of timber at $100/MBF ($5,000 standard depletion basis, $100,000 block basis) is lost by fire and casualtyFmvDecrease is omitted, line 14 prints $5,000 and ending basis on line 16b is $95,000. If the actual block FMV decrease was $3,000, line 14 is $2,000 too high and line 16b is $2,000 too low; if actual FMV decrease was $25,000, line 14 is $20,000 too low and line 16b is $20,000 too high (no 2025 Form 1040 tax change because Form T does not feed Form 4684).
- Who meets this: rare
- Code: `engine/src/federal/t-timber/lines.ts:92`
- Note from the check: Verified in lines.ts:92 and timberChecks.ts:167-168: omitting casualtyFmvDecrease when quantityLost > 0 silently falls back to standard depletion basis instead of requesting FMV decrease or returning unsupported.

**t-timber-F3** (high confidence). Part II lines 5 and 11 silently consume Part I acquisitions and Part III sales that failed validation with a gap.

- Text, `irs-t-timber-face-2025::sec::face-part-i::b02`: "h Total cost or other basis (same amount as line 8). Add lines 9a through 9g"
- Text, `irs-t-timber-face-2025::sec::face-part-ii::b01`: "5 Timber acquired during tax year 6 Addition to capital during tax year"
- Text, `irs-t-timber-face-2025::sec::face-part-ii::b01`: "11 Quantity of standing timber sold or otherwise disposed of during tax year 12 Allowable as basis of sale. Multiply line 8 by line 11"
- Engine: In formTFigures(), timber accounts are computed at line 160 before acquisitions (line 168) and sales (line 177), reading raw timber.acquisitions via acquiredFor() (line 57) and raw timber.sales via soldFrom() (line 61). Unlike Part V land accounts (landChange() at lines 128–138), which propagate any linked acquisition or sale gap, Part II never checks whether a linked Part I acquisition failed validation (e.g., ALLOCATION_OFF, MISSING_DETAILS, or row overflow) or whether a linked Part III sale failed validation (MISSING_DETAILS, row overflow, or broken link).
- Effect: If a taxpayer purchases timberland for $100,000 cash and allocates only $40,000 (100 MBF) to merchantable timber linked to a Part II account (omitting the $60,000 land allocation), Part I returns unsupported (ALLOCATION_OFF), yet Part II line 5 still silently adds 100 MBF and $40,000 into the account's depletion schedule, altering lines 7, 8, 10, and 16 instead of marking the affected Part II account unsupported.
- Who meets this: rare
- Code: `engine/src/federal/t-timber/figures.ts:57`
- Note from the check: Verified in figures.ts:57-64,160-179: Part II computes accounts from raw timber.acquisitions and timber.sales before Part I/III validation runs and never propagates acquisition or sale validation gaps (unlike Part V landChange()).

**t-timber-F4** (high confidence). A malformed non-stand timber fact silently zeros out a valid investment stand's Schedule 1 line 24d reforestation deduction.

- Text, `usc-26-2025::sec::s194::b-1`: "The aggregate amount of reforestation expenditures which may be taken into account under subparagraph (A) with respect to each qualified timber property for any taxable year shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return by a married"
- Text, `irs-t-timber-inst-2025::sec::line-4a::b01`: "By entering an amount on this line, you are indicating that you have elected to deduct qualifying reforestation expenses that were paid or incurred after October 22, 2004, for each qualified timber property under section 194(b)."
- Engine: When any timber fact is malformed (such as timber.account.bad), formTFigures() returns { ...empty, gap } at figures.ts:159, leaving figures.reforestation undefined. However, resolveTTimberInfo() at resolveInfo.ts:60–65 only sets formTLine24d to { kind: "gap" } when a malformed key starts with "timber.stand."; otherwise, seeing figures.reforestation === undefined, it sets formTLine24d to undefined. scheduleOneLine24d() at receivers.ts:35 then returns undefined ($0) and line24dFallback() returns false, silently dropping a valid investment stand's section 194(b) deduction instead of computing it or returning unsupported.
- Effect: A taxpayer with a valid $8,000 investment timber stand electing section 194(b) and one malformed timber.account.* fact gets $0 on Schedule 1 line 24d (and Schedule 1 fails to file if no other items exist) instead of an $8,000 deduction or an unsupported gap, overstating AGI by $8,000.
- Who meets this: rare
- Code: `engine/src/federal/t-timber/resolveInfo.ts:60`
- Note from the check: Verified in figures.ts:159 and resolveInfo.ts:60-65: any malformed timber fact causes formTFigures() to return early with reforestation undefined, but resolveTTimberInfo() only returns a line 24d gap when a malformed key starts with 'timber.stand.', silently dropping a valid investment stand's Schedule 1 line 24d deduction to $0.

**t-timber-F5** (high confidence). Part II line 18a allows contradictory section 631(a) elections across multiple timber accounts.

- Text, `usc-26-2025::sec::s631::a-p2`: "If a taxpayer makes an election under this subsection, such election shall apply with respect to all timber which is owned by the taxpayer or which the taxpayer has a contract right to cut and shall be binding on the taxpayer for the taxable year for which the election is made and for all subsequent"
- Text, `cfr-26-2025::sec::s1.631-1::a-4`: "Such election shall apply with respect to all timber which the taxpayer has owned, or has had a contract right to cut, for a period of more than 1 year (6 months for taxable years beginning before 1977; 9 months for taxable years beginning in 1977) prior to when such timber is cut"
- Engine: section631aElection and revokesSection631a are stored per timber.account.<slug> fact (timber.ts:152–155), validated only per account (timberChecks.ts:142–151), and bound per copy (depletionBindings.ts:102–110) with no cross-account consistency check. A taxpayer with two timber accounts can set section631aElection: true on one account and false on another, printing contradictory Yes and No answers on line 18a across copies with no guard.
- Effect: no dollars (Form T does not compute section 631(a) gain or feed Form 4797; produces contradictory line 18a elections across Form T copies)
- Who meets this: rare
- Code: `engine/src/federal/t-timber/depletionBindings.ts:102`
- Note from the check: Verified in timber.ts:152-155, timberChecks.ts:142-151, and depletionBindings.ts:102-110: section631aElection is stored and checked per timber account with no cross-account consistency guard, allowing contradictory Yes/No elections across Form T copies contrary to IRC section 631(a).

## Class 2: two texts disagree and the engine follows one

**t-timber-F6** (high confidence). Part II line 3 quantity revision: IRC section 611(a) applies to subsequent taxable years while 26 CFR 1.611-3(e), Form T, and Pub. 225 apply it in the current year.

- Text, `usc-26-2025::sec::s611::a`: "In any case in which it is ascertained as a result of operations or of development work that the recoverable units are greater or less than the prior estimate thereof, then such prior estimate (but not the basis for depletion) shall be revised and the allowance under this section for subsequent"
- Text, `cfr-26-2025::sec::s1.611-3::e-p2`: "then the original estimate (but not the basis for depletion) shall be revised. The depletion unit shall be changed when such revision has been made. The annual charge to the depletion account with respect to the property shall be computed by using such revised unit for the taxable year for which the"
- Text, `irs-t-timber-face-2025::sec::face-part-ii::b01`: "3 Increase or decrease of quantity of timber required by way of correction"
- Engine: Follows Form T Part II, Pub. 225, and 26 CFR 1.611-3(e): depletionLines() includes inputs.correction in current-year line7a (line 113) before dividing line7b by line7a for line 8 and computing current-year depletion on line 10.
- Effect: With $10,000 opening basis, 100 MBF opening quantity revised upward by +100 MBF to 200 MBF in Year 1, and 20 MBF cut in Year 1, the engine (following 26 CFR 1.611-3(e) and Form T) computes Year 1 depletion on line 10 of $1,000 ($50/MBF × 20), whereas literal IRC section 611(a) ('for subsequent taxable years') gives $2,000 ($100/MBF × 20) — a $1,000 difference on Part II line 10.
- Who meets this: common
- Code: `engine/src/federal/t-timber/lines.ts:111`
- Note from the check: Verified in lines.ts:111-118 against IRC section 611(a) ('for subsequent taxable years') vs. 26 CFR 1.611-3(e), Form T Part II line 3, and Pub. 225 (current year); engine follows the regulation and form.

**t-timber-F7** (high confidence). Part II line 14 casualty loss when FMV decrease is less than standard depletion basis: Form T face vs Form T instructions and 26 CFR 1.165-7(b)(1).

- Text, `irs-t-timber-face-2025::sec::face-part-ii::b02`: "14 Allowable basis of loss plus any excess amount where decrease in FMV (before and after the casualty) exceeds the standard depletion amount, but not the block basis (see instructions)"
- Text, `irs-t-timber-inst-2025::sec::lines-1-through-6::b01`: "The casualty loss limitation is determined by the decrease in fair market value (FMV) of the Single Identifiable Property (block) before and after the casualty event, not to exceed the basis in the affected block."
- Text, `cfr-26-2025::sec::s1.165-7::b-1`: "the amount of loss to be taken into account for purposes of section 165(a) shall be the lesser of either— (i) The amount which is equal to the fair market value of the property immediately before the casualty reduced by the fair market value of the property immediately after the casualty; or"
- Engine: Follows the Form T line 14 instructions and 26 CFR 1.165-7(b)(1) (DECISIONS.md t-timber-4): when fmvDecrease is stated, line14() uses roundDollars(fmvDecrease) capped at remaining block basis, even when fmvDecrease is smaller than the standard depletion basis of the lost units (whereas the literal form face wording 'Allowable basis of loss plus any excess...' implies a floor at standard depletion basis).
- Effect: When 50 MBF of timber at $100/MBF ($5,000 standard depletion basis, $100,000 block basis) is lost and block FMV drops by $3,000, the engine (following instructions and 26 CFR 1.165-7(b)(1)) enters $3,000 on line 14 and $97,000 ending basis on line 16b, whereas the literal form face gives $5,000 on line 14 and $95,000 on line 16b ($2,000 basis difference; no 2025 Form 1040 tax change because Form T does not feed Form 4684).
- Who meets this: rare
- Code: `engine/src/federal/t-timber/lines.ts:87`
- Note from the check: Verified in lines.ts:87-94 (DECISIONS.md t-timber-4): Form T face wording implies a floor at standard depletion basis while Form T instructions and 26 CFR 1.165-7(b)(1) cap at the lesser of FMV decrease or block basis; engine follows the instructions and regulation.

**t-timber-F8** (high confidence). Part II line 18b section 631(a) revocation without IRS consent: Form T instructions vs Pub. 544 vs codified IRC 631(a) and 26 CFR 1.631-1(a)(3).

- Text, `irs-t-timber-inst-2025::sec::line-18b::b01`: "If you made a section 631(a) election for any tax year ending before October 23, 2004, you can revoke that election without the consent of the IRS for any tax year ending after October 22, 2004."
- Text, `irs-t-timber-inst-2025::sec::line-18b::b01`: "Unless this special rule applies, or the election was made for a tax year beginning before 1987, you can only revoke a section 631(a) election with IRS consent."
- Text, `irs-pub-544-2025::sec::subdivision-of-land::b03`: "If you previously elected to treat the cutting of timber as a sale or exchange, you may revoke this election without the consent of the IRS."
- Text, `usc-26-2025::sec::s631::a-p2`: "unless the Secretary, on showing of undue hardship, permits the taxpayer to revoke his election; such revocation, however, shall preclude any further elections under this subsection except with the consent of the Secretary."
- Engine: depletionBindings.ts prints the taxpayer's stated revokesSection631a boolean and revocationEffectiveDate on line 18b whenever line 18a is Yes, without tracking the original election year or requiring IRS consent (effectively permitting unrestricted revocation like Pub. 544; note also that the pre-October 23, 2004 and pre-1987 statutory transition provisions cited by Form T instructions are uncodified and absent from the library's IRC 631(a) text).
- Effect: no dollars on Form T itself; on Form 4797, a taxpayer who first elected section 631(a) in 2020 and revokes in 2025 without IRS consent on $50,000 of standing-timber appreciation is permitted to revoke under Pub. 544's unqualified text (shifting $50,000 from section 1231 capital gain to ordinary income upon log sale), whereas Form T instructions and IRC section 631(a) prohibit revocation without IRS consent.
- Who meets this: rare
- Code: `engine/src/federal/t-timber/depletionBindings.ts:105`
- Note from the check: Verified in corpus.db (Pub. 544 b03-b04) vs. Form T line 18b instructions and IRC 631(a)/26 CFR 1.631-1(a)(3): Pub. 544 omits the pre-Oct. 23, 2004 / pre-1987 cutoff and allows unqualified revocation without IRS consent (note: the pre-2004 and pre-1987 statutory transition exceptions themselves are uncodified provisions outside the law library).

**t-timber-F9** (high confidence). Part III section 631(b) outright timber sales: IRC 631(b) and Form T instructions include outright sales while outdated 26 CFR 1.631-2(a)(1) omits them.

- Text, `usc-26-2025::sec::s631::b`: "In the case of the disposal of timber held for more than 1 year before such disposal, by the owner thereof under any form or type of contract by virtue of which such owner either retains an economic interest in such timber or makes an outright sale of such timber, the difference between the amount"
- Text, `irs-t-timber-inst-2025::sec::part-iii::b01`: "Certain rules under section 631(b) allow the landowner to treat outright sales of timber as capital gain. The rules extending capital gains treatment to outright sales of timber are similar to certain disposals of timber under a contract with a retained economic interest."
- Text, `cfr-26-2025::sec::s1.631-2::a-1`: "If an owner disposes of timber held for more than 1 year (6 months for taxable years beginning before 1977; 9 months for taxable years beginning in 1977) before such disposal, under any form or type of contract whereby he retains an economic interest in such timber, the disposal shall be"
- Engine: Follows IRC section 631(b) and Form T instructions by recognizing section631bOutrightSale as a Form T filing trigger in filingTriggers() (resolveInfo.ts:26–28); gain characterization as section 1231 vs ordinary income occurs on Form 4797, which Form T does not feed (note also Form T instructions say 'capital gain' whereas IRC 631(b) and 1231 grant section 1231 treatment subject to section 1231(c) recapture).
- Effect: no dollars on Form T itself; on Form 4797, a timber dealer with $100,000 gain on an outright sale of timber held more than 1 year receives section 631(b)/1231 capital-gain treatment under IRC 631(b) and Form T instructions, whereas outdated 26 CFR 1.631-2(a)(1) omits outright sales (leaving $100,000 as ordinary income).
- Who meets this: common
- Code: `engine/src/federal/t-timber/resolveInfo.ts:26`
- Note from the check: Verified in resolveInfo.ts:26-28: post-2004 IRC section 631(b) and Form T instructions include outright timber sales while unamended 26 CFR 1.631-2(a)(1) omits them; engine follows the statute and instructions.

**t-timber-F10** (high confidence). Part III section 631(b) date of disposal for outright sales: IRC 631(b) limits advance-payment election to retained-economic-interest disposals while Form T instructions and Pubs. 544 and 225 extend it to outright sales.

- Text, `usc-26-2025::sec::s631::b`: "In the case of disposal of timber with a retained economic interest, the date of disposal of such timber shall be deemed to be the date such timber is cut, but if payment is made to the owner under the contract before such timber is cut the owner may elect to treat the date of such payment as the"
- Text, `irs-t-timber-inst-2025::sec::part-iii::b01`: "However, for outright sales, the date of disposal is not deemed to be the date timber is cut because the owner may elect to treat the payment date as the date of disposal."
- Text, `irs-pub-544-2025::sec::subdivision-of-land::b07`: "The date of disposal is the date the timber is cut. However, for outright sales by landowners or if you receive payment under the contract before the tim- ber is cut, you can elect to treat the date of payment as the date of disposal."
- Text, `cfr-26-2025::sec::s1.631-2::c`: "section 631(b) shall not apply to such payment irrespective of the date such timber is cut, since the timber was not held for more than six months prior to disposal."
- Engine: Part III line 3b simply prints the stated dateOfSale string (salesBindings.ts:51) without modeling any cutting-date vs payment-date disposal election or holding-period check (which belong to Form 4797). Note also that 26 CFR 1.631-2(c)(2) retains a stale 'six months' reference in a paragraph whose opening clause states '1 year'.
- Effect: no dollars on Form T itself; on Form 4797, if a landowner makes an outright sale at month 10 ($50,000 gain) and the buyer cuts the timber at month 14, IRC 631(b) fixes the disposal date at month 10 (short-term, outside section 631(b)), whereas Pubs. 544 and 225 imply the default disposal date is month 14 (long-term section 631(b)) unless the payment date is elected.
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/t-timber/salesBindings.ts:51`
- Note from the check: Verified: IRC section 631(b) restricts the deemed cutting-date rule and advance-payment election to retained-economic-interest disposals, whereas Form T instructions and Pubs. 544 and 225 extend the payment-date election to outright sales (and 26 CFR 1.631-2(c) retains a stale 'six months' reference).

**t-timber-F11** (high confidence). Part IV lines 4a–4b section 194 limits: post-2004 IRC 194 and Form T allow per-QTP expensing ($10,000/$5,000 MFS) and uncapped amortization while outdated 26 CFR 1.194-1 and 1.194-2 allow $0 expensing and cap amortization at $10,000 total.

- Text, `usc-26-2025::sec::s194::b-1`: "The aggregate amount of reforestation expenditures which may be taken into account under subparagraph (A) with respect to each qualified timber property for any taxable year shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return by a married"
- Text, `usc-26-2025::sec::s194::c-2`: "The term "amortizable basis" means that portion of the basis of the qualified timber property attributable to reforestation expenditures which have not been taken into account under subsection (b)."
- Text, `cfr-26-2025::sec::s1.194-1::a`: "Section 194 allows a taxpayer to elect to amortize over an 84-month period, up to $10,000 of reforestation expenditures (as defined in § 1.194-3(c)) incurred by the taxpayer in a taxable year in connection with qualified timber property"
- Text, `cfr-26-2025::sec::s1.194-2::b-2`: "The limit of $10,000 on amortizable reforestation expenditures applies to expenditures paid or incurred during a taxable year on all of the taxpayer's timber properties."
- Engine: Follows current IRC section 194 and Form T instructions: section194bLimit() and standSplit() apply a $10,000 ($5,000 MFS) immediate expensing cap separately to each qualified timber property on line 4a and allow uncapped 84-month amortization of remaining reforestation costs on line 4b. (Form T instructions also omit IRC 194(b)(1)(B)(iii)'s $0 expensing limit for trusts, which are out of scope for the engine's individual-return scope.)
- Effect: For an individual with two QTPs each incurring $15,000 ($30,000 total), the engine (following IRC 194 and Form T) puts $20,000 on line 4a (immediate deduction) and $10,000 on line 4b ($714 Year 1 amortization), whereas outdated 26 CFR 1.194-1(a) and 1.194-2(b)(1)–(2) allow $0 immediate expensing and cap amortizable basis at $10,000 total ($714 Year 1 deduction — a $20,000 Year 1 deduction difference).
- Who meets this: common
- Code: `engine/src/federal/t-timber/lines.ts:15`
- Note from the check: Verified in lines.ts:15-16,186-190: post-2004 IRC section 194 and Form T allow $10,000 ($5,000 MFS) per-QTP expensing and uncapped amortization while unamended 26 CFR 1.194-1(a) and 1.194-2(b)(2) allow $0 expensing and cap aggregate amortization at $10,000; engine follows current IRC 194.

**t-timber-F12** (high confidence). Part IV line 4b amortization without electing section 194(b): IRC 194(a) and Form T face allow independent amortization while Form T line 4a instructions require capitalizing all expenses.

- Text, `irs-t-timber-inst-2025::sec::line-4a::b01`: "If you do not elect to deduct reforestation expenses under section 194(b), all reforestation expenses will be capitalized in a deferred timber depletion account."
- Text, `irs-t-timber-face-2025::sec::face-part-iv::b01`: "b Amount to be amortized under IRC 194(a), including remaining reforestation expenditures not expensed under section 194(b)"
- Text, `usc-26-2025::sec::s194::a`: "In the case of any qualified timber property with respect to which the taxpayer has made (in accordance with regulations prescribed by the Secretary) an election under this subsection, the taxpayer shall be entitled to a deduction with respect to the amortization of the amortizable basis"
- Engine: Follows IRC section 194(a) and (b) as independent per-property elections (DECISIONS.md t-timber-3): standSplit() allows a property with elects194b: false and elects194a: true to amortize all its reforestation costs on line 4b, and puts $0 on both line 4a and line 4b when neither is elected.
- Effect: For a QTP with $10,000 of reforestation expenses electing section 194(a) amortization without section 194(b) expensing, the engine (following IRC 194(a)) puts $0 on line 4a and $10,000 on line 4b ($714 Year 1 amortization), whereas the literal line 4a instructions require capitalizing all $10,000 ($0 on line 4b and $0 Year 1 deduction). Conversely, if neither election is made, the engine puts $0 on line 4b rather than $10,000 under a literal reading of face line 4b.
- Who meets this: rare
- Code: `engine/src/federal/t-timber/lines.ts:186`
- Note from the check: Verified in lines.ts:186-190 (DECISIONS.md t-timber-3): IRC section 194(a)/(c)(2) and Form T face line 4b allow independent section 194(a) amortization without electing section 194(b), while Form T line 4a instructions require capitalizing all reforestation expenses if section 194(b) is not elected; engine follows IRC 194.

## Class 3: a text is unclear, in error, or not in the library

**t-timber-F13** (high confidence). Form T is silent on whether Part I line 4c and Part III line 4c value non-interest-bearing notes at face amount or discounted issue price under 26 CFR 1.1012-1(g)(1) and 1.1001-1(g)(1).

- Text, `irs-t-timber-face-2025::sec::face-part-i::b01`: "4 Amount paid: a In cash b In interest-bearing notes c In non-interest-bearing notes"
- Text, `irs-t-timber-face-2025::sec::face-part-iii::b01`: "4 Amount received: a In cash b In interest-bearing notes c In non-interest-bearing notes"
- Text, `cfr-26-2025::sec::s1.1012-1::g-1`: "if a debt instrument is issued in exchange for property, the cost of the property that is attributable to the debt instrument is the issue price of the debt instrument as determined under § 1.1273-2 or § 1.1274-2, whichever is applicable. If, however, the issue price of the debt instrument is determined under section 1273(b)(4), the cost of the property attributable to the debt instrument is its stated principal amount reduced by any unstated interest (as determined under section 483)."
- Text, `cfr-26-2025::sec::s1.1001-1::g-1`: "If a debt instrument is issued in exchange for property, the amount realized attributable to the debt instrument is the issue price of the debt instrument as determined under § 1.1273-2 or § 1.1274-2, whichever is applicable. If, however, the issue price of the debt instrument is determined under section 1273(b)(4), the amount realized attributable to the debt instrument is its stated principal amount reduced by any unstated interest (as determined under section 483)."
- Engine: acquisitions.ts:51 and sales.ts:49 accept a single stated dollar amount (nonInterestBearingNotes) with no term, payment schedule, or AFR inputs and add it undiscounted into Part I line 8 and Part III line 6.
- Effect: On a $100,000 5-year non-interest-bearing note with an $80,000 issue price under sections 1274/483, entering undiscounted face value overstates Part I line 8 basis (or Part III line 6 amount realized and line 8 profit) by $20,000 compared to 26 CFR 1.1012-1(g)(1) and 1.1001-1(g)(1).
- Who meets this: rare
- Code: `engine/src/federal/t-timber/acquisitions.ts:51`
- Note from the check: Verified in acquisitions.ts:51 and sales.ts:49: Form T face and instructions are silent on whether Part I/III line 4c non-interest-bearing notes enter at face value or discounted issue price under 26 CFR 1.1012-1(g)(1) and 1.1001-1(g)(1).

**t-timber-F14** (high confidence). Drafting error in 26 CFR 1.611-3(b)(2) adds dollar acquisition cost into the unit-count denominator for the Part II line 8 depletion rate.

- Text, `cfr-26-2025::sec::s1.611-3::b-2`: "by (ii) the total number of units of timber on hand in the given account at the beginning of the year plus the cost of the number of units of timber acquired during the year plus the number of units acquired during the year plus (or minus) the number of units required to be added (or deducted)"
- Text, `irs-t-timber-face-2025::sec::face-part-ii::b01`: "8 Unit rate returnable through depletion, or basis of sales or losses. Divide line 7, column (b), by line 7, column (a)"
- Engine: Ignores the garbled 'plus the cost of the number of units of timber acquired during the year' phrase in 26 CFR 1.611-3(b)(2) clause (ii) and follows Form T Part II and Pub. 225, dividing total basis (line 7b) by total timber units (line 7a) only.
- Effect: no dollars (following the intended unit-only denominator; literally adding dollar cost into the unit count would produce a dimensionally invalid rate)
- Who meets this: common
- Code: `engine/src/federal/t-timber/lines.ts:141`
- Note from the check: Verified directly in federal.db (26 CFR 1.611-3(b)(2)): literal drafting error adds dollar acquisition cost into the unit-count denominator; engine follows Form T and divides by units only.

**t-timber-F15** (high confidence). Form T face and instructions are silent on whether Part II line 14's block-basis cap applies before or after lines 10 and 12.

- Text, `irs-t-timber-face-2025::sec::face-part-ii::b02`: "14 Allowable basis of loss plus any excess amount where decrease in FMV (before and after the casualty) exceeds the standard depletion amount, but not the block basis (see instructions)"
- Text, `irs-t-timber-inst-2025::sec::lines-1-through-6::b01`: "The casualty loss limitation is determined by the decrease in fair market value (FMV) of the Single Identifiable Property (block) before and after the casualty event, not to exceed the basis in the affected block."
- Engine: depletionLines() caps line 14 at atLeast(0, line7b - line10 - line12) (lines.ts:93, 133), reducing block basis by current-year depletion (line 10) and sales basis (line 12) before capping the casualty loss so ending basis on line 16 column (b) cannot fall below zero.
- Effect: If a block has $100,000 basis on line 7b, $30,000 depletion on line 10, and an $85,000 casualty FMV decrease, the engine caps line 14 at $70,000 (leaving $0 on line 16b), whereas capping at line 7b ($100,000) would put $85,000 on line 14 and -$15,000 on line 16b ($15,000 difference on line 14; no 2025 Form 1040 tax change because Form T does not feed Form 4684).
- Who meets this: rare
- Code: `engine/src/federal/t-timber/lines.ts:133`
- Note from the check: Verified in lines.ts:93,133: Form T face and instructions are silent on whether Part II line 14's block-basis cap applies before or after lines 10 and 12; engine uses remaining basis (line 7b minus lines 10 and 12).

**t-timber-F16** (high confidence). Wrong cross-reference in Form T line 18a instructions describing Part II line 17 as quantity cut under section 631(a).

- Text, `irs-t-timber-inst-2025::sec::line-18a::b03`: "The scale of logs purchased during the year must be shown by species and quantity and excluded from the quantity shown as cut under section 631(a) in Part II, line 17."
- Text, `irs-t-timber-face-2025::sec::face-part-ii::b02`: "17 Quantity of cut timber that was sold as logs or other rough products"
- Engine: Follows the Form T face: maps cutSoldAsLogs to Part II line 17 (depletionBindings.ts:100) and quantityCut to Part II line 9, with no separate input for purchased logs (assuming stated cut and log-sale quantities already exclude purchased logs).
- Effect: no dollars (informational quantity field; purchased logs must be excluded from both line 9 cut timber and line 17 cut timber sold as logs)
- Who meets this: rare
- Code: `engine/src/federal/t-timber/depletionBindings.ts:100`
- Note from the check: Verified: Form T line 18a instructions erroneously refer to Part II line 17 ('Quantity of cut timber that was sold as logs') as quantity cut under section 631(a) (which is line 9); engine follows the form face.

**t-timber-F17** (high confidence). Holding-period boundary error in Form T line 18a instructions omits timber held for exactly 1 year.

- Text, `irs-t-timber-inst-2025::sec::line-18a::b03`: "Show the amount of timber owned, or held under a contract right to cut, for a period of more than 1 year. Show separately the quantity of timber cut that was held for less than 1 year."
- Text, `usc-26-2025::sec::s631::a`: "providing he has owned such timber or has held such contract right for a period of more than 1 year"
- Engine: Form T takes no holding-period input for cut timber (line 18a records only the election boolean; section 631(a) holding-period qualification is off-return recordkeeping and Form 4797).
- Effect: no dollars on Form T (timber held for exactly 1 year fails IRC 631(a)'s 'more than 1 year' requirement and belongs with the non-qualifying group)
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/t-timber/depletionBindings.ts:102`
- Note from the check: Verified: Form T line 18a instructions ask for timber held 'more than 1 year' and separately 'less than 1 year', omitting timber held for exactly 1 year.

**t-timber-F19** (medium confidence). No statutory or regulatory authority in IRC 194 or 26 CFR 1.194/1.611-3 supports the Form T instruction barring combination of a section 194(b) QTP with another depletion block.

- Text, `irs-t-timber-inst-2025::sec::line-4a::b02`: "Any qualified timber property subject to section 194(b) may not be combined with any other qualified timber property account (depletion block) for which depletion is allowed or for casualty losses (that is, lines 13 and 14 of Part II) or other purposes."
- Text, `irs-t-timber-inst-2025::sec::line-4a::b03`: "Each qualified timber property is required to have a unique stand identifier. Retain this information for your records."
- Engine: The engine does not track whether a Part II depletion block combines a prior section 194(b) QTP (and does not check standId uniqueness across timber.stand.* facts; see t-timber-F20). Neither IRC 194 nor 26 CFR 1.194-1 through 1.194-4 nor 26 CFR 1.611-3 states this block-combination prohibition.
- Effect: no dollars on Part IV (if enforced in a future casualty year, isolating a section 194(b) QTP from a larger depletion block would reduce the block-basis cap on Part II line 14)
- Who meets this: only with an input the engine lacks
- Code: `engine/src/federal/t-timber/reforestation.ts:78`
- Note from the check: Verified in federal.db: neither IRC section 194 nor 26 CFR 1.194-1 through 1.194-4 nor 26 CFR 1.611-3 states the Form T line 4a instruction prohibiting combination of a section 194(b) QTP with another depletion block.

## Class 4: a possible loophole

**t-timber-F20** (high confidence). Unchecked duplicate standId across timber.stand.* facts multiplies the $10,000 ($5,000 MFS) per-QTP section 194(b) cap.

- Text, `usc-26-2025::sec::s194::b-1`: "The aggregate amount of reforestation expenditures which may be taken into account under subparagraph (A) with respect to each qualified timber property for any taxable year shall not exceed— (i) except as provided in clause (ii) or (iii), $10,000, (ii) in the case of a separate return by a married"
- Text, `irs-t-timber-inst-2025::sec::line-4a::b03`: "Each qualified timber property is required to have a unique stand identifier. Retain this information for your records."
- Engine: reforestationLines() applies standSplit(..., limit) independently to each timber.stand.<slug> fact without checking that standId is unique across timber.stands or grouping activities by standId. Recording two timber.stand.* facts with the same standId grants each fact its own $10,000 ($5,000 MFS) section 194(b) cap.
- Effect: Recording $16,000 of reforestation expenses on one QTP (standId: 'Stand-A', held for investment, Single) as two separate timber.stand.* facts of $8,000 each produces $16,000 on Part IV line 4a and Schedule 1 line 24d instead of $10,000 — overstating the deduction by $6,000 (reducing federal tax by $2,100 in the 35% bracket).
- Who meets this: rare
- Code: `engine/src/federal/t-timber/reforestation.ts:78`
- Note from the check: Verified in reforestation.ts:78-94 and timberChecks.ts:213-224: engine does not enforce unique standId across timber.stand.* facts or aggregate activities by standId, allowing duplicate standId facts to multiply the $10,000 ($5,000 MFS) per-QTP section 194(b) cap on Part IV line 4a and Schedule 1 line 24d.

**t-timber-F21** (high confidence). Unchecked occasionalSale flag exempts Form T filing even when 3 or more section 631(b) outright sales occur in the same tax year.

- Text, `irs-t-timber-inst-2025::sec::who-must-file::b01`: "You are not required to file Form T if you only have an occasional sale of timber (one or two sales every 3 or 4 years). However, you must maintain adequate records of these transactions and other timber-related activities during the year"
- Engine: filingTriggers() at resolveInfo.ts:26–28 skips every section 631(b) outright sale whose stated occasionalSale boolean is true, without checking whether timber.sales already contains 3 or more section 631(b) outright sales in 2025 (which necessarily exceeds 'one or two sales every 3 or 4 years').
- Effect: no dollars (a taxpayer with 3 or more section 631(b) outright sales in 2025 who sets occasionalSale: true on each avoids filing Form T)
- Who meets this: rare
- Code: `engine/src/federal/t-timber/resolveInfo.ts:26`
- Note from the check: Verified in resolveInfo.ts:26-28: filingTriggers() blindly skips every section 631(b) outright sale with occasionalSale: true even when 3 or more outright sales occur in 2025 alone, contradicting 'one or two sales every 3 or 4 years' and avoiding Form T filing.

## Candidates the check rejected

- **t-timber-F18**: Form T Part IV is silent on whether lines 2 and 3 sum acres across activities on the same stand or deduplicate them. Rejected: Printing/informational only with no dollar, tax, or election impact: Part IV lines 2 and 3 acre totals feed no calculation anywhere on Form T or Form 1040, and summing column (c) is the standard reading of a 'Total' line.
