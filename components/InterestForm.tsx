"use client";

import { useEffect, useState } from "react";
import { INTEREST_FORM } from "@/content/event.ts";
import { interestState, type InterestState } from "@/lib/interest.ts";

const STATUS: Record<InterestState, string> = { open: "Open now", "no-link": "Link coming", closed: "Closed" };

/** The page is built once, so the visitor's own clock decides when the interest form has closed. */
export function useInterest(atBuild: InterestState): InterestState {
  const [state, setState] = useState(atBuild);

  useEffect(() => {
    const look = () => setState(interestState(Date.now(), INTEREST_FORM));
    look();
    const timer = setInterval(look, 30_000);
    return () => clearInterval(timer);
  }, []);
  return state;
}

export function InterestForm({ atBuild }: { atBuild: InterestState }) {
  const state = useInterest(atBuild);
  return (
    <>
      <div className="step-head">
        <h3>Interest form</h3>
        <span className="status" data-state={state}>{STATUS[state]}</span>
      </div>
      <p>Tell the organizers you might want to compete. <strong>It doesn&apos;t register you, and it doesn&apos;t guarantee a spot.</strong></p>
      <p className="step-date">{state === "closed" ? "Closed" : "Closes"} {INTEREST_FORM.closesText}</p>
      {state === "open" && <p>It&apos;s a Google Form, and you need to sign in to a Google account to send it. Have a parent or guardian&apos;s contact details ready.</p>}
      {state === "open" && INTEREST_FORM.url && <a className="button button-large button-bright" href={INTEREST_FORM.url} rel="noreferrer">Open the interest form</a>}
      {state === "no-link" && <p className="step-note">The link to the form will be posted here.</p>}
      {state === "closed" && <p className="step-note">Official registration will be a separate form.</p>}
    </>
  );
}
