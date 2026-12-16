# silviana — Form 7220 for a solar array, with Form 3468 and Form 4255

A made-up taxpayer. Every name, number and amount is invented. Synthetic and
**unverified**: no answer key stands behind the expected values. They are the
engine's output, checked by hand line by line (below), then locked.

## Who

Silviana Brehon, single, a full-year Texas resident (no state return). Her
income is her solar business (Schedule C, material participation): gross
receipts 540,000, expenses 188,000, net profit 352,000. The depreciation,
96,000, is a stated line 13 amount, as in `aram`: no Form 4562.

In September 2025 she put a 1.5 MW ac (1.9 MW dc) ground-mounted solar array
in service; construction began in May 2024. It is not under 1 MW, so the 30%
rate of Form 3468 Part VI rests on the prevailing wage and apprenticeship
requirements (Part I line 8b). Form 3468 then needs Form 7220 for the array.

## What it covers

- **Form 7220** for one facility placed in service in 2025: Part I (line 5
  Yes, line 6 Form 3468 Part VI, lines 7 and 10 No, line 8 Yes, line 9 No);
  Part II with three classifications of two contractors; Part III with two
  apprentice rows. Construction began in 2024, so 15% of the 9,200 labor hours
  (1,380) must be apprentice hours (section 45(b)(8)(A)(ii)(III)); the
  apprentices worked 1,340, so 40 hours fall short. The test covers the whole
  facility; the 40 hours sit on the electrical contractor's row, whose
  apprentice left early. Part IV with one
  laborer underpaid, paid back with interest, and the penalty owed.
- **The line 10 statement**: line 10 No needs the signed statement that no
  alterations or repairs were made; the fact `attachment.7220.no-alterations-statement.pecan-solar`
  names the uploaded document.
- **Form 3468 join**: the Form 7220 fact names the property (`creditFactKey`),
  so the 30% credit reaches Form 3800 line 4a. Without it the property waits for
  `pwa.facility.pecan-solar` (unit tests).
- **Form 4255 join**: line 1j (Form 3468 Part VI) takes the Form 7220 penalties:
  Part IV column (f) in column (o)(3) and Part III column (i) in column (p)(3),
  all in column (o)(3) and (p)(3) because she made no elective payment election.
  Column (r) goes to Schedule 2 line 17z.

The rows beyond a table, a second facility, each Part I answer and a missing
answer are in `tests/unit/federal/7220/`.

## Documents

None. The payroll amounts are her answers from the contractors' certified
payrolls; no IRS form reports them. The line 10 statement is a document she
writes and signs; the scenario names it by an invented id.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 7220 Part II row 2 (f) / (g) / (h) | 51,200 / 11,521 / 62,721 | 51,200.40 and 11,520.50 rounded; (f) + (g) |
| 7220 Part II line 20 (d) / (e) / (f) / (g) / (h) | 13 / 9,200 / 346,400 / 77,041 / 423,441 | the three rows |
| 7220 Part III row 2 (h) / (i) | 40 / 2,000 | 40 hours × $50 |
| 7220 Part III row 2 (e) / (f) / (g) | 620 / 14,880 / 3,720 | the electrician apprentice: 620 hours at $24 and $6 |
| 7220 Part III line 18 (e) / (i) | 1,340 / 2,000 | 720 + 620; 15% of 9,200 is 1,380, so 40 hours short |
| 7220 Part IV row 1 (e) / (f) | 1 / 5,000 | 1 laborer × $5,000 |
| 7220 Part IV row 1 (g)(i) / (g)(ii) / (g)(iii) | 1,840 / 96 / 1,936 | 96.40 rounded; (g)(i) + (g)(ii) |
| 3468 3a / 3b / 3c / 32 | 2,400,000 / 30 / 720,000 / 720,000 | line 8b checked, Form 7220 on file |
| 4255 1j (o)(3) / (p)(3) / (r) | 5,000 / 2,000 / 7,000 | Form 7220 Part IV (f) and Part III (i), line 18; no EPE |
| Sch 2 17z / 18 | 7,000 / 7,000 | Form 4255 line 3 column (r) |
| Sch C 31 / Sch SE 12 | 352,000 / 31,263 | 540,000 − 188,000; 92.35%, 176,100 × 12.4% + 2.9% |
| 1040 11a / 13a / 15 / 16 | 336,368 / 60,000 / 260,618 / 60,764 | less 15,632; QBI limited to 2.5% of 2,400,000 UBIA; 2025 rates |
| 3800 13 / 38 | 8,941 / 51,823 | 25% × (60,764 − 25,000); 60,764 − 8,941 |
| 1040 22 / 23 / 24 | 8,941 / 39,389 / 48,330 | 31,263 + 1,126 + 7,000 |
