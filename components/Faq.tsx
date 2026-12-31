import { QUESTIONS } from "@/content/event.ts";

export function Faq() {
  return (
    <div className="faq">
      {QUESTIONS.map(({ question, answer }) => (
        <details key={question} data-open-question={answer === null || undefined}>
          <summary>
            <span>{question}</span>
            {answer === null && <small>Awaiting confirmation</small>}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /><path className="plus" d="M10 4v12" /></svg>
          </summary>
          <p>{answer ?? "The organizers haven't confirmed this yet. The answer will appear here when they do."}</p>
        </details>
      ))}
    </div>
  );
}
