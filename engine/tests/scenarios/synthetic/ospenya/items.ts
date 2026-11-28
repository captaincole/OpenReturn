/*
 * The seven items Ospenya discloses on her own Form 8275 (README.md). Every
 * position and text is invented. Items 1 and 2 are a whole line of the return,
 * so they name it and the form reads the amount; the others are part of a line
 * and state the amount.
 */

import type { DisclosureItem } from "../../../../src/facts/index.js";

export const OWN_ITEMS: DisclosureItem[] = [
  {
    item: "Settlement",
    description:
      "Lump-sum payment from a former employer to settle an employment claim, paid in June 2025 with no withholding and no Form W-2",
    formOrSchedule: "Schedule 1",
    line: "8z",
    amountField: "schedule-1.0.line.8z",
    explanation:
      "The settlement agreement does not allocate the payment between back wages and other damages. I report the whole payment as other income, not as wages.",
  },
  {
    authority: "Section 61(a)(4)",
    item: "Interest income",
    description: "Interest on a loan to a relative's business, reported when received",
    formOrSchedule: "Form 1040",
    line: "2b",
    amountField: "form-1040.line.2b",
    explanation:
      "I lent $15,000 to my brother's landscaping business in 2023 at 5% interest. The note lets interest accrue until the business can pay. I report interest only in the year it is paid to me, as a cash method taxpayer, and I report the $820 paid in 2025. The business did not pay any interest in 2023 or 2024, and I did not report any for those years. I disclose the item because the note does not say whether the unpaid interest was added to the principal.",
  },
  {
    item: "Employee relocation reimbursement",
    description: "Moving costs repaid by my employer after I moved within Seattle",
    formOrSchedule: "Form 1040",
    line: "1a",
    amount: 4800,
    explanation:
      "My employer included the repayment in box 1 of my Form W-2. I report it as wages as the employer did.",
  },
  {
    item: "Bonus timing",
    description: "Year-end bonus paid on January 2, 2026",
    formOrSchedule: "Form 1040",
    line: "1a",
    amount: 7500,
    explanation:
      "The bonus was earned in 2025 and paid in 2026. My employer reports it for 2026, and I do not include it in 2025 wages.",
  },
  {
    authority: "Sections 83(a) and 451(a) of the Code",
    item: "Stock award",
    description: "Restricted stock units that vested in December 2025",
    formOrSchedule: "Form 1040",
    line: "1a",
    amount: 12000,
    explanation:
      "The units vested on December 30, 2025, and the shares were delivered in January 2026. I include the value in 2025 wages.",
  },
  {
    item: "Gift cards",
    description: "Holiday gift cards from my employer",
    formOrSchedule: "Form 1040",
    line: "1a",
    amount: 300,
    explanation: "The gift cards are included in box 1 of my Form W-2 as wages.",
  },
  {
    item: "Phone stipend",
    description: "Monthly cell phone allowance from my employer",
    formOrSchedule: "Form 1040",
    line: "1a",
    amount: 1200,
    explanation:
      "My employer pays $100 a month toward my phone and includes it in box 1. I use the phone mostly for work.",
  },
];
