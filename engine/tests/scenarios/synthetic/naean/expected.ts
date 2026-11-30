/*
 * naean — LOCKED expected values, drafted from the engine's
 * output on 2026-11-29 (scripts/draftExpected.ts).
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these
 * values. They are engine output, checked by hand, so a failure means
 * "the engine changed", not "the engine is wrong".
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  "form-5471-schedule-q": {
    engineFields: {
      // Line 1g, column (ii) — Gross Income: Foreign Base Company Sales Income (Total)
      "form-5471-schedule-q.2.line.1g_col_ii": 240000,
      // Line 1g, column (iii) — Definitely Related Expenses: Foreign Base Company Sales Income (To
      "form-5471-schedule-q.2.line.1g_col_iii": 90000,
      // Line 1g, column (iv) — Related Person Interest Expense: Foreign Base Company Sales Income
      "form-5471-schedule-q.2.line.1g_col_iv": 6000,
      // Line 1g, column (v) — Other Interest Expense: Foreign Base Company Sales Income (Total)
      "form-5471-schedule-q.2.line.1g_col_v": 3000,
      // Line 1g, column (vi) — Research & Experimental Expenses: Foreign Base Company Sales Income
      "form-5471-schedule-q.2.line.1g_col_vi": 4000,
      // Line 1g, column (vii) — Other Expenses (attach statement): Foreign Base Company Sales Inco
      "form-5471-schedule-q.2.line.1g_col_vii": 7000,
      // Line 1g(1), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.1g_1_col_ii": 180000,
      // Line 1g(1), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.1g_1_col_iii": 60000,
      // Line 1g(1), column (iv) — Related Person Interest Expense
      "form-5471-schedule-q.2.line.1g_1_col_iv": 4000,
      // Line 1g(1), column (v) — Other Interest Expense
      "form-5471-schedule-q.2.line.1g_1_col_v": 2000,
      // Line 1g(1), column (vi) — Research & Experimental Expenses
      "form-5471-schedule-q.2.line.1g_1_col_vi": 3000,
      // Line 1g(1), column (vii) — Other Expenses (attach statement)
      "form-5471-schedule-q.2.line.1g_1_col_vii": 6000,
      // Line 1g(2), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.1g_2_col_ii": 240000,
      // Line 1g(2), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.1g_2_col_iii": 90000,
      // Line 1g(2), column (iv) — Related Person Interest Expense
      "form-5471-schedule-q.2.line.1g_2_col_iv": 6000,
      // Line 1g(2), column (v) — Other Interest Expense
      "form-5471-schedule-q.2.line.1g_2_col_v": 3000,
      // Line 1g(2), column (vi) — Research & Experimental Expenses
      "form-5471-schedule-q.2.line.1g_2_col_vi": 4000,
      // Line 1g(2), column (vii) — Other Expenses (attach statement)
      "form-5471-schedule-q.2.line.1g_2_col_vii": 7000,
      // Line 1h, column (ii) — Gross Income: Foreign Base Company Services Income (Total)
      "form-5471-schedule-q.2.line.1h_col_ii": 60000,
      // Line 1h, column (iii) — Definitely Related Expenses: Foreign Base Company Services Income
      "form-5471-schedule-q.2.line.1h_col_iii": 22000,
      // Line 1h, column (v) — Other Interest Expense: Foreign Base Company Services Income (Total)
      "form-5471-schedule-q.2.line.1h_col_v": 1000,
      // Line 1h, column (vii) — Other Expenses (attach statement): Foreign Base Company Services I
      "form-5471-schedule-q.2.line.1h_col_vii": 2000,
      // Line 1h(1), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.1h_1_col_ii": 60000,
      // Line 1h(1), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.1h_1_col_iii": 22000,
      // Line 1h(1), column (v) — Other Interest Expense
      "form-5471-schedule-q.2.line.1h_1_col_v": 1000,
      // Line 1h(1), column (vii) — Other Expenses (attach statement)
      "form-5471-schedule-q.2.line.1h_1_col_vii": 2000,
      // Line 1k, column (ii) — Gross Income: International Boycott Income
      "form-5471-schedule-q.2.line.1k_col_ii": 8000,
      // Line 1k, column (iii) — Definitely Related Expenses: International Boycott Income
      "form-5471-schedule-q.2.line.1k_col_iii": 1000,
      // Line 2, column (ii) — Gross Income: Recaptured Subpart F Income
      "form-5471-schedule-q.2.line.2_col_ii": 12000,
      // Line 3, column (ii) — Gross Income: Tested Income Group (Total)
      "form-5471-schedule-q.2.line.3_col_ii": 900000,
      // Line 3, column (iii) — Definitely Related Expenses: Tested Income Group (Total)
      "form-5471-schedule-q.2.line.3_col_iii": 560000,
      // Line 3, column (iv) — Related Person Interest Expense: Tested Income Group (Total)
      "form-5471-schedule-q.2.line.3_col_iv": 10000,
      // Line 3, column (v) — Other Interest Expense: Tested Income Group (Total)
      "form-5471-schedule-q.2.line.3_col_v": 8000,
      // Line 3, column (vi) — Research & Experimental Expenses: Tested Income Group (Total)
      "form-5471-schedule-q.2.line.3_col_vi": 30000,
      // Line 3, column (vii) — Other Expenses (attach statement): Tested Income Group (Total)
      "form-5471-schedule-q.2.line.3_col_vii": 40000,
      // Line 3(1), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.3_1_col_ii": 1400000,
      // Line 3(1), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.3_1_col_iii": 820000,
      // Line 3(1), column (iv) — Related Person Interest Expense
      "form-5471-schedule-q.2.line.3_1_col_iv": 20000,
      // Line 3(1), column (v) — Other Interest Expense
      "form-5471-schedule-q.2.line.3_1_col_v": 15000,
      // Line 3(1), column (vi) — Research & Experimental Expenses
      "form-5471-schedule-q.2.line.3_1_col_vi": 45000,
      // Line 3(1), column (vii) — Other Expenses (attach statement)
      "form-5471-schedule-q.2.line.3_1_col_vii": 60000,
      // Line 3(2), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.3_2_col_ii": 900000,
      // Line 3(2), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.3_2_col_iii": 560000,
      // Line 3(2), column (iv) — Related Person Interest Expense
      "form-5471-schedule-q.2.line.3_2_col_iv": 10000,
      // Line 3(2), column (v) — Other Interest Expense
      "form-5471-schedule-q.2.line.3_2_col_v": 8000,
      // Line 3(2), column (vi) — Research & Experimental Expenses
      "form-5471-schedule-q.2.line.3_2_col_vi": 30000,
      // Line 3(2), column (vii) — Other Expenses (attach statement)
      "form-5471-schedule-q.2.line.3_2_col_vii": 40000,
      // Line 4, column (ii) — Gross Income: Residual Income Group (Total)
      "form-5471-schedule-q.2.line.4_col_ii": 1650000,
      // Line 4, column (iii) — Definitely Related Expenses: Residual Income Group (Total)
      "form-5471-schedule-q.2.line.4_col_iii": 909000,
      // Line 4, column (iv) — Related Person Interest Expense: Residual Income Group (Total)
      "form-5471-schedule-q.2.line.4_col_iv": 24000,
      // Line 4, column (v) — Other Interest Expense: Residual Income Group (Total)
      "form-5471-schedule-q.2.line.4_col_v": 17000,
      // Line 4, column (vi) — Research & Experimental Expenses: Residual Income Group (Total)
      "form-5471-schedule-q.2.line.4_col_vi": 48000,
      // Line 4, column (vii) — Other Expenses (attach statement): Residual Income Group (Total)
      "form-5471-schedule-q.2.line.4_col_vii": 71000,
      // Line 4(1), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.4_1_col_ii": 50000,
      // Line 4(1), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.4_1_col_iii": 20000,
      // Line 4(1), column (vii) — Other Expenses (attach statement)
      "form-5471-schedule-q.2.line.4_1_col_vii": 5000,
      // Line 4(2), column (ii) — Gross Income
      "form-5471-schedule-q.2.line.4_2_col_ii": 20000,
      // Line 4(2), column (iii) — Definitely Related Expenses
      "form-5471-schedule-q.2.line.4_2_col_iii": 9000,
      // Line 5, column (ii) — Gross Income: Total
      "form-5471-schedule-q.2.line.5_col_ii": 2870000,
      // Line 5, column (iii) — Definitely Related Expenses: Total
      "form-5471-schedule-q.2.line.5_col_iii": 1582000,
      // Line 5, column (iv) — Related Person Interest Expense: Total
      "form-5471-schedule-q.2.line.5_col_iv": 40000,
      // Line 5, column (v) — Other Interest Expense: Total
      "form-5471-schedule-q.2.line.5_col_v": 29000,
      // Line 5, column (vi) — Research & Experimental Expenses: Total
      "form-5471-schedule-q.2.line.5_col_vi": 82000,
      // Line 5, column (vii) — Other Expenses (attach statement): Total
      "form-5471-schedule-q.2.line.5_col_vii": 120000,
      // Line 1g, column (viii) — Current Year Tax on Reattributed Income From Disregarded Payments
      "form-5471-schedule-q.3.line.1g_col_viii": 1500,
      // Line 1g, column (ix) — Current Year Tax on All Other Disregarded Payments: Foreign Base Co
      "form-5471-schedule-q.3.line.1g_col_ix": 500,
      // Line 1g, column (x) — Other Current Year Taxes: Foreign Base Company Sales Income (Total)
      "form-5471-schedule-q.3.line.1g_col_x": 15000,
      // Line 1g, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Foreign Ba
      "form-5471-schedule-q.3.line.1g_col_xi": 113000,
      // Line 1g, column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Foreign Bas
      "form-5471-schedule-q.3.line.1g_col_xii": 20500,
      // Line 1g, column (xiii) — Average Asset Value: Foreign Base Company Sales Income (Total)
      "form-5471-schedule-q.3.line.1g_col_xiii": 1100000,
      // Line 1g, column (xv) — Loss Allocation: Foreign Base Company Sales Income (Total)
      "form-5471-schedule-q.3.line.1g_col_xv": 10000,
      // Line 1g, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)):
      "form-5471-schedule-q.3.line.1g_col_xvi": 103000,
      // Line 1g(1), column (x) — Other Current Year Taxes: Foreign Base Company Sales Income
      "form-5471-schedule-q.3.line.1g_1_col_x": 26250,
      // Line 1g(1), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Foreign
      "form-5471-schedule-q.3.line.1g_1_col_xi": 78750,
      // Line 1g(1), column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Foreign
      "form-5471-schedule-q.3.line.1g_1_col_xii": 33600,
      // Line 1g(1), column (xiii) — Average Asset Value: Foreign Base Company Sales Income
      "form-5471-schedule-q.3.line.1g_1_col_xiii": 900000,
      // Line 1g(1), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)
      "form-5471-schedule-q.3.line.1g_1_col_xvi": 78750,
      // Line 1g(2), column (viii) — Current Year Tax on Reattributed Income From Disregarded Payme
      "form-5471-schedule-q.3.line.1g_2_col_viii": 1500,
      // Line 1g(2), column (ix) — Current Year Tax on All Other Disregarded Payments: Foreign Base
      "form-5471-schedule-q.3.line.1g_2_col_ix": 500,
      // Line 1g(2), column (x) — Other Current Year Taxes: Foreign Base Company Sales Income
      "form-5471-schedule-q.3.line.1g_2_col_x": 15000,
      // Line 1g(2), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Foreign
      "form-5471-schedule-q.3.line.1g_2_col_xi": 113000,
      // Line 1g(2), column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Foreign
      "form-5471-schedule-q.3.line.1g_2_col_xii": 20500,
      // Line 1g(2), column (xiii) — Average Asset Value: Foreign Base Company Sales Income
      "form-5471-schedule-q.3.line.1g_2_col_xiii": 1100000,
      // Line 1g(2), column (xv) — Loss Allocation: Foreign Base Company Sales Income
      "form-5471-schedule-q.3.line.1g_2_col_xv": 10000,
      // Line 1g(2), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)
      "form-5471-schedule-q.3.line.1g_2_col_xvi": 103000,
      // Line 1h, column (x) — Other Current Year Taxes: Foreign Base Company Services Income (Tota
      "form-5471-schedule-q.3.line.1h_col_x": 4375,
      // Line 1h, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Foreign Ba
      "form-5471-schedule-q.3.line.1h_col_xi": 30625,
      // Line 1h, column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Foreign Bas
      "form-5471-schedule-q.3.line.1h_col_xii": 5900,
      // Line 1h, column (xiii) — Average Asset Value: Foreign Base Company Services Income (Total)
      "form-5471-schedule-q.3.line.1h_col_xiii": 250000,
      // Line 1h, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)):
      "form-5471-schedule-q.3.line.1h_col_xvi": 30625,
      // Line 1h(1), column (x) — Other Current Year Taxes: Foreign Base Company Services Income
      "form-5471-schedule-q.3.line.1h_1_col_x": 4375,
      // Line 1h(1), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Foreign
      "form-5471-schedule-q.3.line.1h_1_col_xi": 30625,
      // Line 1h(1), column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Foreign
      "form-5471-schedule-q.3.line.1h_1_col_xii": 5900,
      // Line 1h(1), column (xiii) — Average Asset Value: Foreign Base Company Services Income
      "form-5471-schedule-q.3.line.1h_1_col_xiii": 250000,
      // Line 1h(1), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)
      "form-5471-schedule-q.3.line.1h_1_col_xvi": 30625,
      // Line 1k, column (x) — Other Current Year Taxes: International Boycott Income
      "form-5471-schedule-q.3.line.1k_col_x": 1750,
      // Line 1k, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Internatio
      "form-5471-schedule-q.3.line.1k_col_xi": 5250,
      // Line 1k, column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Internation
      "form-5471-schedule-q.3.line.1k_col_xii": 2300,
      // Line 1k, column (xiii) — Average Asset Value: International Boycott Income
      "form-5471-schedule-q.3.line.1k_col_xiii": 40000,
      // Line 1k, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)):
      "form-5471-schedule-q.3.line.1k_col_xvi": 5250,
      // Line 2, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Recaptured
      "form-5471-schedule-q.3.line.2_col_xi": 12000,
      // Line 2, column (xv) — Loss Allocation: Recaptured Subpart F Income
      "form-5471-schedule-q.3.line.2_col_xv": 2000,
      // Line 2, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)): R
      "form-5471-schedule-q.3.line.2_col_xvi": 10000,
      // Line 3, column (x) — Other Current Year Taxes: Tested Income Group (Total)
      "form-5471-schedule-q.3.line.3_col_x": 31250,
      // Line 3, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Tested Inco
      "form-5471-schedule-q.3.line.3_col_xi": 220750,
      // Line 3, column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Tested Incom
      "form-5471-schedule-q.3.line.3_col_xii": 42000,
      // Line 3, column (xiii) — Average Asset Value: Tested Income Group (Total)
      "form-5471-schedule-q.3.line.3_col_xiii": 1800000,
      // Line 3, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)): T
      "form-5471-schedule-q.3.line.3_col_xvi": 220750,
      // Line 3(1), column (viii) — Current Year Tax on Reattributed Income From Disregarded Paymen
      "form-5471-schedule-q.3.line.3_1_col_viii": 2000,
      // Line 3(1), column (ix) — Current Year Tax on All Other Disregarded Payments: Tested Income
      "form-5471-schedule-q.3.line.3_1_col_ix": 1000,
      // Line 3(1), column (x) — Other Current Year Taxes: Tested Income Group
      "form-5471-schedule-q.3.line.3_1_col_x": 105000,
      // Line 3(1), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Tested I
      "form-5471-schedule-q.3.line.3_1_col_xi": 332000,
      // Line 3(1), column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Tested In
      "form-5471-schedule-q.3.line.3_1_col_xii": 141000,
      // Line 3(1), column (xiii) — Average Asset Value: Tested Income Group
      "form-5471-schedule-q.3.line.3_1_col_xiii": 3200000,
      // Line 3(1), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv))
      "form-5471-schedule-q.3.line.3_1_col_xvi": 332000,
      // Line 3(2), column (x) — Other Current Year Taxes: Tested Income Group
      "form-5471-schedule-q.3.line.3_2_col_x": 31250,
      // Line 3(2), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Tested I
      "form-5471-schedule-q.3.line.3_2_col_xi": 220750,
      // Line 3(2), column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Tested In
      "form-5471-schedule-q.3.line.3_2_col_xii": 42000,
      // Line 3(2), column (xiii) — Average Asset Value: Tested Income Group
      "form-5471-schedule-q.3.line.3_2_col_xiii": 1800000,
      // Line 3(2), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv))
      "form-5471-schedule-q.3.line.3_2_col_xvi": 220750,
      // Line 4, column (viii) — Current Year Tax on Reattributed Income From Disregarded Payments:
      "form-5471-schedule-q.3.line.4_col_viii": 2000,
      // Line 4, column (ix) — Current Year Tax on All Other Disregarded Payments: Residual Income
      "form-5471-schedule-q.3.line.4_col_ix": 1750,
      // Line 4, column (x) — Other Current Year Taxes: Residual Income Group (Total)
      "form-5471-schedule-q.3.line.4_col_x": 138500,
      // Line 4, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Residual In
      "form-5471-schedule-q.3.line.4_col_xi": 438750,
      // Line 4, column (xiii) — Average Asset Value: Residual Income Group (Total)
      "form-5471-schedule-q.3.line.4_col_xiii": 4620000,
      // Line 4, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)): R
      "form-5471-schedule-q.3.line.4_col_xvi": 438750,
      // Line 4(1), column (ix) — Current Year Tax on All Other Disregarded Payments: Residual Inco
      "form-5471-schedule-q.3.line.4_1_col_ix": 750,
      // Line 4(1), column (x) — Other Current Year Taxes: Residual Income Group
      "form-5471-schedule-q.3.line.4_1_col_x": 6000,
      // Line 4(1), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Residual
      "form-5471-schedule-q.3.line.4_1_col_xi": 18250,
      // Line 4(1), column (xiii) — Average Asset Value: Residual Income Group
      "form-5471-schedule-q.3.line.4_1_col_xiii": 400000,
      // Line 4(1), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv))
      "form-5471-schedule-q.3.line.4_1_col_xvi": 18250,
      // Line 4(2), column (x) — Other Current Year Taxes: Residual Income Group
      "form-5471-schedule-q.3.line.4_2_col_x": 1250,
      // Line 4(2), column (xi) — Net Income (column (ii) less columns (iii) through (x)): Residual
      "form-5471-schedule-q.3.line.4_2_col_xi": 9750,
      // Line 4(2), column (xiii) — Average Asset Value: Residual Income Group
      "form-5471-schedule-q.3.line.4_2_col_xiii": 120000,
      // Line 4(2), column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv))
      "form-5471-schedule-q.3.line.4_2_col_xvi": 9750,
      // Line 5, column (viii) — Current Year Tax on Reattributed Income From Disregarded Payments:
      "form-5471-schedule-q.3.line.5_col_viii": 3500,
      // Line 5, column (ix) — Current Year Tax on All Other Disregarded Payments: Total
      "form-5471-schedule-q.3.line.5_col_ix": 2250,
      // Line 5, column (x) — Other Current Year Taxes: Total
      "form-5471-schedule-q.3.line.5_col_x": 190875,
      // Line 5, column (xi) — Net Income (column (ii) less columns (iii) through (x)): Total
      "form-5471-schedule-q.3.line.5_col_xi": 820375,
      // Line 5, column (xii) — Foreign Taxes for Which Credit Allowed (U.S. Dollars): Total
      "form-5471-schedule-q.3.line.5_col_xii": 70700,
      // Line 5, column (xv) — Loss Allocation: Total
      "form-5471-schedule-q.3.line.5_col_xv": 12000,
      // Line 5, column (xvi) — Net Income After Loss Allocation (column (xi) minus column (xv)): T
      "form-5471-schedule-q.3.line.5_col_xvi": 808375,
    },
  },
  "form-5471": {
    engineFields: {
      // Line 1e — Section 954(c) Subpart F Foreign Personal Holding Company Income (enter result f
      "form-5471.5.schedule_i.1e_foreign_personal_holding_income": 6180,
      // Line 1f — Section 954(d) Subpart F Foreign Base Company Sales Income (enter result from Wo
      "form-5471.5.schedule_i.1f_foreign_base_sales_income": 16070,
      // Line 1g — Section 954(e) Subpart F Foreign Base Company Services Income (enter result from
      "form-5471.5.schedule_i.1g_foreign_base_services_income": 4780,
      // Line 1h — Other subpart F income (enter result from Worksheet A)
      "form-5471.5.schedule_i.1h_other_subpart_f_income": 2380,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 29410,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 29410,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 29410,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 145000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 145000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 29410,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 174410,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 174410,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 174410,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 158660,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 30925,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 30925,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 30925,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 30925,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 6125,
    },
  },
};

export function naeanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
