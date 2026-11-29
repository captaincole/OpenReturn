# Form 8925: open questions

Each place where the form and its instructions do not settle a rule. Short answers; a person decides. The form and its instructions (Rev. September 2017) are one document, `irs-8925-form-2025`. They publish no example with numbers. The law library was not installed when these rules were written, so no statute text was read.

## 1. The effect on the return: death benefits are not computed

- Source: "If you're the policyholder of an employer-owned life insurance contract, you must include in income any life insurance proceeds received that are more than the premiums and any other amounts you paid on the policy." The full amount is excluded when notice and consent were given before the policy was issued and an exception applies (the insured was an employee within 12 months before death, a director or highly compensated employee when the contract was issued, or the proceeds go to the employee's family or beneficiary) (irs-pub-525-2025::sec::life-insurance-proceeds::b04). The form points to sections 101(j) and 6039I (irs-8925-form-2025::sec::general-instructions::b01).
- Default: the engine does not compute this income. No fact holds a death benefit, and Form 8925 sends no amount to another form. A return with such proceeds needs a preparer for that income.
- Changes dollars: yes, for a policyholder who received a death benefit. The engine makes no claim about it: Form 8925 reports counts only.

## 2. The spouse as the policyholder on a joint return

- Source: the face has "Name of policyholder, if different from above" and "Identifying number, if different from above" (irs-8925-form-2025::sec::face-page-1::b01). "The identifying number of an individual is a social security number" (identifying-number::b01).
- Default: a joint return's names line names both spouses, and the number line holds the taxpayer's SSN. When the spouse owns the contracts, the engine prints the spouse's name and SSN on the policyholder lines. When the taxpayer owns them, those lines are blank.
- Why a doubt: the spouse is already in "Name(s) shown on return". The text does not say whether the spouse is "different from above".
- Changes dollars: no.

## 3. One copy per policyholder, and more than one copy

- Source: line 1 is "the number of employees the policyholder had at the end of the tax year" (face-page-1::b01). "Attach Form 8925 to the policyholder's income tax return" (when-to-file::b01).
- Default: one Form 8925 for each policyholder on the return: the taxpayer, and the spouse on a joint return. Each fact is one copy. Two facts for the same policyholder make lines 1 to 4b unsupported: the engine does not add two sets of answers into one form.
- Why a doubt: the text does not say whether a sole proprietor with two businesses files one form or one per business. "Type of business" has room for one activity (type-of-business::b01). The engine has no cap on the number of copies.
- Changes dollars: no.

## 4. Line 4a when line 2 is 0

- Source: "Does the policyholder have a valid consent for each employee included on line 2?" (face-page-1::b01).
- Default: with no employee on line 2 (for example, every insured person left the business during the year), line 4a is "Yes", and line 4b is blank. The question has no employee to fail.
- Changes dollars: no.

## 5. Line 4a and line 4b come from one answer

- Source: line 4b: "If 'No,' enter the number of employees included on line 2 for whom the policyholder does not have a valid consent" (face-page-1::b01).
- Default: the fact states only the count of employees without a valid consent. A count of 0 is "Yes"; more than 0 is "No" with that count on line 4b. So the two lines cannot disagree. Whether a consent is valid is the taxpayer's answer (line-4a::b01 gives the rules).
- Changes dollars: no.

## 6. Answers that break the form

- Source: line 2 counts "employees included on line 1"; line 4b counts "employees included on line 2" (face-page-1::b01).
- Default: line 2 above line 1, line 4b above line 2, a count that is not a whole number of 0 or more, or a negative amount on line 3 makes lines 1 to 4b unsupported, with the reason. The header still prints.
- Changes dollars: no.

## 7. Line 3 rounding

- Source: line 3 is "the total amount of employer-owned life insurance in force" (face-page-1::b01). The form does not say whether it takes whole dollars.
- Default: the stated amount, rounded to the nearest dollar (the Form 1040 rule, `money.ts`). The face amounts of policies are whole dollars in practice.
- Changes dollars: no (no tax depends on it).

## 8. Which contracts count

- Source: contracts issued after August 17, 2006 count. A contract from a section 1035 exchange for a contract issued before August 18, 2006 does not, unless a material increase in the death benefit or another material change makes it a new contract. For master contracts, added covered lives are a new contract only for those lives (form-8925-rev-9-2017-page-2::b01).
- Default: the fact holds the counts after these rules. The engine does not check contract dates: Cade asks for the counts, and the taxpayer's records support them (when-to-file::b01).
- Changes dollars: no.

## 9. The identifying number's value type

- Source: "The identifying number of an individual is a social security number. For all other taxpayers, it is an employer identification number" (identifying-number::b01).
- Default: the catalog types the top identifying number as an SSN. The engine fills only Form 1040, whose filer is an individual, so an SSN is right there, and the catalog is not changed. The policyholder's number line is plain text; the engine prints the spouse's SSN there.
- Not modeled: a single-member LLC that owns the contracts under its own name and EIN. For income tax, the owner is the policyholder, and the engine prints the owner. Its name and EIN are not printed.
- Changes dollars: no.

## 10. Related persons

- Source: "A related person is considered a policyholder if that person is (a) related to the policyholder ... under sections 267(b) or 707(b)(1), or (b) engaged in a trade or business under common control with the policyholder" (general-instructions::b02).
- Default: a related person files a Form 8925 with its own return. The engine counts only the policyholders stated on this return.
- Changes dollars: no.

## 11. A consent given before a material change to the contract

- Source: "any material increase in the death benefit or other material change to the contract will cause it to be treated as a new contract" (form-8925-rev-9-2017-page-2::b01). "The written consent is not valid unless the related employer-owned life insurance contract is issued ... within a year after the consent was executed" (line-4a::b01).
- Default: the fact states the count without a valid consent, so the taxpayer decides. The text does not say whether the new contract needs a new consent; it points to Notice 2009-48, Q&A-14, which the corpus does not hold.
- Found by: the blind fill (a 2003 contract exchanged and increased in 2020, with the consent stated valid).
- Changes dollars: no on this form (lines 4a and 4b only). It can change whether a later death benefit is income (question 1).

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

## Proposals for a discussion

- A death benefit of an employer-owned contract. A fact per benefit received (the insured, the amount, the premiums and other amounts paid, whether notice and consent were given before issue, and which exception applies) could figure the taxable part (irs-pub-525-2025::sec::life-insurance-proceeds::b04). Where it goes on the return (Schedule C other income for a sole proprietor, or Form 1040 line 8) needs a person's decision, because it adds a route from a new fact to another form.
