/* What an empty conversation shows: who answers, and questions to begin with. */
const START = {
  return: {
    title: "Cade, your CPA for",
    intro:
      "Drop a W-2, 1099, or 1098 PDF anywhere in this window, or ask Cade what your return still needs. Every fact is stored with a citation and evaluated in the protected engine.",
    prompts: [
      "Check my case state and tell me what's still missing.",
      "Walk me through my current Form 1040 and CA 540 numbers.",
      "I have a new W-2 to add.",
    ],
  },
  deductions: {
    title: "Deductions for",
    intro:
      "Walk through mortgage interest, property taxes, charitable giving, and medical expenses to verify whether itemizing beats the standard deduction.",
    prompts: [
      "Check my deductions and ask the life questions.",
      "Should I itemize or take the standard deduction?",
    ],
  },
};

export function ConversationStart(props: {
  conversation: "return" | "deductions";
  filingTitle: string;
  onSend: (prompt: string) => void;
}) {
  const start = START[props.conversation];
  return (
    <div className="rounded-2xl border p-6" style={{ background: "var(--bg-panel)" }}>
      <div className="text-[17px] font-semibold">{`${start.title} ${props.filingTitle}`}</div>
      <p
        className="mt-1.5 text-[14.5px] leading-relaxed"
        style={{ color: "var(--text-secondary)" }}
      >
        {start.intro}
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {start.prompts.map((prompt) => (
          <button key={prompt} onClick={() => props.onSend(prompt)} className="desktop-btn">
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
