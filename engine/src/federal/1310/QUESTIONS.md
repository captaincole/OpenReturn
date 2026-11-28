# Form 1310 — open questions

Form 1310 has no amounts. No doubt below changes a dollar on the return.

## Who files

- A personal representative on the original return. Who Must File: do not file when the original return "has the court certificate showing your appointment attached" (`irs-1310-form-2025::sec::who-must-file::b01`). The form does not say what a representative files without the certificate. Line B is only for Form 1040-X or Form 843 (`line-b::b01`), and line C needs "not a court-appointed or certified personal representative" (`line-c::b01`). Default: the representative attaches the certificate, as the 1040 instructions require (`irs-1040-inst-2025::sec::deposit-refund-into-multiple::b03`), so no Form 1310. Dollars: none.
- A personal representative. Form 1310 means the executor or administrator "as appointed or certified by the court" (`personal-representative::b01`). The 1040 instructions use the word for "anyone who is in charge of the deceased taxpayer's property" (`death-of-a-taxpayer::b01`). Default: the form's own meaning. A person in charge of the property with no court appointment states `other_person` and files line C. Dollars: none.
- A surviving spouse not on a joint return (for example, the decedent's separate return). Line C: "not a surviving spouse requesting reissuance" and no representative (`line-c::b01`); Pub. 559 item 5c says the same (`irs-pub-559-2025::sec::filing-reminders::b03`). Default: line C. Dollars: none.
- Line A is filed later, with the voided joint-name check (`line-a::b01`). The engine prints it with the return when the surviving spouse states that the check came. It files only with a refund on line 35a, the refund the check paid. Dollars: none.
- Line B claims on Form 1040-X or Form 843, which the engine does not prepare. Its box keeps the form on the return whatever line 35a says, because the refund it claims is on that other form. Dollars: none.
- Line C on an amended return: the fact has no field for it, and the form files only with a refund on line 35a. Dollars: none.
- Both spouses died: one form for each (`specific-instructions::b01`). The engine checks the refund gate on the first copy only. A return where one copy is line B and the other line C is not modeled (both are claims on one joint return). Dollars: none.

## Header

- The tax year. The engine prepares calendar-year returns, and the final return is for the year of death (`irs-pub-559-2025::sec::final-income-tax-return-for::b01`). Default: "Calendar year 2025"; the other-tax-year spaces stay blank. Dollars: none.
- A surviving spouse who states no claimant block: the name, SSN and home address of the other person on the return. Default reading; the form does not say. Dollars: none.
- A foreign address: "city, province or state, and country. Follow the country's practice for entering the postal code" (`foreign-address::b01`). Default: the claimant states the city with its postal code where the country writes it; the engine adds the province or state and the country. Dollars: none.
- The date of death is printed as stated. The engine does not check that it is in 2025 or in 2026 before filing. Dollars: none.

## Part II

- A line C claimant who answers Yes to line 2a or 2b: "the personal representative must file for the refund" (`face-part-ii::b01`). Default: the engine prints the answers; Cade should point the user to the representative. Dollars: none.
- Line 3 No: "a refund cannot be made until you submit a court certificate ... or other evidence" (`face-part-ii::b01`). Default: printed as answered. Dollars: none.
- Line 2b when line 2a is Yes: both boxes blank. The form asks it only after a No.
- Line C when a court appointed a representative who is not the claimant. The face says "C Person, other than A or B, claiming refund for the decedent's estate" (`face-part-i::b01`). The instructions say line C is for a claimant when "there is not a court-appointed or certified personal representative" (`line-c::b01`). Part II line 2a asks whether a court appointed one, so the form expects a Yes there. Default: line C, with 2a Yes. The blind fill chose the same. Dollars: none.

## Form 1040

- The "Deceased" box and dates (`irs-1040-inst-2025::sec::death-of-a-taxpayer::b01`, `b02`) now read the date of death facts. The spouse's date prints only on a joint return.
- Not done: "Filing as surviving spouse" in the signature area (`death-of-a-taxpayer::b02`), and the personal representative's name and address in the address field when no joint return is filed (`irs-pub-559-2025::sec::name-address-and-signature::b01`). Both are Form 1040's signing and address rules, not Form 1310's.

## Blind fill

A blind preparer filled 14 cases from the blank form and its instructions only (2026-11-28). All 182 boxes matched the engine: no difference, not even blank against 0. The preparer's seven doubts change no dollars; each is a default above.

## Second opinions

- PolicyEngine-US 2.154.4 (commit 8769cc7): no Form 1310 and no claim of a decedent's refund. Its only decedent rules are the estate tax and income in respect of a decedent. Nothing to compare.
- IRS Direct File (commit e365f9f): no Form 1310. It supports a deceased taxpayer only as the spouse on a joint return filed by the surviving spouse (`/inScopeDeceasedSpouse` in `filers.xml`: filing status married filing jointly and widowed in the tax year). That is the case the instructions exempt from Form 1310 (`who-must-file::b01`), and the engine files no form for it either. No disagreement.

## Confidence

| Field group                        | Confidence                                                            |
| ---------------------------------- | --------------------------------------------------------------------- |
| Who files, Part I lines A, B, C    | stated rule (the instructions' examples: line C, Mr. Green, E. Green) |
| Part II lines 1 to 3               | stated rule (the line C example)                                      |
| Decedent name, SSN, date of death  | stated rule                                                           |
| Claimant name, SSN, address        | stated rule; the surviving spouse default is own reading              |
| Tax year spaces                    | own reading                                                           |
| Phone                              | stated rule (optional)                                                |
| Form 1040 "Deceased" box and dates | stated rule                                                           |
