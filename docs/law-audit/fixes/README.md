# Law audit fixes: the state of each class 1 finding

This file is written by `node docs/law-audit/process/fixStatus.mjs`. Do not edit it by hand.

A class 1 finding says the official texts agree and the engine does something else or less. Each fix records its outcome in `<form>.md` in this folder, one row for each finding, with the test that shows it. A finding with no row is open.

The outcomes:

- **fixed**: a test from the finding failed, and the rule now passes it.
- **already fixed**: the audit ran on older code; a test now locks the right result.
- **refuted**: the texts do not support the finding; the row says why.
- **gap reported**: the case now shows a named gap where it was silent; the rule is still to write.
- **needs a person**: the fix would change a pattern of the repository.

Errors that a fix saw in another form, outside its list, are in [seen-elsewhere.md](seen-elsewhere.md).

## Totals

- class 1 findings: 647
- fixed: 401
- already fixed: 55
- refuted: 1
- gap reported: 12
- needs a person: 3
- open: 175

## By form

The last column lists the open findings by number (`3, 4` means F3 and F4).

| Form | Class 1 | fixed | already fixed | refuted | gap reported | needs a person | Open | Open findings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [1040](1040.md) | 34 | 30 | 4 | 0 | 0 | 0 | 0 | none |
| [1116](1116.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| 1310 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 3, 4, 5 |
| [172](172.md) | 12 | 9 | 0 | 0 | 2 | 1 | 0 | none |
| [2106](2106.md) | 11 | 10 | 0 | 0 | 1 | 0 | 0 | none |
| 2120 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 4, 5 |
| [2210](2210.md) | 13 | 13 | 0 | 0 | 0 | 0 | 0 | none |
| 2210-f | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 4 |
| 2441 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 3 |
| [3115](3115.md) | 14 | 14 | 0 | 0 | 0 | 0 | 0 | none |
| [3461](3461.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| 3510 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 4 |
| 3514 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 5 |
| [3526](3526.md) | 9 | 9 | 0 | 0 | 0 | 0 | 0 | none |
| [3800](3800.md) | 9 | 7 | 1 | 0 | 1 | 0 | 0 | none |
| 3801 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 2, 3, 4, 5, 6 |
| 3801-cr | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 2, 3, 4, 5 |
| 3803 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 3, 4, 5 |
| 3804-cr | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 3 |
| 3805e | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 5 |
| [3805p](3805p.md) | 13 | 11 | 0 | 0 | 2 | 0 | 0 | none |
| 3840 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 4 |
| [3885a](3885a.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| 3903 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 2 |
| 4137 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 4 |
| 4547 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 3, 4, 5 |
| [4562](4562.md) | 18 | 18 | 0 | 0 | 0 | 0 | 0 | none |
| [461](461.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| 4684 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 3, 9 |
| 4797 | 7 | 0 | 0 | 0 | 0 | 0 | 7 | 1, 2, 3, 6, 7, 16, 17 |
| 4835 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 2 |
| [4952](4952.md) | 5 | 1 | 0 | 0 | 0 | 0 | 4 | 1, 2, 4, 6 |
| 4970 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 3 |
| 4972 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 4 |
| [5329](5329.md) | 11 | 10 | 1 | 0 | 0 | 0 | 0 | none |
| [540](540.md) | 17 | 9 | 4 | 0 | 0 | 0 | 4 | 11, 12, 13, 14 |
| [540nr](540nr.md) | 16 | 10 | 5 | 1 | 0 | 0 | 0 | none |
| [5695](5695.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [5805](5805.md) | 9 | 5 | 4 | 0 | 0 | 0 | 0 | none |
| 6198 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 3 |
| [6251](6251.md) | 4 | 2 | 2 | 0 | 0 | 0 | 0 | none |
| 6252 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| 6781 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| [7203](7203.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| 7206 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 2 |
| 7217 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 3 |
| [8082](8082.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| 8275 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 2 |
| 8275-r | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 2, 3 |
| [8283](8283.md) | 11 | 10 | 1 | 0 | 0 | 0 | 0 | none |
| 8332 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 3, 4, 5 |
| [8379](8379.md) | 5 | 4 | 1 | 0 | 0 | 0 | 0 | none |
| 8396 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 2 |
| [8582](8582.md) | 4 | 1 | 0 | 0 | 0 | 0 | 3 | 2, 5, 6 |
| [8582-cr](8582-cr.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| 8594 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 3 |
| [8606](8606.md) | 6 | 4 | 2 | 0 | 0 | 0 | 0 | none |
| [8615](8615.md) | 8 | 7 | 0 | 0 | 1 | 0 | 0 | none |
| [8621](8621.md) | 10 | 10 | 0 | 0 | 0 | 0 | 0 | none |
| 8697 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 13 |
| 8801 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 4 |
| 8814 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 3 |
| [8815](8815.md) | 8 | 6 | 2 | 0 | 0 | 0 | 0 | none |
| 8824 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 3, 9 |
| 8825 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| 8828 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 1 |
| 8829 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 4, 6 |
| 8839 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 4, 8, 10 |
| 8863 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 2, 3, 4 |
| [8889](8889.md) | 12 | 9 | 3 | 0 | 0 | 0 | 0 | none |
| [8938](8938.md) | 8 | 6 | 1 | 0 | 1 | 0 | 0 | none |
| [8949](8949.md) | 13 | 11 | 2 | 0 | 0 | 0 | 0 | none |
| 8959 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 2 |
| [8960](8960.md) | 10 | 10 | 0 | 0 | 0 | 0 | 0 | none |
| [8995](8995.md) | 3 | 1 | 0 | 0 | 0 | 0 | 2 | 2, 3 |
| [8995-a](8995-a.md) | 11 | 10 | 1 | 0 | 0 | 0 | 0 | none |
| 970 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 2 |
| 982 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 1, 2 |
| schedule-1 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 3, 4, 5 |
| schedule-1-a | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 3, 4 |
| [schedule-2](schedule-2.md) | 5 | 0 | 2 | 0 | 0 | 0 | 3 | 2, 4, 5 |
| [schedule-3](schedule-3.md) | 7 | 6 | 1 | 0 | 0 | 0 | 0 | none |
| schedule-8812 | 5 | 0 | 0 | 0 | 0 | 0 | 5 | 1, 2, 3, 4, 5 |
| [schedule-a](schedule-a.md) | 7 | 4 | 0 | 0 | 0 | 0 | 3 | 4, 5, 6 |
| [schedule-b](schedule-b.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-c](schedule-c.md) | 14 | 12 | 0 | 0 | 2 | 0 | 0 | none |
| [schedule-ca](schedule-ca.md) | 28 | 22 | 4 | 0 | 1 | 1 | 0 | none |
| [schedule-ca-540nr](schedule-ca-540nr.md) | 17 | 11 | 6 | 0 | 0 | 0 | 0 | none |
| [schedule-d](schedule-d.md) | 9 | 5 | 4 | 0 | 0 | 0 | 0 | none |
| schedule-d-1 | 4 | 0 | 0 | 0 | 0 | 0 | 4 | 1, 2, 4, 16 |
| schedule-d-540nr | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 2, 3, 4 |
| [schedule-d-ca](schedule-d-ca.md) | 6 | 5 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-e](schedule-e.md) | 11 | 9 | 0 | 0 | 1 | 1 | 0 | none |
| schedule-h | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 2, 3, 4 |
| [schedule-p](schedule-p.md) | 8 | 7 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-p-540nr](schedule-p-540nr.md) | 7 | 5 | 2 | 0 | 0 | 0 | 0 | none |
| [schedule-rdp](schedule-rdp.md) | 11 | 11 | 0 | 0 | 0 | 0 | 0 | none |
| schedule-s | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 1, 2, 9 |
| [schedule-se](schedule-se.md) | 3 | 1 | 0 | 0 | 0 | 0 | 2 | 1, 3 |
