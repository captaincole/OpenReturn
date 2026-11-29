# kumira (synthetic, unverified)

Kumira Halvorsen is a made-up taxpayer. No filed return, benchmark case or
IRS test package stands behind her values. A person checked each line below
by hand against the form and its instructions, then locked the engine's
output.

## Who she is

- Single, full-year California resident (Santa Cruz).
- One W-2: $150,000 wages, $24,000 federal and $9,000 California tax withheld.
- She rehabilitated her historic bungalow, her principal residence. The
  CTCAC allocated her a State Historic Rehabilitation Tax Credit of $22,000
  (20% of $110,000), confirmation number SHRTC-25-0418. The house was
  placed in service in 2025, so this is the credit's first year and there is
  no carryover.
- The credit is inside the $5,000 to $25,000 an individual's residence may
  have. Her income is under the $200,000 limit of a qualified residence.

## Documents

The CTCAC allocation letter is not an FTB form: its credit and number are
her answers. The W-2 has no PDF.

## What it covers

- FTB 3835 header (an own allocation names the taxpayer, never "same"), lines
  1, 3, 4, 5a, 5b, 5c and 6. Line 2 (a K-1 credit) and line 7 (recapture) are
  in the myrelle scenario and the unit tests.
- The credit is limited by her tax: line 5a takes all of Form 540 line 35,
  and line 6 carries the rest.
- Form 540 line 43 (name, code 243, amount), line 47 and line 48.
- No federal effect: the credit is California's, and a residence has no
  federal rehabilitation credit or depreciation.

## Hand check

| Line | Value | How |
| --- | --- | --- |
| 1040 line 15 | 134,250 | 150,000 − 15,750 standard deduction |
| 1040 line 16 | 25,067 | 2025 single brackets: 1,192.50 + 4,386 + 12,072.50 + 7,416 |
| 540 line 18, 19 | 5,706, 144,294 | California standard deduction; 150,000 − 5,706 |
| 540 line 31, 32, 35 | 9,858, 153, 9,705 | rate schedule; one personal exemption credit; 9,858 − 153 |
| 3835 line 1 | 22,000 | the CTCAC allocation |
| 3835 line 3 | 0 | first year |
| 3835 line 4 | 22,000 | 22,000 + 0 + 0 |
| 3835 line 5a | 9,705 | the smaller of 22,000 and the tax left, 9,705 |
| 3835 line 5b, 5c | 0, 0 | not a corporation; line 35 is far under $5,000,000 |
| 3835 line 6 | 12,295 | 22,000 − 9,705 |
| 540 line 43 | State Historic Rehabilitation, 243, 9,705 | one credit: line 43 |
| 540 line 47, 48 | 9,705, 0 | 9,705; 9,705 − 9,705 |
| 540 line 64, 115 | 0, 9,000 | no other tax; all withholding refunded |
