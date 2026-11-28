# natael — an EOR owner claims a supplier's elected 45Q credit (synthetic)

Natael Brennock is single and lives in Gillette, Wyoming. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 8933, its schedules and their instructions, then locked (`verification: "unverified"`). The return is federal only: Wyoming has no income tax.

Natael's single-member LLC (Schedule C) owns and operates the North Brennock Unit, a small enhanced oil recovery (EOR) project:

- An ethanol plant supplied 5,100 tons of qualified carbon dioxide, and he stored 5,000 of them. Its capture equipment was placed in service in 2021.
- The plant elected under section 45Q(f)(3)(B) to let him claim the credit for 2,000 of those tons, and gave him its Schedule E. He claims it on Form 8933 line 7 (the claimant copy, with no Part I).
- In 2025, 6,200 tons leaked that will reach the atmosphere, more than the 5,000 stored. The 1,200 tons over are recaptured from 2024 (Schedule D), at the rate of his 2024 elected credit, which he states. Form 4255 line 2a takes the recapture.

He is also a general partner in Bighorn Carbon Partners LP. Its Schedule K-1 (Form 1065) reports only box 15 code AW, $4,000. It goes on a separate Form 8933 (line 8).

Forms that file: Form 1040, Schedules 1, 2, 3, C, E and SE, Forms 3800, 4255, 6251, 8933, 8959 and 8995-A, and Schedules A, C, D and E (Form 8933). The golden PDF and `expected.ts` hold the first copy of Form 8933, the claimant copy. The K-1 copy is checked by `tests/unit/federal/8933/schedules.test.ts`.

Simplifications: the election, certification and recapture facts are stated answers from the supplier's Schedule E copy and his project's records, which no information return holds. The rates of earlier years (Schedule D column (e)) are made-up stated amounts. The K-1 has no income boxes. The LLC pays no wages, so its QBI deduction is limited.

Documents: `docs/01-schedule-k1-bighorn-carbon-partners.pdf` (made by `generate-docs.ts`).

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| Schedule E (the plant's) box 15b, 17d | equipment placed in service 2018 to 2022, EOR; no line 16 election | $32.54 |
| Schedule E lines 6 to 8 | 2,000 × 32.54; 5,000 − 2,000; 3,000 × 32.54 | 65,080; 3,000; 97,620 |
| 8933 Part II lines 3, 5 | the claimant injects; another taxpayer elected | checked |
| 8933 line 7a | the plant's EIN, 2,000 tons, $32.54, 65,080 | as printed |
| lines 7d, 7f, 9 | one election | 65,080 |
| Schedule A lines 15, 16 | 5,100 + 300; 5,000 + 300 | 5,400; 5,300 |
| Schedule A line 17 | the plant elected to allow him the credit | checked |
| Schedule C line 15 | Yes to line 10, No to line 12: ISO 27916 | checked |
| Schedule D Part II line 5 | 6,200 − 5,000 | 1,200 |
| line 9 column (c) | LIFO: all from 2024 (4,000 stored) | 1,200; 0; 0 |
| line 9E | 1,200 − 1,200 (rule-decisions A149) | 0 |
| Part III row 8A (g) | 1,200 elected tons × $32.04 | 38,448 |
| line 8E; 8933 line 10 | the owner's recapture | 38,448 |
| Form 4255 line 2a (h) | Form 8933 line 10 (irs-8933-inst-2025::sec::line-10::b01) | 38,448 |
| Schedule 2 line 1y; Form 1040 line 17 | Form 4255's total | 38,448 |
| Form 3800 line 1x (e) | 65,080 + the K-1's 4,000 | 69,080 |
| Form 1040 line 16 | 2025 single rate schedule on 318,645 | 81,073 |
| Form 3800 line 38 | 119,521 − the tentative minimum tax 64,181 | 55,340 |
| Form 1040 line 22 | 119,521 − 55,340 | 64,181 |
| Form 1040 line 24, 37 | 64,181 + 32,319 (SE tax 31,210, Additional Medicare Tax 1,109) | 96,500 |
