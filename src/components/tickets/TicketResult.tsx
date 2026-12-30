"use client";
import { useEffect } from "react";
import { formatEventPrice } from "@/lib/events/format-event";
import Link from "next/link";
import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";
import type { TicketDisplay } from "@/lib/tickets/types";
import EventResultLayout from "@/components/event/EventResultLayout";
import EventResultCard from "@/components/event/EventResultCard";
import TicketCard from "./TicketCard";

type TicketResultProps = {
  kind: "success" | "duplicate" | "closed" | "sold_out" | "not_started" | "unavailable";
  ticket?: TicketDisplay;
  event?: RsvpEvent;
  message?: string;
};

export default function TicketResult({ kind, ticket, event, message }: TicketResultProps) {
  useEffect(() => {
    document.getElementById("result-title")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [kind]);

  let title = (
    <>
      <span className="print-ink-text text-navy">You&apos;re</span>
      <br />
      <span className="print-ink-text text-primary">in!</span>
    </>
  );
  let subtitle = "Your ticket has been confirmed.";
  let description = "¡Nos vemos en El Solar!";

  if (kind === "duplicate") {
    title = (
      <>
        <span className="print-ink-text text-navy">You already have</span>
        <br />
        <span className="print-ink-text text-primary">a ticket!</span>
      </>
    );
    subtitle = "You're already on the list. ¡Nos vemos en El Solar!";
    description = message ?? "Your existing ticket is shown below.";
  } else if (kind === "closed") {
    title = (
      <>
        <span className="print-ink-text text-navy">Online sales</span>
        <br />
        <span className="print-ink-text text-primary">are now closed.</span>
      </>
    );
    const doorPrice = event?.sales_closed && !event.sold_out && event.door_price_cents && event.currency ? formatEventPrice(event.door_price_cents, event.currency) : null;
    subtitle = doorPrice ? `You can still come and pay at the door. ${doorPrice} at the door via Venmo, Zelle or Cash.` : "";
    description = doorPrice ? "Thank you for your love and support to the Cuban dance community in NYC. Can't wait to see you tonight!" : "";
  } else if (kind === "not_started") {
    title = (
      <>
        <span className="print-ink-text text-navy">Ticket sales</span>
        <br />
        <span className="print-ink-text text-primary">open soon</span>
      </>
    );
    subtitle = "This event is published. Tickets are not on sale yet.";
    description = "Please check back when online ticket sales open.";
  } else if (kind === "sold_out") {
    title = (
      <>
        <span className="print-ink-text text-navy">Tickets are</span>
        <br />
        <span className="print-ink-text text-primary">sold out</span>
      </>
    );
    subtitle = "All available tickets are currently issued or reserved.";
    description = "Please check back in case a checkout reservation expires.";
  } else if (kind === "unavailable") {
    title = (
      <>
        <span className="print-ink-text text-navy">Ticket</span>
        <br />
        <span className="print-ink-text text-primary">unavailable</span>
      </>
    );
    subtitle = "We couldn’t display your ticket.";
    description = message ?? "Please check your saved confirmation or contact @el_solar_timbero for help.";
  }

  return (
    <EventResultLayout title={title} subtitle={subtitle} description={description && <p className="mobile:text-[16px] mx-auto max-w-115 text-[18px] leading-[1.4]">{description}</p>}>
      {ticket && <TicketCard ticket={ticket} />}
      {!ticket && event && <EventResultCard name={event.name} event={event} showAdmission={kind !== "closed" && kind !== "sold_out"} />}
      {kind !== "closed" && (
        <Link
          className="print-brush font-heading text-surface mobile:min-w-60 mobile:text-[25px] mt-6.75 inline-flex min-h-15 min-w-67.5 items-center justify-center px-6 pt-3.25 pb-3.75 text-[30px] uppercase"
          href="/"
        >
          Back to home
        </Link>
      )}
    </EventResultLayout>
  );
}
