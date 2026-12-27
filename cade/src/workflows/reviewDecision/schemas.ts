import { z } from "zod";
import { jurisdictionSchema, type Jurisdiction } from "../../canon/jurisdictions";
import { authorityCitationSchema, type GroundInput } from "../../canon/schemas";

/** An open review: the decision and its facts, as Canon gets them. */
export interface OpenReview {
  decisionId: string;
  reviewRunId: string;
  decisionKey: string;
  decision: GroundInput["decision"];
  facts: GroundInput["facts"];
  /** The jurisdictions to search, from the decision key (jurisdictions.ts). */
  jurisdictions: Jurisdiction[];
}

export const reviewVerdictSchema = z.enum([
  "accurate",
  "inaccurate",
  "needs_more_facts",
  "review_failed",
  "review_unreached",
]);
export type ReviewVerdict = z.infer<typeof reviewVerdictSchema>;

export const reviewDecisionOutputSchema = z.object({
  decisionId: z.string(),
  reviewRunId: z.string(),
  iterationCount: z.number().int().min(0),
  riskTier: z.enum(["low", "medium", "high"]).nullable(),
  finalVerdict: reviewVerdictSchema,
  reason: z.string(),
  citations: z.array(authorityCitationSchema),
  /* The jurisdictions Canon searched. Unset when the review did not finish. */
  jurisdictions: z.array(jurisdictionSchema).optional(),
  /* openQuestionId: needs_more_facts and inaccurate only. whatsMissing: needs_more_facts only. */
  openQuestionId: z.string().optional(),
  whatsMissing: z.string().optional(),
  /* When two official texts disagree: one open question for a person to choose. */
  conflictQuestionId: z.string().optional(),
});
export type ReviewDecisionOutput = z.infer<typeof reviewDecisionOutputSchema>;
