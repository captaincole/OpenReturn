# Schedule RDP: open questions

1. **The rules wait for a design decision.** The FTB prints the California RDP
   Adjustments Worksheet only in FTB Publication 737 (2025), pages 9 and 10.
   Its instructions start on page 11 of the same publication. The corpus holds
   the publication as `ftb-pub-737-2025`, so the worksheet text and its
   instructions have block ids there
   (`ftb-pub-737-2025::sec::instructions-for-california-rdp-adjustments-worksheet::b01`).
   The form has no corpus sidecar of its own for that reason.
   Registered domestic partners file two federal returns as single and one
   California return as married. Columns A and B are each partner's federal
   return, column C the adjustments, and column D the federal amounts as if
   the partners were married. Line 27, column D, goes to Form 540, line 13.
   The engine computes one federal return for each filing. To fill this
   worksheet it needs two federal returns as single and one as married. A
   person must decide how a filing holds those returns before the form gets
   rules. Until then, only `decisions.scope.must_file_schedule_rdp` files the
   form, and its bindings are empty. Dollars: yes, Form 540, line 13.
