# talene — a direct air capture facility with all three 45Q paths (synthetic)

Talene Marwick is single and lives in Midland, Texas. Every name and amount here is made up. There is no outside source and no answer key: the expected values are the engine's output, checked by hand against Form 8933, its schedules and their instructions, then locked (`verification: "unverified"`). The return is federal only: Texas has no income tax.

Talene earns $520,000 of wages. Her single-member LLC (Schedule C) owns a direct air capture (DAC) facility placed in service in 2024:

- It captured 1,650 metric tons of carbon dioxide. 1,200 tons went to secure geological storage, 200 tons to another company's EOR project, and 150 tons to an algae grower.
- Its construction began in April 2023, so the five-times amount needs the prevailing wage and apprenticeship requirements. She meets them, and files the yearly Form 7220 for the facility: a contractor repaired the capture units in 2025 at prevailing rates (Part II, one classification), with no corrections and no penalty.
- Tax-exempt bonds paid $200,000 of its $2,000,000 cost, so line 5 reduces the credit.
- She elects under section 45Q(f)(3)(B) to let two other companies claim part of the credit: 100 tons of the other disposal site's 300, and 50 of the algae grower's 150 (two Schedules E).
- She sold $100,000 of the credit under section 6418.

She also owns and operates the saline storage site where she stores her own 900 tons, with 40 tons of nonqualified carbon dioxide from others (Schedules A and B).

Forms that file: Form 1040, Schedules 1, 2, 3, C and SE, Forms 3800, 6251, 7220, 8933, 8959 and 8995-A, and Schedules A, B and E (Form 8933). The golden PDF and `expected.ts` of Schedule E hold its first copy; the second is checked by `tests/unit/federal/8933/form.test.ts`.

Simplifications: the facility, election and storage facts are stated answers from her meters, EPA filings and contracts, which no information return holds. The LLC pays no wages, so its QBI deduction is 0 above the threshold. No statement Form 8933 asks to attach (the PWA statement, the MRV plan) is written.

## Hand check

| Line | Rule | Value |
| --- | --- | --- |
| 8933 line 3 | the paths with tons: disposal, EOR, utilization | GEO, EOR, UTZ |
| line 10, 16 | a DAC facility skips lines 11 to 15 | Yes |
| line 33 | placed in service after 2022, construction from January 29, 2023, PWA met | Yes |
| line 1d | 900 + 300 | 1,200 |
| line 1e | Schedule E (Permian Saline) line 4 | 100 |
| line 1f, 1g | 1,200 − 100; the DAC rate after 2022 | 1,100; $36 |
| line 1h, 1i | 1,100 × 36; × 5 | 39,600; 198,000 |
| line 2d to 2i | 0 + 200; no election; × $26; × 5 | 200; 200; 5,200; 26,000 |
| line 3d to 3f | 0 + 150; Schedule E (Greenfold) line 4; 150 − 50 | 150; 50; 100 |
| line 3g, 3h | the displacement factor; 100 × 0.85 | 0.85; 85 |
| line 3i to 3k | $26; 85 × 26; × 5 | 26; 2,210; 11,050 |
| line 4 | 198,000 + 26,000 + 11,050 | 235,050 |
| line 5a to 5d | 200,000 ÷ 2,000,000; 235,050 × 0.1; × 15%; the smaller | 0.1; 23,505; 35,258; 23,505 |
| lines 6, 9 | 235,050 − 23,505 | 211,545 |
| Schedule E (copy 1) lines 4 to 8 | 100 tons × $36 (box 17g); 300 − 100; 200 × $36 | 3,600; 200; 7,200 |
| Schedule A lines 15, 16 | 910 + 40; 900 + 40 | 950; 940 |
| Schedule B line 10 row A, (h) to (m) | 910, 900; 40, 40; 950, 940 | as printed |
| Form 3800 line 1x, (e), (f), (g) | line 9; the sale; 211,545 − 100,000 | 211,545; −100,000; 111,545 |
| Form 1040 line 16 | 2025 single rate schedule on 533,848 | 156,394 |
| Form 3800 lines 16, 17, 38 | 156,394 − the greater of 32,849 and the tentative minimum tax 124,437 | 31,957 |
| Schedule 3 line 6a; Form 1040 line 20 | Form 3800 line 38 | 31,957 |
| Form 1040 line 22 | 156,394 − 31,957 | 124,437 |
| Form 1040 line 24 | 124,437 + 3,932 (SE tax 803, Additional Medicare Tax 3,129) | 128,369 |
| Form 1040 line 34 | 151,750 − 128,369 | 23,381 |

The rest of the credit ($79,588) carries forward on Form 3800.
