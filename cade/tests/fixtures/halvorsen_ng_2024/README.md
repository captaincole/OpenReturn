# Halvorsen-Ng 2024: synthetic tax forms for redaction

The text of 18 synthetic tax-year-2024 forms (Form 1040, W-2, Schedule K-1, 1099-INT/DIV/NEC/R/G/SA/C/S, SSA-1099, 1095-A, 1098, 1098-T, 1098-E, W-9 and a four-page brokerage statement) with a rubric of what an ID redactor must and must not cover. `tests/unit/mastra/redact/idMatcherCorpus.test.ts` runs the matcher behind `REDACT_IDS` over the text, and `tests/unit/mastra/documents/corpus.test.ts` reads the PDFs as an upload is read.

**Synthetic data only.** The Halvorsen-Ng household, every business, and every SSN, EIN, phone number, account number and policy number here are invented. No value belongs to a real taxpayer. Every SSN uses area 666, which the SSA never issues. The one routing-shaped number that passes the ABA checksum (173000199) is a labeled trap: no bank can hold it, because no routing number starts with 17.

## Where it comes from

The corpus was written for an earlier PII-redaction tool by the same author, which the matcher's order of decisions follows. This folder holds a part of its public build, `halvorsen_ng_2024`:

| File          | Contents                                                                                                                                                                                                                                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pages.json`  | The page text of the 18 PDFs, extracted two ways: `pdfplumber` (reading order) and `pdftotext -layout` (columns kept with spaces). 23 pages each.                                                                                                                                                                 |
| `pdfs/`       | The 18 PDFs, as built.                                                                                                                                                                                                                                                                                            |
| `rubric.json` | From `rubric/ground_truth_rubric.csv`: every `MUST_REDACT` row (179: tax IDs, accounts and other identifiers, names, addresses, phones, emails, dates of birth) and every `MUST_NOT_REDACT` row (86: amounts and other values a return needs, and the near misses). A test takes the types that redaction covers. |
| `traps.json`  | From `traps/`: 22 real public numbers that must stay (IRS, SSA and Marketplace phone lines, OMB and catalog numbers, public laws), and 10 near misses (SSN- or EIN-shaped strings that are not PII).                                                                                                              |

The manifests, the generators and the scorer are not copied.

## License

The owner of the pull request that adds this folder (#1185) made these forms and dedicates the files here to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
