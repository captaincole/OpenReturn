# Schedule LEP: open questions

Schedule LEP has no amounts. No question below changes a dollar amount. The form and its instructions are one document, `irs-1040slep-form-2025` (Rev. December 2024). No published example exists.

## Doubts

1. **The name on a joint return.** The face asks for the "Name of person making request (as shown on tax return)" (`irs-1040slep-form-2025::sec::face-page-1::b01`). The instructions say "Enter the name exactly as it appears on your tax return" (`how-to-file::b01`). A joint return shows both names. Default: the requesting person's own first and last name, spelled as on Form 1040. Reason: the field names one person, and the SSN rule names "only ... the spouse making the request" (`social-security-number-ssn::b01`). No dollars.

2. **No middle initial.** Form 1040 prints "First name and middle initial". The engine has no middle-initial fact on Form 1040 (the first name fills that field). Default: first and last name only, the same as Form 1040. No dollars.

3. **A spouse who cancels on a joint return.** The joint-return rule names "each spouse who prefers an alternative language" (`joint-return::b01`). It does not name a spouse who goes back to English. The purpose says the form is also filed "when you have changed to an alternative language and want to convert back to English" (`purpose-of-form::b01`). Default: each spouse who asks for a change, a cancellation included, files a copy of their own. No dollars.

4. **A spouse's request on another return.** The instructions speak only of a joint return. Default: on a separate or single return, a spouse's request is not on this return (the spouse files with their own return). No dollars.

5. **A request already on file.** "Your selection will be effective for future written communications ... until the selection is changed or cancelled" (`line-1::b01`). Default: the fact records only a change asked on this return. A choice made on an earlier return needs no new form, and Cade does not record it. No dollars.

6. **Limited English proficiency.** "Who Can File" names "taxpayers with limited English proficiency" (`who-can-file::b01`). Nothing on the form states or tests it. Default: the engine does not test it; a stated request files the form. No dollars.

7. **A language not on the list.** The form lists 20 languages. A request for another language cannot be made on it. Default: a fact whose choice is not on the list is not a request; the form lists the fact again in its missing inputs, so Cade corrects it. No dollars.

8. **Paper and e-file.** "If you e-file Schedule LEP with your tax return, don't file the paper version" (`how-to-file::b01`). The engine fills the paper form only. No dollars.

## Second opinions

- **Blind fill (2026-11-28).** A preparer filled 14 cases from the form and its instructions only. Every count, code and SSN matched the engine. The preparer's doubts are doubts 3, 4, 5 and 7 above; none changes a dollar amount.
- **PolicyEngine-US 2.154.4 (commit 8769cc75bc).** It has no variable or parameter for a language preference or Schedule LEP. Nothing to compare.
- **IRS Direct File (commit e365f9f).** It models Schedule LEP (`refundPrefs.xml` facts `/wantsCustomLanguage` and `/languagePreference`; `pdf/2024/SCHEDULE_LEP/en/configuration.yml`). Its 21 choices are in the same order as ours, and its "english" choice checks the 000 box, as our cancel does. One difference: it files one copy per return, with the primary filer's name and SSN only. The instructions say to file "for each spouse who prefers an alternative language" (`joint-return::b01`). The engine follows the instructions: a scope limit of Direct File, not a bug on either side. No change.

## Confidence

| Field group                                                         | Confidence                     |
| ------------------------------------------------------------------- | ------------------------------ |
| Who files (a stated request; one copy per spouse on a joint return) | stated rule                    |
| Header: name                                                        | own reading (doubt 1)          |
| Header: SSN                                                         | stated rule                    |
| Line 1: the 21 boxes, one checked                                   | stated rule (the face's codes) |

No field is unsupported.
