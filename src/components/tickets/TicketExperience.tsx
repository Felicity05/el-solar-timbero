"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import RegistrationLayout from "../event/RegistrationLayout";
import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";
import type { TicketSession } from "@/lib/tickets/types";
import TicketConfirmation from "./TicketConfirmation";
import TicketPurchaseForm, { type TicketCheckoutActions } from "./TicketPurchaseForm";
import TicketResult from "./TicketResult";

type TicketExperienceProps = TicketCheckoutActions & {
  event: RsvpEvent;
  hero: ReactNode;
  returnUrl: string;
};

export default function TicketExperience({ event, hero, returnUrl, ...actions }: TicketExperienceProps) {
  const router = useRouter();
  const [session, setSession] = useState<TicketSession | null>(null);

  // Refresh capacity and door pricing before inviting walk-ins when checkout closes.
  useEffect(() => {
    if (session?.status === "closed") router.refresh();
  }, [session?.status, router]);

  if (session?.status === "closed" || session?.status === "sold_out") return <TicketResult kind={session.status} event={event} />;
  if (session?.status === "already_purchased") return <TicketConfirmation event={event} slug={event.slug} alreadyPurchased />;

  return (
    <>
      {hero}
      <RegistrationLayout event={event} amount={session?.status === "ready" ? session.amountCents : undefined}>
        <TicketPurchaseForm
          {...actions}
          slug={event.slug}
          disclaimerVersion={event.disclaimer_version}
          currency={event.currency!}
          returnUrl={returnUrl}
          session={session}
          onSessionChange={setSession}
        />
      </RegistrationLayout>
    </>
  );
}
