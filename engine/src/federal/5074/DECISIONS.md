# Form 5074 — decisions

Each row is a rule the author decided because the official texts did not settle it. `npm run decisions` copies these rows to `docs/rule-decisions.md`.

| # | Date | Form | Question | Text A | Text B | Decision | Dollars | Where | What the statute says (26 U.S.C.) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5074-1 | 2026-11-28 | Form 5074 | Form 5074 files only when enough income comes from Guam or the CNMI. Is the $5,000 test made for the two territories together, or for each one on its own? | The form's instructions: "At least $5,000 of the gross income on your return is from either Guam or CNMI sources" (irs-5074-form-2025::sec::future-developments::b01). It can be read as the two together. | Pub. 570 (not in the corpus): Guam, "gross income of $5,000 or more from Guam sources"; the CNMI's section says the same of CNMI sources. | Text B: each territory on its own. | Yes: $4,000 from Guam and $4,000 from the CNMI files no form; read together, it would. The form allocates and changes no tax on Form 1040. | `federal/5074/resolveInfo.ts` | 26 CFR 301.7654-1(a)(2)(ii) (cfr-26-2025::sec::s301.7654-1::a-2): supports. It sets the test for gross income from one jurisdiction, Guam. |
