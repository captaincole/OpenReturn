# myrelle (synthetic, unverified)

Myrelle Ostrander is a made-up taxpayer. No filed return, benchmark case or
IRS test package stands behind her values. A person checked each line below
by hand against the form and its instructions, then locked the engine's
output.

## Who she is

- Single, full-year California resident (Sacramento).
- One W-2: $240,000 wages, $48,000 federal and $19,000 California tax
  withheld.
- She is a partner in Delta Brickworks Lofts LP, which rehabilitated a
  certified historic brick warehouse into lofts. The building was placed in
  service on June 15, 2023. The partnership's K-1 passed her a $40,000 State
  Historic Rehabilitation Tax Credit (confirmation number SHRTC-23-0112),
  and her 2023 return used all of it.
- The partnership sold the building on September 30, 2025, two full years
  after it was placed in service. Part of the credit is recaptured.

## Documents

The Schedule K-1 (565) is not in the engine: its credit, recapture and dates
are her answers. Its income is left out, so this scenario tests the
recapture. The W-2 has no PDF.

## What it covers

- FTB 3835 for a later year of a credit: the header names the partnership
  (FEIN), lines 3 to 6 are 0, and line 7 holds the recapture.
- The recapture: FTB 3835 instructions name IRC section 50(a); the share is
  the Form 4255 line 15 table (2 full years: 60%).
- Form 540 line 63 and line 64.
- Federal Form 8959 and Schedule 2 come from her wages only.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 line 15, 16 | 224,250, 48,823 | 240,000 − 15,750; 2025 single brackets |
| 8959 line 7 | 360 | (240,000 − 200,000) × 0.9% |
| 540 line 19 | 234,294 | 240,000 − 5,706 |
| 540 line 31, 35 | 18,228, 18,075 | rate schedule; less the 153 exemption credit |
| 3835 lines 3 to 6 | 0 | no carryover and no 2025 credit |
| 3835 line 7 | 24,000 | 40,000 × 60%: 2 full years from 2023-06-15 to 2025-09-30 |
| 540 line 63 | 24,000 | FTB 3835 line 7 |
| 540 line 64 | 42,075 | 18,075 + 24,000 |
| 540 line 111 | 23,075 | 42,075 − 19,000 withheld |
