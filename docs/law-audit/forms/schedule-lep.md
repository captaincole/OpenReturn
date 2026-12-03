# Schedule LEP — Law Audit Findings

Back to [findings index](../findings.md) | [tracking](../tracking.md)

- **Form folder:** `schedule-lep`
- **Audit date:** 2026-12-02
- **Kept findings:** 0 Class 1 / 0 Class 2 / 1 Class 3 / 0 Class 4 (1 total)
- **Worked examples in the instructions:** 0

## Class 3: a text is unclear, in error, or not in the library

**schedule-lep-F1** (high confidence). Instructions restrict filing to taxpayers with limited English proficiency without defining or testing that criterion.

- Text, `irs-1040slep-form-2025::sec::who-can-file::b01`: "Schedule LEP is not mandatory but can be filed with a tax return by taxpayers with limited English proficiency to indicate their language of preference for IRS-issued written communications or change their language of preference."
- Text, `irs-1040slep-form-2025::sec::purpose-of-form::b01`: "The Schedule LEP should only be filed to request written communications from the IRS in an alternative language, or when you have changed to an alternative language and want to convert back to English."
- Engine: resolveScheduleLepInfo triggers Schedule LEP whenever any eligible person on the return has a recorded language preference fact (or an explicit must-file decision), without collecting or verifying limited-English-proficiency status.
- Effect: no dollars
- Who meets this: common (any filer recording a language preference request)
- Code: `engine/src/federal/schedule-lep/resolveInfo.ts:34`
- Note from the check: Verified in engine/src/federal/schedule-lep/resolveInfo.ts:34-58, engine/src/facts/kinds/languagePreference.ts:50-53, and engine/src/federal/schedule-lep/QUESTIONS.md item 6: the instructions restrict Schedule LEP to 'taxpayers with limited English proficiency' without defining or testing that criterion (and any non-IRC authority is outside the Title 26 library), so the engine accepts any recorded language preference request. Distinct from 9000-F2 (Form 9000 print disability eligibility).

## Candidates the check rejected

None.
