/*
 * The Schedule J (Form 5471) answers for Fjellvik Survey Instruments AS, in
 * Norwegian kroner, from the company's E&P schedules (made up). Two separate
 * categories, general and passive, so three Schedules J print: GEN, PAS and
 * the TOTAL one the engine adds. Every amount is printed as stated: a decrease
 * is a negative number. The figured cells (lines 1c, 7, 14, column (f), and
 * column (d) of lines 2a, 5b and 13) are not stated, and neither is line 3:
 * it comes from separate Schedule H line 5c (scheduleH.ts).
 */

import type { ForeignCorporationScheduleJValue } from "../../../../src/facts/index.js";

export const FJELLVIK_SCHEDULE_J: ForeignCorporationScheduleJValue = {
  // The 60% owner, another U.S. person, shared its section 951A inclusion but not all the information behind column (e).
  missingShareholderInformation: true,
  categories: [
    {
      code: "GEN",
      lines: {
        "1a": {
          a: 1200000,
          b: 300000,
          c: 50000,
          d: -9000,
          e_i: 10000,
          e_ii: 5000,
          e_iii: 15000,
          e_iv: 7000,
          e_v: 3000,
          e_vi: 40000,
          e_vii: 20000,
          e_viii: 60000,
          e_ix: 8000,
          e_x: 25000,
        },
        "1b": { b: -10000 },
        "2a": { b: -1500 },
        "2b": { b: 1000, d: -1000 },
        "4": { e_viii: 9000, e_x: 3000 },
        "5a": { a: 4000, c: -2000 },
        "5b": { c: 2000 },
        "6": { a: -2000, e_x: -300 },
        "8": { a: -120000, e_viii: 120000 },
        "9": { a: -60000, e_vi: -10000, e_viii: -30000 },
        "10": {
          e_i: 5000,
          e_ii: 1000,
          e_iv: 4000,
          e_v: 2000,
          e_vi: -5000,
          e_vii: -1000,
          e_viii: -4000,
          e_ix: -2000,
        },
        "11": { b: -12000, e_iii: 12000 },
        "12": { c: -500 },
        "13": { b: -3000 },
      },
      recapture: { beginningBalance: 30000, additions: 5000, subtractions: -12000 },
    },
    {
      code: "PAS",
      lines: {
        "1a": { a: 400000, b: 150000, c: 25000, d: -20000, e_iii: 30000, e_x: 90000 },
        "1b": { a: 5000, e_x: -5000 },
        "2a": { a: -3000 },
        "2b": { a: 2500, d: -2500 },
        "4": { e_x: 12000 },
        "5a": { a: 8000, b: -6000 },
        "5b": { b: 6000 },
        "6": { e_x: -1200 },
        "8": { a: -180000, e_x: 180000 },
        "9": { a: -20000, e_x: -50000 },
        "10": { e_x: -20000, e_iii: 20000 },
        "11": { a: -15000, e_iii: 15000 },
        "12": { a: -1000 },
        "13": { a: -4000 },
      },
      recapture: { beginningBalance: 60000, additions: 10000, subtractions: -25000 },
    },
  ],
};
