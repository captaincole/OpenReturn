# Form 8925: open questions

Each place where the form and its instructions do not settle a rule. Short answers; a person decides. The form and its instructions (Rev. September 2017) are one document, `irs-8925-form-2025`. They publish no example with numbers. The law library was not installed when these rules were written or reviewed, so no statute text was read. The questions keep their numbers (the code cites them); they are sorted under three headings.

## Two texts conflict

None. No two official texts point different ways on this form, so `DECISIONS.md` has no row. Every item below is a doubt with no conflicting text, or work left for later.

## Should we do this now

### 1. The effect on the return: death benefits are not computed

- Source: "If you're the policyholder of an employer-owned life insurance contract, you must include in income any life insurance proceeds received that are more than the premiums and any other amounts you paid on the policy." The full amount is excluded when notice and consent were given before the policy was issued and an exception applies (the insured was an employee within 12 months before death, a director or highly compensated employee when the contract was issued, or the proceeds go to the employee's family or beneficiary) (irs-pub-525-2025::sec::life-insurance-proceeds::b04). The form points to sections 101(j) and 6039I (irs-8925-form-2025::sec::general-instructions::b01).
- Default: the engine does not compute this income. No fact holds a death benefit, and Form 8925 sends no amount to another form. A return with such proceeds needs a preparer for that income.
- Changes dollars: yes, for a policyholder who received a death benefit. The engine makes no claim about it: Form 8925 reports counts only.
- Now? No. It needs a new fact and a route to another form (see "Pattern change" below).

### 2. The spouse as the policyholder on a joint return

- Source: the face has "Name of policyholder, if different from above" and "Identifying number, if different from above" (irs-8925-form-2025::sec::face-page-1::b01). "The identifying number of an individual is a social security number" (identifying-number::b01).
- Default: a joint return's names line names both spouses, and the number line holds the taxpayer's SSN. When the spouse owns the contracts, the engine prints the spouse's name and SSN on the policyholder lines. When the taxpayer owns them, those lines are blank.
- Why a doubt: the spouse is already in "Name(s) shown on return". The text does not say whether the spouse is "different from above".
- Changes dollars: no. Now? Done as described; a person may change the default.

### 3. One copy per policyholder, and more than one copy

- Source: line 1 is "the number of employees the policyholder had at the end of the tax year" (face-page-1::b01). "Attach Form 8925 to the policyholder's income tax return" (when-to-file::b01).
- Default: one Form 8925 for each policyholder on the return: the taxpayer, and the spouse on a joint return. Each fact is one copy (the `copies` entry in `spec.ts`). Two facts for the same policyholder make lines 1 to 4b unsupported: the engine does not add two sets of answers into one form.
- Why a doubt: the IRS list of forms for an individual return allows up to 8 Forms 8925 per return (`engine/scripts/formLists/federal-2025.json`), but the instructions do not say what makes more than one beyond the policyholder. A sole proprietor with two businesses may file one form per business: "Type of business" has room for one activity (type-of-business::b01). The engine has no cap on the number of copies.
- Changes dollars: no. Now? No: the text does not say whether two businesses of one owner are one form or two, so that case stays unsupported with its reason.

### 4. Line 4a when line 2 is 0

- Source: "Does the policyholder have a valid consent for each employee included on line 2?" (face-page-1::b01).
- Default: with no employee on line 2 (for example, every insured person left the business during the year), line 4a is "Yes", and line 4b is blank. The question has no employee to fail.
- Changes dollars: no. Now? Done.

### 5. Line 4a and line 4b come from one answer

- Source: line 4b: "If 'No,' enter the number of employees included on line 2 for whom the policyholder does not have a valid consent" (face-page-1::b01).
- Default: the fact states only the count of employees without a valid consent. A count of 0 is "Yes"; more than 0 is "No" with that count on line 4b. So the two lines cannot disagree. Whether a consent is valid is the taxpayer's answer (line-4a::b01 gives the rules).
- Changes dollars: no. Now? Done.

### 6. Answers that break the form

- Source: line 2 counts "employees included on line 1"; line 4b counts "employees included on line 2" (face-page-1::b01).
- Default: line 2 above line 1, line 4b above line 2, a count that is not a whole number of 0 or more, or a negative amount on line 3 makes lines 1 to 4b unsupported, with the reason. The header still prints.
- Changes dollars: no. Now? Done.

### 7. Line 3 rounding

- Source: line 3 is "the total amount of employer-owned life insurance in force" (face-page-1::b01). The form does not say whether it takes whole dollars.
- Default: the stated amount, rounded to the nearest dollar (the Form 1040 rule, `money.ts`). The face amounts of policies are whole dollars in practice.
- Changes dollars: no (no tax depends on it). Now? Done.

### 8. Which contracts count

- Source: contracts issued after August 17, 2006 count. A contract from a section 1035 exchange for a contract issued before August 18, 2006 does not, unless a material increase in the death benefit or another material change makes it a new contract. For master contracts, added covered lives are a new contract only for those lives (form-8925-rev-9-2017-page-2::b01).
- Default: the fact holds the counts after these rules. The engine does not check contract dates: Cade asks for the counts, and the taxpayer's records support them (when-to-file::b01).
- Changes dollars: no. Now? No: a check of contract dates needs a fact per contract, and the form prints only totals.

### 9. The identifying number's value type

- Source: "The identifying number of an individual is a social security number. For all other taxpayers, it is an employer identification number" (identifying-number::b01).
- Default: the catalog types the top identifying number as an SSN. The engine fills only Form 1040, whose filer is an individual, so an SSN is right there, and the catalog is not changed. The policyholder's number line is plain text; the engine prints the spouse's SSN there.
- Not modeled: a single-member LLC that owns the contracts under its own name and EIN. For income tax, the owner is the policyholder, and the engine prints the owner. Its name and EIN are not printed.
- Changes dollars: no. Now? No: on an individual return the SSN type is right, and the catalog skill changes a value type only by a rebuild.

### 10. Related persons

- Source: "A related person is considered a policyholder if that person is (a) related to the policyholder ... under sections 267(b) or 707(b)(1), or (b) engaged in a trade or business under common control with the policyholder" (general-instructions::b02).
- Default: a related person files a Form 8925 with its own return. The engine counts only the policyholders stated on this return.
- Changes dollars: no. Now? No: a related person's return is not this return.

### 11. A consent given before a material change to the contract

- Source: "any material increase in the death benefit or other material change to the contract will cause it to be treated as a new contract" (form-8925-rev-9-2017-page-2::b01). "The written consent is not valid unless the related employer-owned life insurance contract is issued ... within a year after the consent was executed" (line-4a::b01).
- Default: the fact states the count without a valid consent, so the taxpayer decides. The text does not say whether the new contract needs a new consent; it points to Notice 2009-48, Q&A-14, which the corpus does not hold.
- Found by: the blind fill (a 2003 contract exchanged and increased in 2020, with the consent stated valid).
- Changes dollars: no on this form (lines 4a and 4b only). It can change whether a later death benefit is income (question 1). Now? No: the notice is not in the corpus.

### 12. The premiums on these contracts are not a business expense

- Source: "For contracts issued after June 8, 1997, you generally can't deduct the premiums on any life insurance policy, endowment contract, or annuity contract if you are directly or indirectly a beneficiary" (irs-pub-334-2025::sec::employees-pay::b05). Schedule C line 15 takes "premiums paid for business insurance" (irs-1040sc-inst-2025::sec::line-15::b01).
- Default: the business fact's insurance expense is a stated amount. The engine does not check that it leaves out the premiums of the contracts on Form 8925; Cade must ask for the insurance total without them. The tenobia scenario's $18,000 of insurance is other business insurance.
- Changes dollars: yes, when a taxpayer includes the premiums. Now? No: the business fact holds one insurance total, and splitting it changes another form's fact.

## Pattern change

### Proposals for a discussion

- A death benefit of an employer-owned contract (question 1). Before: no fact holds a death benefit, and the engine computes no income from it. After: a fact per benefit received (the insured, the amount, the premiums and other amounts paid, whether notice and consent were given before issue, and which exception applies) would figure the taxable part (irs-pub-525-2025::sec::life-insurance-proceeds::b04); where it goes on the return (Schedule C other income for a sole proprietor, or Form 1040 line 8) needs a person's decision, because it adds a route from a new fact to another form.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc75bc, 2026-11-28): no variable or parameter for Form 8925, employer-owned life insurance or section 101(j). Not modeled, so nothing compared.
- The repository names no other reference implementation for this form. Nothing else compared.
- The blind fill (14 cases, from the blank form and its instructions only) matched the engine on every line.

## Confidence

| Field group | Confidence |
| --- | --- |
| Name(s) shown on return, identifying number | stated rule (identifying-number::b01) |
| Name and number of the policyholder, if different | own reading (question 2) |
| Type of business | stated rule (type-of-business::b01) |
| Lines 1, 2, 3 | stated answers; own reading of the checks (questions 6, 7) |
| Line 4a, 4b | stated rule from one answer (question 5); own reading for line 2 of 0 (question 4) |
| Who files, copies | stated rule (form-8925-rev-9-2017-page-2::b01); own reading for copies (question 3) |
| Death benefit income | unsupported: not computed (question 1) |
