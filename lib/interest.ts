/** What the page should say about the interest form at a given moment. */
export type InterestState = "open" | "no-link" | "closed";

export function interestState(now: number, form: { url: string | null; closes: string }): InterestState {
  if (now >= Date.parse(form.closes)) return "closed";
  return form.url ? "open" : "no-link";
}
