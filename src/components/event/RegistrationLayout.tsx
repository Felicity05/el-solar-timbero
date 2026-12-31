import type { ReactNode } from "react";
import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";
import { rsvpGiftCardEligibility } from "@/lib/rsvp/rsvp";
import { ticketGiftCardNote } from "@/lib/tickets/promotion";
import TicketSummary from "../tickets/TicketSummary";
import styles from "../tickets/Checkout.module.css";

type RegistrationLayoutProps = {
  children: ReactNode;
  event: RsvpEvent;
  amount?: number;
};

export default function RegistrationLayout({ children, event, amount }: RegistrationLayoutProps) {
  const paid = event.admission_mode === "ticketed";
  const titleId = paid ? "ticket-title" : "rsvp-title";
  return (
    <section id={paid ? "ticket-purchase" : undefined} className={styles.checkout} aria-labelledby={titleId}>
      <div className={styles.grid}>
        <h2 className={styles.title} id={titleId}>
          {paid ? "Get your ticket" : "Free RSVP"}
        </h2>
        <div className={styles.summaryColumn}>
          <TicketSummary event={event} amount={amount} />
          {event.disclaimer_version !== null && (
            <p id={paid ? "ticket-gift-card-note" : "rsvp-gift-card-note"} className="mt-6 text-center text-sm">
              {paid ? ticketGiftCardNote : <>{rsvpGiftCardEligibility} Guantanamera determines eligibility and sends its own gift-card QR codes.</>}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
