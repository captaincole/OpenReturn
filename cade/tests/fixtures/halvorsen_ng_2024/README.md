# Halvorsen-Ng 2024: synthetic tax-form text for the ID matcher

The text of 18 synthetic tax-year-2024 forms (Form 1040, W-2, Schedule K-1, 1099-INT/DIV/NEC/R/G/SA/C/S, SSA-1099, 1095-A, 1098, 1098-T, 1098-E, W-9 and a four-page brokerage statement) with a rubric of what an ID redactor must and must not cover. `tests/unit/mastra/redact/idMatcherCorpus.test.ts` runs the matcher behind `REDACT_IDS` over it.

**Synthetic data only.** The Halvorsen-Ng household, every business, and every SSN, EIN, phone number, account number and policy number here are invented. No value belongs to a real taxpayer. Every SSN uses area 666, which the SSA never issues. The one routing-shaped number that passes the ABA checksum (173000199) is a labeled trap: no bank can hold it, because no routing number starts with 17.

## Where it comes from

The corpus was written for an earlier PII-redaction tool (`openreturn-pii-redaction`), which the matcher's order of decisions follows. This folder holds a part of its public build, `halvorsen_ng_2024`:

| File          | Contents                                                                                                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pages.json`  | The page text of the 18 PDFs, extracted two ways: `pdfplumber` (reading order) and `pdftotext -layout` (columns kept with spaces). 23 pages each.                                                                                                                               |
| `rubric.json` | From `rubric/ground_truth_rubric.csv`: the `MUST_REDACT` rows of the ID types (`ssn`, `ein`, `account_num`, `ptin`, `efin`, `nmls`, `policy_num`, `state_id`; 66 rows) and every `MUST_NOT_REDACT` row (86 rows: amounts and other values a return needs, and the near misses). |
| `traps.json`  | From `traps/`: 22 real public numbers that must stay (IRS, SSA and Marketplace phone lines, OMB and catalog numbers, public laws), and 10 near misses (SSN- or EIN-shaped strings that are not PII).                                                                            |

The PDFs, the manifests, the generators and the scorer are not copied. The rubric's other `MUST_REDACT` rows (names, addresses, phones, emails, dates of birth: 113 of 179) are left out because `REDACT_IDS` covers ID numbers only; those values are in `pages.json` and reach the model.

## License

The files in this folder are dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) by their author.
