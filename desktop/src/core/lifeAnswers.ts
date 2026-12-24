/*
 * The message a tap on Yes or No sends. With several questions open it carries each answer
 * with its question, so a "Yes" cannot land on the wrong one.
 */
export function lifeAnswersMessage(
  open: readonly { id: string; ask: string }[],
  answers: ReadonlyMap<string, boolean>,
): string {
  const word = (answer: boolean) => (answer ? "Yes" : "No");
  const answered = open.filter((question) => answers.has(question.id));
  if (open.length === 1 && answered.length === 1) return word(answers.get(open[0].id)!);
  return answered
    .map((question) => `${question.ask} ${word(answers.get(question.id)!)}.`)
    .join("\n");
}
