"use client";

import { INTEREST_FORM } from "@/content/event.ts";
import { useInterest } from "./InterestForm.tsx";
import type { InterestState } from "@/lib/interest.ts";

/** Gone as soon as the interest form closes. */
export function HeroDeadline({ atBuild }: { atBuild: InterestState }) {
  return useInterest(atBuild) === "open" ? <p className="hero-deadline">The interest form is open until <strong>{INTEREST_FORM.closesText}</strong>.</p> : null;
}
