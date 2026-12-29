"use client";

import RegistrationLayout from "@/components/event/RegistrationLayout";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import RsvpForm from "./RsvpForm";
import { type RsvpState } from "@/lib/rsvp/rsvp";

const initialState: RsvpState = { status: "idle" };

type RsvpExperienceProps = {
  submitAction: (previous: RsvpState, data: FormData) => Promise<RsvpState>;
  disclaimerVersion: string | null;
  hero: ReactNode;
  aside: ReactNode;
  success: ReactNode;
  duplicate: ReactNode;
};

// Server-rendered sections arrive as slots; only submission state needs client JavaScript.
export default function RsvpExperience({ hero, aside, success, duplicate, disclaimerVersion, submitAction }: RsvpExperienceProps) {
  const [state, formAction, pending] = useActionState(submitAction, initialState);
  const container = useRef<HTMLDivElement>(null);
  const errorSummary = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status === "success" || state.status === "duplicate") {
      container.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (state.status === "error") {
      errorSummary.current?.focus();
    }
  }, [state]);

  if (state.status === "success" || state.status === "duplicate") {
    return <div ref={container}>{state.status === "success" ? success : duplicate}</div>;
  }

  return (
    <div ref={container}>
      {hero}
      <RegistrationLayout aside={aside} hasGiftCard={disclaimerVersion !== null}>
        <RsvpForm disclaimerVersion={disclaimerVersion} state={state} formAction={formAction} pending={pending} errorSummaryRef={errorSummary} />
      </RegistrationLayout>
    </div>
  );
}
