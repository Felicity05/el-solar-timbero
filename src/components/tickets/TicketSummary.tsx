import Image from "next/image";
import { BsEnvelope, BsPhone } from "react-icons/bs";
import { formatEventDate, formatEventTimeRange, formatEventPrice } from "@/lib/events/format-event";
import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";
import { ticketGiftCardAmount } from "@/lib/tickets/promotion";
import styles from "./Checkout.module.css";

export default function TicketSummary({ event, amount }: { event: RsvpEvent; amount?: number }) {
  const paid = event.admission_mode === "ticketed";
  const price = paid ? formatEventPrice(amount ?? event.price_cents!, event.currency!) : "Free";
  const gift = event.disclaimer_version !== null;
  return (
    <div className={styles.receipt}>
      <section className={styles.stub} aria-label={paid ? "Order summary" : "RSVP summary"}>
        <div className={styles.brand}>
          <Image src="/artwork/timbero/el_solar_timbero_logo.png" width={276} height={92} alt="El Solar Timbero" />
          <div>
            <h3>{event.name}</h3>
            <p>
              <time dateTime={event.event_date}>{formatEventDate(event.event_date, false, "long")}</time> · {formatEventTimeRange(event.starts_at, event.ends_at, event.timezone, "poster")}
            </p>
          </div>
        </div>
        <div className={styles.items}>
          <p>
            1 × {paid ? event.ticket_type_name : "RSVP"}
            <strong>{price}</strong>
          </p>
          {gift && (
            <p>
              {paid ? (
                <>
                  1 × {ticketGiftCardAmount} Guantanamera Gift Card <b>Included</b>
                </>
              ) : (
                "Guantanamera Gift Card Offer"
              )}
            </p>
          )}
        </div>
        <p className={styles.total}>
          Total <strong>{price}</strong>
        </p>
      </section>
      {gift && (
        <aside className={styles.benefits} id="gift-card-instructions" tabIndex={-1} aria-label={paid ? "Included with your ticket" : "Gift card instructions"}>
          <div className={styles.gift}>
            <Image src="/artwork/timbero/Midnight-Havana%20Son-Gift-Card.png" width={1586} height={992} alt="Guantanamera gift card" className={"rounded-sm"} />
            <div>
              <h3>{paid ? "Guantanamera gift card included" : "Guantanamera gift card offer"}</h3>Use it for food and drinks any day, even after the social!
            </div>
          </div>
          <p>
            <BsEnvelope aria-hidden="true" />
            {paid ? "At the door, show the ticket QR code from your email." : "Use your RSVP details for check-in."}
          </p>
          <p>
            <BsPhone aria-hidden="true" />
            {paid ? "To your server, show the gift card QR code from your text." : "If Guantanamera sends you a gift card QR code, show it to your server."}
          </p>
        </aside>
      )}
    </div>
  );
}
