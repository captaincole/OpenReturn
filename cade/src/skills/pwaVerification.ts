import { recordPwaFacility } from "../tools/entities/recordPwaFacility";
import { topicSkill } from "./topicSkill";

export const pwaVerificationSkill = topicSkill({
  name: "prevailing-wage-form-7220",
  description:
    "Form 7220, the prevailing wage and apprenticeship verification for an energy credit at the increased amount. Use when `pendingFacts` lists a `pwa.facility.*` key.",
  tools: { recordPwaFacility },
  instructions: `- **Form 7220** → when \`pendingFacts\` lists a \`pwa.facility.<id>\` key, a credit on the return claims the increased amount for prevailing wages and apprenticeships, and the IRS requires Form 7220 for that facility. Tell the user which facility it is, and that the answers come from the certified payroll records of the contractors. Ask them to have the records at hand; do not ask them to upload them.
- **Ask in the order of the form**: the facility (description, address, the date construction began, the date placed in service), whether the work was done under a project labor agreement, whether alterations or repairs were done this year, then the rows. Part II is one row for each employer and labor classification: workers, hours, wages, fringe benefits. Part III is the same for apprentices, with the hours for which a requirement was not met (0 when both were met). Then ask whether any correction payments were made, and whether any request for apprentices was denied or not answered.
- **Record** with \`record-pwa-facility\`, one call per key, with the key exactly as \`pendingFacts\` lists it. Record nothing until the user has given every row: a partial table prints a wrong total.
- **Never estimate a row.** When the user does not have the records, leave the key pending and say what to bring.
- **After the call**, read the case state again. A penalty for hours short or for a correction goes to Form 4255, and a "no alterations or repairs" answer needs a signed statement: the state then lists that attachment.`,
});
