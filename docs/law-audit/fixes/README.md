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

- class 1 findings: 1321
- fixed: 1198
- already fixed: 91
- refuted: 2
- gap reported: 18
- needs a person: 12
- open: 0

## By form

The last column lists the open findings by number (`3, 4` means F3 and F4).

| Form | Class 1 | fixed | already fixed | refuted | gap reported | needs a person | Open | Open findings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [1040](1040.md) | 34 | 30 | 4 | 0 | 0 | 0 | 0 | none |
| [1116](1116.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [1116-schedule-b](1116-schedule-b.md) | 4 | 3 | 0 | 0 | 0 | 1 | 0 | none |
| [1116-schedule-c](1116-schedule-c.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [1118](1118.md) | 10 | 10 | 0 | 0 | 0 | 0 | 0 | none |
| [1118-schedule-j](1118-schedule-j.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [1118-schedule-l](1118-schedule-l.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [1310](1310.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [172](172.md) | 12 | 10 | 0 | 0 | 2 | 0 | 0 | none |
| [2106](2106.md) | 11 | 11 | 0 | 0 | 0 | 0 | 0 | none |
| [2120](2120.md) | 4 | 3 | 0 | 0 | 0 | 1 | 0 | none |
| [2210](2210.md) | 13 | 13 | 0 | 0 | 0 | 0 | 0 | none |
| [2210-f](2210-f.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [2441](2441.md) | 3 | 2 | 0 | 0 | 1 | 0 | 0 | none |
| [2555](2555.md) | 11 | 10 | 0 | 0 | 1 | 0 | 0 | none |
| [3115](3115.md) | 14 | 14 | 0 | 0 | 0 | 0 | 0 | none |
| [3461](3461.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [3468](3468.md) | 17 | 16 | 0 | 0 | 1 | 0 | 0 | none |
| [3503](3503.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3504](3504.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [3506](3506.md) | 12 | 12 | 0 | 0 | 0 | 0 | 0 | none |
| [3507](3507.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [3510](3510.md) | 4 | 3 | 1 | 0 | 0 | 0 | 0 | none |
| [3514](3514.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [3521](3521.md) | 8 | 6 | 2 | 0 | 0 | 0 | 0 | none |
| [3523](3523.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [3526](3526.md) | 9 | 9 | 0 | 0 | 0 | 0 | 0 | none |
| [3531](3531.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [3532](3532.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [3540](3540.md) | 6 | 5 | 1 | 0 | 0 | 0 | 0 | none |
| [3541](3541.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3547](3547.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3548](3548.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [3554](3554.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3568](3568.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [3592](3592.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [3596](3596.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [3800](3800.md) | 9 | 7 | 1 | 0 | 1 | 0 | 0 | none |
| [3800-ca](3800-ca.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3801](3801.md) | 5 | 4 | 1 | 0 | 0 | 0 | 0 | none |
| [3801-cr](3801-cr.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [3803](3803.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3804-cr](3804-cr.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [3805e](3805e.md) | 4 | 3 | 1 | 0 | 0 | 0 | 0 | none |
| [3805p](3805p.md) | 13 | 12 | 0 | 0 | 1 | 0 | 0 | none |
| [3805v](3805v.md) | 9 | 8 | 0 | 1 | 0 | 0 | 0 | none |
| [3805z](3805z.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3807](3807.md) | 6 | 5 | 0 | 0 | 1 | 0 | 0 | none |
| [3808](3808.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3809](3809.md) | 7 | 6 | 1 | 0 | 0 | 0 | 0 | none |
| [3814](3814.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [3820](3820.md) | 8 | 6 | 2 | 0 | 0 | 0 | 0 | none |
| [3821](3821.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [3831](3831.md) | 7 | 5 | 2 | 0 | 0 | 0 | 0 | none |
| [3835](3835.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [3840](3840.md) | 3 | 2 | 0 | 0 | 0 | 1 | 0 | none |
| [3853](3853.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [3870](3870.md) | 3 | 2 | 0 | 0 | 1 | 0 | 0 | none |
| [3872](3872.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [3885a](3885a.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [3903](3903.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [3913](3913.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [4137](4137.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [4197](4197.md) | 6 | 5 | 1 | 0 | 0 | 0 | 0 | none |
| [4255](4255.md) | 1 | 0 | 0 | 0 | 1 | 0 | 0 | none |
| [4547](4547.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [4562](4562.md) | 18 | 18 | 0 | 0 | 0 | 0 | 0 | none |
| [4563](4563.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [461](461.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [4684](4684.md) | 3 | 2 | 1 | 0 | 0 | 0 | 0 | none |
| [4797](4797.md) | 7 | 6 | 0 | 0 | 1 | 0 | 0 | none |
| [4835](4835.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [4952](4952.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [4970](4970.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [4972](4972.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [5074](5074.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [5329](5329.md) | 11 | 10 | 1 | 0 | 0 | 0 | 0 | none |
| [540](540.md) | 17 | 10 | 7 | 0 | 0 | 0 | 0 | none |
| [540-2ez](540-2ez.md) | 17 | 17 | 0 | 0 | 0 | 0 | 0 | none |
| [540nr](540nr.md) | 16 | 10 | 5 | 1 | 0 | 0 | 0 | none |
| [5471](5471.md) | 9 | 9 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-e](5471-schedule-e.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-g-1](5471-schedule-g-1.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-h](5471-schedule-h.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-i-1](5471-schedule-i-1.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-j](5471-schedule-j.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-m](5471-schedule-m.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-o](5471-schedule-o.md) | 2 | 1 | 0 | 0 | 0 | 1 | 0 | none |
| [5471-schedule-p](5471-schedule-p.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-q](5471-schedule-q.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [5471-schedule-r](5471-schedule-r.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [5695](5695.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [5713](5713.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [5713-schedule-a](5713-schedule-a.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [5713-schedule-c](5713-schedule-c.md) | 4 | 3 | 0 | 0 | 1 | 0 | 0 | none |
| [5805](5805.md) | 9 | 5 | 4 | 0 | 0 | 0 | 0 | none |
| [5805f](5805f.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [5870a](5870a.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [5884](5884.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [6198](6198.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [6251](6251.md) | 4 | 2 | 2 | 0 | 0 | 0 | 0 | none |
| [6252](6252.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [6478](6478.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [6765](6765.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [6781](6781.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [7203](7203.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [7204](7204.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [7206](7206.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [7207](7207.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [7210](7210.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [7211](7211.md) | 3 | 2 | 0 | 0 | 0 | 1 | 0 | none |
| [7213](7213.md) | 2 | 1 | 0 | 0 | 0 | 1 | 0 | none |
| [7217](7217.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [7218](7218.md) | 1 | 0 | 0 | 0 | 0 | 1 | 0 | none |
| [8082](8082.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [8275](8275.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8275-r](8275-r.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8283](8283.md) | 11 | 10 | 1 | 0 | 0 | 0 | 0 | none |
| [8332](8332.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8379](8379.md) | 5 | 4 | 1 | 0 | 0 | 0 | 0 | none |
| [8396](8396.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8582](8582.md) | 4 | 3 | 1 | 0 | 0 | 0 | 0 | none |
| [8582-cr](8582-cr.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [8594](8594.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8606](8606.md) | 6 | 4 | 2 | 0 | 0 | 0 | 0 | none |
| [8609-a](8609-a.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8611](8611.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8615](8615.md) | 8 | 7 | 0 | 0 | 1 | 0 | 0 | none |
| [8621](8621.md) | 10 | 10 | 0 | 0 | 0 | 0 | 0 | none |
| [8689](8689.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8697](8697.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8801](8801.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8814](8814.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8815](8815.md) | 8 | 6 | 2 | 0 | 0 | 0 | 0 | none |
| [8820](8820.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8824](8824.md) | 4 | 3 | 0 | 0 | 1 | 0 | 0 | none |
| [8825](8825.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8826](8826.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8828](8828.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8829](8829.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8833](8833.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8834](8834.md) | 2 | 1 | 1 | 0 | 0 | 0 | 0 | none |
| [8835](8835.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [8838-p](8838-p.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8839](8839.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8840](8840.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8843](8843.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8844](8844.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [8846](8846.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8853](8853.md) | 10 | 10 | 0 | 0 | 0 | 0 | 0 | none |
| [8854](8854.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8858](8858.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8858-schedule-m](8858-schedule-m.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8859](8859.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8862](8862.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8863](8863.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8864](8864.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8865](8865.md) | 18 | 15 | 0 | 0 | 2 | 1 | 0 | none |
| [8865-schedule-g](8865-schedule-g.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8865-schedule-h](8865-schedule-h.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8865-schedule-o](8865-schedule-o.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [8865-schedule-p](8865-schedule-p.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8866](8866.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8867](8867.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8873](8873.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8874](8874.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8880](8880.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8881](8881.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8882](8882.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8883](8883.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8886](8886.md) | 3 | 2 | 0 | 0 | 0 | 1 | 0 | none |
| [8888](8888.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8889](8889.md) | 12 | 9 | 3 | 0 | 0 | 0 | 0 | none |
| [8896](8896.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8906](8906.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8908](8908.md) | 4 | 3 | 0 | 0 | 0 | 1 | 0 | none |
| [8911](8911.md) | 6 | 4 | 2 | 0 | 0 | 0 | 0 | none |
| [8911-schedule-a](8911-schedule-a.md) | 5 | 4 | 0 | 0 | 0 | 1 | 0 | none |
| [8912](8912.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [8915-f](8915-f.md) | 9 | 9 | 0 | 0 | 0 | 0 | 0 | none |
| [8919](8919.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8932](8932.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8933](8933.md) | 9 | 9 | 0 | 0 | 0 | 0 | 0 | none |
| [8933-schedule-a](8933-schedule-a.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [8933-schedule-b](8933-schedule-b.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8933-schedule-c](8933-schedule-c.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8933-schedule-d](8933-schedule-d.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [8933-schedule-e](8933-schedule-e.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [8933-schedule-f](8933-schedule-f.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [8936](8936.md) | 7 | 6 | 1 | 0 | 0 | 0 | 0 | none |
| [8936-schedule-a](8936-schedule-a.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [8938](8938.md) | 8 | 7 | 1 | 0 | 0 | 0 | 0 | none |
| [8941](8941.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [8949](8949.md) | 13 | 11 | 2 | 0 | 0 | 0 | 0 | none |
| [8958](8958.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [8959](8959.md) | 2 | 1 | 1 | 0 | 0 | 0 | 0 | none |
| [8960](8960.md) | 10 | 10 | 0 | 0 | 0 | 0 | 0 | none |
| [8962](8962.md) | 9 | 8 | 1 | 0 | 0 | 0 | 0 | none |
| [8978](8978.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [8978-schedule-a](8978-schedule-a.md) | 4 | 4 | 0 | 0 | 0 | 0 | 0 | none |
| [8990](8990.md) | 17 | 16 | 0 | 0 | 1 | 0 | 0 | none |
| [8992](8992.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8992-schedule-a](8992-schedule-a.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8993](8993.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8994](8994.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8995](8995.md) | 3 | 2 | 1 | 0 | 0 | 0 | 0 | none |
| [8995-a](8995-a.md) | 11 | 10 | 1 | 0 | 0 | 0 | 0 | none |
| [8995-a-schedule-a](8995-a-schedule-a.md) | 1 | 1 | 0 | 0 | 0 | 0 | 0 | none |
| [8995-a-schedule-b](8995-a-schedule-b.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [8995-a-schedule-c](8995-a-schedule-c.md) | 5 | 4 | 1 | 0 | 0 | 0 | 0 | none |
| [8995-a-schedule-d](8995-a-schedule-d.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [8997](8997.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [926](926.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [965-a](965-a.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [970](970.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [982](982.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-1](schedule-1.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-1-a](schedule-1-a.md) | 3 | 2 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-2](schedule-2.md) | 5 | 1 | 4 | 0 | 0 | 0 | 0 | none |
| [schedule-3](schedule-3.md) | 7 | 6 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-8812](schedule-8812.md) | 5 | 3 | 2 | 0 | 0 | 0 | 0 | none |
| [schedule-a](schedule-a.md) | 7 | 7 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-b](schedule-b.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-c](schedule-c.md) | 14 | 14 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-ca](schedule-ca.md) | 28 | 24 | 4 | 0 | 0 | 0 | 0 | none |
| [schedule-ca-540nr](schedule-ca-540nr.md) | 17 | 11 | 6 | 0 | 0 | 0 | 0 | none |
| [schedule-d](schedule-d.md) | 9 | 5 | 4 | 0 | 0 | 0 | 0 | none |
| [schedule-d-1](schedule-d-1.md) | 4 | 3 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-d-540nr](schedule-d-540nr.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-d-ca](schedule-d-ca.md) | 6 | 5 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-e](schedule-e.md) | 11 | 10 | 0 | 0 | 0 | 1 | 0 | none |
| [schedule-eic](schedule-eic.md) | 10 | 9 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-f](schedule-f.md) | 8 | 8 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-g-1](schedule-g-1.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-h](schedule-h.md) | 3 | 0 | 3 | 0 | 0 | 0 | 0 | none |
| [schedule-j](schedule-j.md) | 1 | 0 | 0 | 0 | 1 | 0 | 0 | none |
| [schedule-p](schedule-p.md) | 8 | 7 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-p-540nr](schedule-p-540nr.md) | 7 | 5 | 2 | 0 | 0 | 0 | 0 | none |
| [schedule-r](schedule-r.md) | 6 | 6 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-r-ca](schedule-r-ca.md) | 6 | 5 | 1 | 0 | 0 | 0 | 0 | none |
| [schedule-rdp](schedule-rdp.md) | 11 | 11 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-s](schedule-s.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-se](schedule-se.md) | 3 | 3 | 0 | 0 | 0 | 0 | 0 | none |
| [schedule-x](schedule-x.md) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | none |
| [t-timber](t-timber.md) | 5 | 5 | 0 | 0 | 0 | 0 | 0 | none |
